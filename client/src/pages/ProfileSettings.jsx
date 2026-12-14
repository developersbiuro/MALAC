import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, MapPin, Star, Pencil, Trash2, Plus, Camera } from "lucide-react";
import api from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import LiveLocationButton from "../components/LiveLocationButton.jsx";
import LocationSelect from "../components/LocationSelect.jsx";
import { findCity } from "../data/pakLocations.js";
import PhoneInput from "../components/PhoneInput.jsx";
import PasswordInput from "../components/PasswordInput.jsx";
import { useSeo } from "../utils/seo.js";
import { appVersion } from "../utils/appMode.js";
import { isRealEmail } from "../utils/customerContact.js";

// Profile Settings (/account/settings, login required — see
// ProtectedRoute in App.jsx). Four sections:
//  1. Profile — display name and profile photo are editable here
//     (photo: picked locally, downscaled to at most 512×512 JPEG on a
//     canvas, then POSTed to /api/auth/me/avatar, which stores it as a
//     data URI on the account). Email & phone are OTP-verified sign-in
//     identities: each has a Change flow that sends a one-time code to
//     the NEW value and only switches after that code verifies.
//  2. Change password — only when the account actually has a password
//     (server reports hasPassword via GET /auth/me); Google / OTP-only
//     accounts see an explanatory note instead.
//  3. Address book — add / edit / delete / set-default against
//     /api/auth/addresses (own addresses only, server-enforced).
const input = "w-full border border-cream-line rounded-full px-4 py-2.5 text-sm bg-white outline-none focus:border-lux-amber";
const emptyAddress = { label: "Home", fullName: "", phone: "", email: "", province: "Punjab", city: "Lahore", area: "", street: "", postalCode: "", lat: null, lng: null, mapsUrl: "", isDefault: false };
const mapLink = (a) => a.mapsUrl || (a.lat != null && a.lng != null ? `https://www.google.com/maps?q=${a.lat},${a.lng}` : "");

function Section({ eyebrow, title, children }) {
  return (
    <section className="bg-white border border-cream-line rounded-2xl shadow-sm mt-5 p-4 sm:p-6">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="font-serif text-2xl font-semibold mt-1 mb-4">{title}</h2>
      {children}
    </section>
  );
}

export default function ProfileSettings() {
  useSeo({ title: "Profile Settings — MALAC", robots: "noindex" });
  const { saveSession } = useAuth();
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [addresses, setAddresses] = useState([]);
  const [profileMsg, setProfileMsg] = useState("");
  const [avatarBusy, setAvatarBusy] = useState(false);
  // Email/phone change flow: which identity is being edited (null =
  // closed), the step within it, and the values typed so far.
  const [contactEdit, setContactEdit] = useState(null); // "email" | "phone" | null
  const [contactStep, setContactStep] = useState("enter"); // "enter" -> "code"
  const [contactValue, setContactValue] = useState("");
  const [contactCode, setContactCode] = useState("");
  const [contactMsg, setContactMsg] = useState("");
  const [contactBusy, setContactBusy] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwMsg, setPwMsg] = useState("");
  const [addrMsg, setAddrMsg] = useState("");
  const [form, setForm] = useState(null); // null = form closed; object = add/edit form
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    api.get("/auth/me")
      .then((r) => {
        setProfile(r.data.user);
        setName(r.data.user.name || "");
        setAddresses(r.data.user.addresses || []);
      })
      .catch(() => setProfileMsg("Could not load your profile. Please refresh the page."));
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault(); setProfileMsg("");
    try {
      const r = await api.put("/auth/me", { name: name.trim() });
      setProfile(r.data.user);
      // Keep the header (name + account menu) in sync without a reload.
      saveSession({ user: r.data.user, token: localStorage.getItem("malac_token") });
      setProfileMsg("Profile saved.");
    } catch (err) { setProfileMsg(err.response?.data?.message || "Could not save your profile."); }
  };

  // Every /me mutation answers with the fresh public user; keep the
  // page state and the header session in sync the same way each time.
  const applyUpdatedUser = (user) => {
    setProfile(user);
    setName(user.name || "");
    saveSession({ user, token: localStorage.getItem("malac_token") });
  };

  // Downscale a picked photo to at most 512×512 JPEG on a canvas, so
  // the stored data URI stays small (the server also caps uploads at
  // 400 KB — retry at lower quality if the first pass is still big).
  const downscalePhoto = (file) => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, 512 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const attempt = (quality) => canvas.toBlob((blob) => {
        if (!blob) reject(new Error("Could not process that image."));
        else if (blob.size > 400 * 1024 && quality > 0.5) attempt(quality - 0.15);
        else resolve(blob);
      }, "image/jpeg", quality);
      attempt(0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read that image file.")); };
    img.src = url;
  });

  const onPhotoPicked = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file later
    if (!file) return;
    setAvatarBusy(true); setProfileMsg("");
    try {
      const blob = await downscalePhoto(file);
      const fd = new FormData();
      fd.append("avatar", blob, "avatar.jpg");
      const r = await api.post("/auth/me/avatar", fd);
      applyUpdatedUser(r.data.user);
      setProfileMsg("Profile photo updated.");
    } catch (err) {
      setProfileMsg(err.response?.data?.message || err.message || "Could not update your profile photo.");
    } finally { setAvatarBusy(false); }
  };

  const removePhoto = async () => {
    setAvatarBusy(true); setProfileMsg("");
    try {
      const r = await api.delete("/auth/me/avatar");
      applyUpdatedUser(r.data.user);
      setProfileMsg("Profile photo removed.");
    } catch (err) { setProfileMsg(err.response?.data?.message || "Could not remove your profile photo."); }
    finally { setAvatarBusy(false); }
  };

  // -- Change email / phone (OTP to the NEW value, then verify) --
  const openContactEdit = (kind) => {
    setContactEdit(kind);
    setContactStep("enter");
    setContactValue("");
    setContactCode("");
    setContactMsg("");
  };
  const closeContactEdit = () => { setContactEdit(null); setContactMsg(""); };

  const sendContactCode = async () => {
    setContactBusy(true); setContactMsg("");
    try {
      const body = contactEdit === "phone" ? { newPhone: contactValue } : { newEmail: contactValue.trim() };
      const r = await api.post(`/auth/me/${contactEdit}/change/start`, body);
      setContactStep("code");
      setContactMsg(r.data.channel === "whatsapp"
        ? "Code sent on WhatsApp to your new number. Enter it below within 10 minutes."
        : "Code sent to your new email address. Enter it below within 10 minutes.");
    } catch (err) {
      // Channel not configured on the server (WhatsApp OTP while the
      // production sender is still being set up): say so plainly.
      if (err.response?.status === 503 || err.response?.data?.code === "OTP_NOT_CONFIGURED") {
        setContactMsg(contactEdit === "phone"
          ? "WhatsApp OTP is not available right now — please try again later."
          : "Email OTP is not available right now — please try again later.");
      } else {
        setContactMsg(err.response?.data?.message || "Could not send the code. Please try again.");
      }
    } finally { setContactBusy(false); }
  };

  const verifyContactCode = async () => {
    setContactBusy(true); setContactMsg("");
    try {
      const body = contactEdit === "phone"
        ? { newPhone: contactValue, code: contactCode.trim() }
        : { newEmail: contactValue.trim(), code: contactCode.trim() };
      const r = await api.post(`/auth/me/${contactEdit}/change/verify`, body);
      const kind = contactEdit;
      applyUpdatedUser(r.data.user);
      closeContactEdit();
      setProfileMsg(kind === "phone" ? "Phone number updated." : "Email address updated.");
    } catch (err) {
      setContactMsg(err.response?.data?.message || "That code could not be verified. Please try again.");
    } finally { setContactBusy(false); }
  };

  const savePassword = async (e) => {
    e.preventDefault(); setPwMsg("");
    if (pw.next !== pw.confirm) { setPwMsg("New password and confirmation do not match."); return; }
    try {
      const r = await api.put("/auth/me/password", { currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: "", next: "", confirm: "" });
      setPwMsg(r.data.message || "Password updated.");
    } catch (err) { setPwMsg(err.response?.data?.message || "Could not update your password."); }
  };

  const openAdd = () => {
    setAddrMsg("");
    setForm({ ...emptyAddress, fullName: profile?.name || "", phone: profile?.phone || "", email: isRealEmail(profile?.email) ? profile.email : "", isDefault: addresses.length === 0 });
    setEditingId(null);
  };
  const openEdit = (a) => {
    setAddrMsg("");
    // Addresses saved before the province field existed have none:
    // infer it from the city when the dataset knows that city, else
    // leave it blank for the customer to pick in the form.
    const city = a.city || "Lahore";
    setForm({
      label: a.label || "Home", fullName: a.fullName || "", phone: a.phone || "",
      email: a.email || "",
      province: a.province || findCity(city)?.province || "",
      city, area: a.area || "", street: a.street || "",
      postalCode: a.postalCode || "",
      lat: a.lat ?? null, lng: a.lng ?? null, mapsUrl: a.mapsUrl || "",
      isDefault: Boolean(a.isDefault),
    });
    setEditingId(a._id);
  };

  // Live GPS capture: pin the coordinates to this address and use the
  // reverse-geocoded suggestions to prefill street / area / city (only
  // overwriting fields the lookup actually resolved). A geocoded city
  // known to the national dataset also brings its province along.
  const applyLocation = ({ lat, lng, mapsUrl, addressLine, area, city }) => {
    setForm((f) => {
      if (!f) return f;
      const hit = findCity(city);
      return {
        ...f, lat, lng, mapsUrl,
        street: addressLine || f.street,
        area: area || f.area,
        province: hit ? hit.province : f.province,
        city: hit ? hit.city : (city || f.city),
      };
    });
  };

  const saveAddress = async (e) => {
    e.preventDefault(); setAddrMsg("");
    try {
      const r = editingId
        ? await api.put(`/auth/addresses/${editingId}`, form)
        : await api.post("/auth/addresses", form);
      setAddresses(r.data.addresses || []);
      setForm(null); setEditingId(null);
      setAddrMsg(editingId ? "Address updated." : "Address added.");
    } catch (err) { setAddrMsg(err.response?.data?.message || "Could not save the address."); }
  };

  const removeAddress = async (a) => {
    if (!window.confirm(`Delete the "${a.label || "Home"}" address?`)) return;
    setAddrMsg("");
    try {
      const r = await api.delete(`/auth/addresses/${a._id}`);
      setAddresses(r.data.addresses || []);
      if (editingId === a._id) { setForm(null); setEditingId(null); }
    } catch (err) { setAddrMsg(err.response?.data?.message || "Could not delete the address."); }
  };

  const makeDefault = async (a) => {
    setAddrMsg("");
    try {
      const r = await api.put(`/auth/addresses/${a._id}`, { isDefault: true });
      setAddresses(r.data.addresses || []);
    } catch (err) { setAddrMsg(err.response?.data?.message || "Could not set the default address."); }
  };

  if (!profile) {
    return (
      <main className="max-w-4xl mx-auto px-4 pt-6 pb-12">
        <p className="text-gray-400">{profileMsg || "Loading your profile..."}</p>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-4 pt-6 pb-12">
      <Link to="/orders" className="inline-flex items-center gap-1.5 text-sm text-lux-burnt font-medium hover:underline">
        <ArrowLeft size={16} /> Back to My Orders
      </Link>
      <p className="eyebrow mt-6">My Account</p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold mt-1.5">Profile Settings</h1>

      {/* 1. Profile */}
      <Section eyebrow="Profile" title="Your Details">
        {/* Profile photo — the account's avatar, or its initial. The
            file input is visually hidden behind the Change Photo label;
            picking a file downscales + uploads it immediately. */}
        <div className="flex items-center gap-4 mb-5">
          {profile.avatar ? (
            <img src={profile.avatar} alt="Your profile photo" className="w-16 h-16 rounded-full object-cover border border-cream-line shrink-0" />
          ) : (
            <span aria-hidden="true" className="w-16 h-16 rounded-full bg-lux-gradient text-white font-serif text-2xl font-semibold flex items-center justify-center shrink-0">
              {(profile.name || "?").trim().charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <div className="flex flex-wrap gap-2">
              <label className={`border border-cream-line rounded-full px-4 py-2 text-xs font-medium inline-flex items-center gap-1.5 hover:border-lux-amber ${avatarBusy ? "opacity-50 pointer-events-none" : "cursor-pointer"}`}>
                <Camera size={14} /> {profile.avatar ? "Change Photo" : "Add Photo"}
                <input type="file" accept="image/*" className="hidden" onChange={onPhotoPicked} disabled={avatarBusy} />
              </label>
              {profile.avatar && (
                <button type="button" onClick={removePhoto} disabled={avatarBusy} className="border border-red-200 text-red-500 rounded-full px-4 py-2 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-red-50 disabled:opacity-50">
                  <Trash2 size={13} /> Remove Photo
                </button>
              )}
            </div>
            <p className="text-xs text-gray-400 mt-2">A square photo works best — it is resized automatically before upload.</p>
          </div>
        </div>

        <form onSubmit={saveProfile} className="grid sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-gray-500">Full name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} required className={`${input} mt-1`} />
          </label>
          <div className="flex items-end">
            <button className="btn-lux px-6 py-2.5 text-sm w-full sm:w-auto">Save Changes</button>
          </div>
        </form>

        {/* Sign-in identities: each row can start its OTP change flow. */}
        <div className="mt-5 border-t border-cream-line pt-5 space-y-3">
          {[
            { kind: "email", label: "Email", value: profile.email, verified: profile.emailVerified },
            { kind: "phone", label: "Phone", value: profile.phone, verified: profile.phoneVerified },
          ].map((row) => (
            <div key={row.kind} className="flex flex-wrap items-center gap-2">
              <div className="flex-1 min-w-[220px]">
                <span className="text-xs font-medium text-gray-500">{row.label}{row.verified ? " (verified)" : ""}</span>
                <p className="text-sm mt-0.5 break-all">{row.value}</p>
              </div>
              {contactEdit !== row.kind && (row.kind === "phone" ? (
                // Phone change verified by WhatsApp code — OFF since
                // 2026-12-14 (owner decision). Current number stays.
                <span className="text-xs text-gray-400">Phone change is not available right now</span>
              ) : (
                <button type="button" onClick={() => openContactEdit(row.kind)} className="border border-cream-line rounded-full px-4 py-2 text-xs font-medium inline-flex items-center gap-1.5 hover:border-lux-amber">
                  <Pencil size={13} /> Change
                </button>
              ))}
            </div>
          ))}

          {contactEdit && (
            <div className="border border-cream-line rounded-xl p-4 bg-cream-alt/40">
              <p className="text-sm font-semibold">
                Change {contactEdit === "phone" ? "phone number" : "email address"}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {contactStep === "enter"
                  ? `We will send a one-time code to your new ${contactEdit === "phone" ? "number on WhatsApp" : "email address"} — the change applies only after that code is entered.`
                  : `Enter the 6-digit code sent to ${contactValue}. It expires in 10 minutes.`}
              </p>
              {contactStep === "enter" ? (
                <div className="flex flex-col sm:flex-row gap-2 mt-3">
                  {contactEdit === "phone" ? (
                    <PhoneInput value={contactValue} onChange={setContactValue} required className={`${input.replace("focus:border-lux-amber", "focus-within:border-lux-amber")} flex-1`} />
                  ) : (
                    <input type="email" value={contactValue} onChange={(e) => setContactValue(e.target.value)} placeholder="you@example.com" required className={`${input} flex-1`} />
                  )}
                  <button type="button" onClick={sendContactCode} disabled={contactBusy} className="btn-lux px-5 py-2.5 text-sm disabled:opacity-50">
                    {contactBusy ? "Sending..." : "Send Code"}
                  </button>
                  <button type="button" onClick={closeContactEdit} className="border border-cream-line rounded-full px-5 py-2.5 text-sm">Cancel</button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-2 mt-3">
                  <input value={contactCode} onChange={(e) => setContactCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" className={`${input} flex-1`} />
                  <button type="button" onClick={verifyContactCode} disabled={contactBusy || contactCode.length !== 6} className="btn-lux px-5 py-2.5 text-sm disabled:opacity-50">
                    {contactBusy ? "Verifying..." : "Verify & Save"}
                  </button>
                  <button type="button" onClick={sendContactCode} disabled={contactBusy} className="border border-cream-line rounded-full px-5 py-2.5 text-sm disabled:opacity-50">Resend Code</button>
                  <button type="button" onClick={closeContactEdit} className="border border-cream-line rounded-full px-5 py-2.5 text-sm">Cancel</button>
                </div>
              )}
              {contactMsg && <p className="text-sm text-gray-600 mt-3">{contactMsg}</p>}
            </div>
          )}
        </div>

        <p className="text-xs text-gray-400 mt-3">
          Your email and phone act as your sign-in identity, so changing one always needs the
          one-time code sent to the new value first — an unverified change is never applied.
        </p>
        {profileMsg && <p className="text-sm text-gray-600 mt-2">{profileMsg}</p>}
      </Section>

      {/* 2. Change password */}
      <Section eyebrow="Security" title="Password">
        {profile.hasPassword ? (
          <form onSubmit={savePassword} className="grid sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-gray-500">Current password</span>
              <PasswordInput value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required className={`${input} mt-1`} autoComplete="current-password" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-gray-500">New password (min 8 characters)</span>
              <PasswordInput value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required minLength={8} className={`${input} mt-1`} autoComplete="new-password" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-gray-500">Confirm new password</span>
              <PasswordInput value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required minLength={8} className={`${input} mt-1`} autoComplete="new-password" />
            </label>
            <div className="sm:col-span-3">
              <button className="btn-lux px-6 py-2.5 text-sm w-full sm:w-auto">Update Password</button>
              {pwMsg && <span className="block sm:inline text-sm text-gray-600 mt-2 sm:mt-0 sm:ml-3">{pwMsg}</span>}
            </div>
          </form>
        ) : (
          <p className="text-sm text-gray-500">
            No password is set for this account — you signed up with Google or one-time codes,
            so there is no password to change. You can keep signing in the same way.
          </p>
        )}
      </Section>

      {/* 3. Address book */}
      <Section eyebrow="Delivery" title="Address Book">
        <div className="space-y-3">
          {addresses.map((a) => (
            <div key={a._id} className="border border-cream-line rounded-xl p-4 flex flex-wrap gap-3 items-start">
              <MapPin size={18} className="text-lux-burnt mt-0.5 shrink-0" />
              <div className="flex-1 text-sm min-w-[200px]">
                <p className="font-semibold flex items-center gap-2">
                  {a.label || "Home"}
                  {a.isDefault && <span className="text-[10px] font-bold uppercase tracking-wider bg-lux-gradient text-white rounded-full px-2 py-0.5">Default</span>}
                </p>
                <p className="text-gray-600 mt-0.5 break-words">
                  {a.fullName} · {a.phone}<br />
                  {a.street}, {a.area}, {a.city}{a.province ? `, ${a.province}` : ""}{a.postalCode ? ` — ${a.postalCode}` : ""}
                </p>
                {a.email && <p className="text-xs text-gray-400 mt-0.5">{a.email}</p>}
                {a.lat != null && a.lng != null && (
                  <p className="text-xs mt-1">
                    <span className="inline-flex items-center gap-1 bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5 font-medium">📍 Location attached</span>{" "}
                    <a href={mapLink(a)} target="_blank" rel="noreferrer" className="text-lux-burnt hover:underline">View map</a>
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {!a.isDefault && (
                  <button onClick={() => makeDefault(a)} title="Set as default" className="border border-cream-line rounded-full px-3 py-2 sm:py-1.5 text-xs flex items-center gap-1 hover:border-lux-amber">
                    <Star size={13} /> Default
                  </button>
                )}
                <button onClick={() => openEdit(a)} title="Edit address" className="border border-cream-line rounded-full px-3 py-2 sm:py-1.5 text-xs flex items-center gap-1 hover:border-lux-amber">
                  <Pencil size={13} /> Edit
                </button>
                <button onClick={() => removeAddress(a)} title="Delete address" className="border border-red-200 text-red-500 rounded-full px-3 py-2 sm:py-1.5 text-xs flex items-center gap-1 hover:bg-red-50">
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          ))}
          {addresses.length === 0 && !form && (
            <p className="text-sm text-gray-400">No saved addresses yet. Add one to check out faster.</p>
          )}
        </div>

        {addrMsg && <p className="text-sm text-gray-600 mt-3">{addrMsg}</p>}

        {form ? (
          <form onSubmit={saveAddress} className="grid sm:grid-cols-2 gap-3 mt-5 border-t border-cream-line pt-5">
            <label className="block">
              <span className="text-xs font-medium text-gray-500">Label</span>
              <input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Home / Office" className={`${input} mt-1`} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-gray-500">Full name</span>
              <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required className={`${input} mt-1`} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-gray-500">Phone</span>
              <PhoneInput value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} required className={`${input.replace("focus:border-lux-amber", "focus-within:border-lux-amber")} mt-1`} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-gray-500">Email (order updates ke liye — address ke sath save hoti hai)</span>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" className={`${input} mt-1`} />
            </label>
            <LocationSelect
              inputClassName={input}
              labelClassName="text-xs font-medium text-gray-500"
              value={{ province: form.province, city: form.city, area: form.area }}
              onChange={(loc) => setForm((f) => (f ? { ...f, ...loc } : f))}
            />
            <label className="block">
              <span className="text-xs font-medium text-gray-500">Postal code (optional)</span>
              <input value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} className={`${input} mt-1`} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-gray-500">Street address, house no.</span>
              <input value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} required className={`${input} mt-1`} />
            </label>
            <div className="sm:col-span-2">
              <LiveLocationButton onLocation={applyLocation} />
              {form.lat != null && form.lng != null ? (
                <p className="text-xs mt-1.5">
                  <span className="inline-flex items-center gap-1 bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5 font-medium">📍 Location attached</span>{" "}
                  <a href={mapLink(form)} target="_blank" rel="noreferrer" className="text-lux-burnt hover:underline">View map</a>{" "}
                  <button type="button" onClick={() => setForm({ ...form, lat: null, lng: null, mapsUrl: "" })} className="text-red-500 hover:underline">Remove pin</button>
                </p>
              ) : (
                <p className="text-xs text-gray-400 mt-1.5">Apni live location attach karein taake rider seedha aap tak pohanch sake (optional).</p>
              )}
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="accent-[#d97706]" />
              Set as my default delivery address
            </label>
            <div className="sm:col-span-2 flex flex-col sm:flex-row gap-2">
              <button className="btn-lux px-6 py-2.5 text-sm">{editingId ? "Save Address" : "Add Address"}</button>
              <button type="button" onClick={() => { setForm(null); setEditingId(null); }} className="border border-cream-line rounded-full px-6 py-2.5 text-sm">Cancel</button>
            </div>
          </form>
        ) : (
          <button onClick={openAdd} className="mt-4 border border-dashed border-lux-amber text-lux-burnt rounded-full px-5 py-2.5 text-sm font-medium flex items-center gap-1.5 hover:bg-cream-alt">
            <Plus size={16} /> Add New Address
          </button>
        )}
      </Section>

      {appVersion() && (
        <p className="text-center text-[11px] text-gray-400 mt-4">MALAC App · v{appVersion()}</p>
      )}
    </main>
  );
}
