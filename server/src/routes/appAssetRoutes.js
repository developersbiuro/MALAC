import { Router } from "express";
import { protect, isStaff } from "../middleware/auth.js";
import { CUSTOMER_APK_B64, ADMIN_APK_B64 } from "../assets/apkAssets.js";
import { ICON_B64 } from "../assets/iconAssets.js";
import { OG_IMAGE_B64 } from "../assets/ogImageAssets.js";
import {
  DESIGN_IMG_POLO,
  DESIGN_IMG_WATCH,
  DESIGN_IMG_HOODIE,
  DESIGN_IMG_SUNGLASSES,
  DESIGN_IMG_WALLET,
} from "../assets/designImageAssets.js";
import {
  FONT_CINZEL,
  FONT_CORMORANT,
  FONT_CORMORANT_ITALIC,
  FONT_JAKARTA,
} from "../assets/fontAssets.js";
import {
  SITE_IMG_ABOUT_STORE,
  SITE_IMG_HERO_MAIN,
  SITE_IMG_HERO_MOBILE,
  SITE_IMG_CAT_BAGS,
  SITE_IMG_CAT_WOMEN,
  SITE_IMG_P_POLO,
  SITE_IMG_P_WATCH,
  SITE_IMG_CAT_EYEWEAR_DARK,
  SITE_IMG_CAT_MOBILE,
  SITE_IMG_CAT_WATCH_DARK,
  SITE_IMG_P_CAP,
  SITE_IMG_P_HOODIE,
  SITE_IMG_P_SUNGLASSES,
  SITE_IMG_P_WALLET,
  SITE_IMG_HERO_SILK,
  SITE_IMG_LOGO_FULL,
  SITE_IMG_LOGO_MARK,
  SITE_IMG_LOGO_SILVER,
  SITE_IMG_MARK_LOGO_MARK,
} from "../assets/siteImageAssets.js";
import {
  ICON_IMG_MAN,
  ICON_IMG_WOMAN,
  ICON_IMG_KIDS,
  ICON_IMG_KIDS2,
  ICON_IMG_KIDS3,
  ICON_IMG_UNISEX,
  ICON_IMG_WATCH,
  ICON_IMG_SUNGLASSES,
  ICON_IMG_HANDBAG,
  ICON_IMG_WALLET,
  ICON_IMG_SMARTPHONE,
  ICON_IMG_CHARGER,
  ICON_IMG_POWERBANK,
  ICON_IMG_HEADPHONES,
  ICON_IMG_PHONECASE,
  ICON_IMG_PHONEHOLDER,
  ICON_IMG_TSHIRT,
  ICON_IMG_HOODIE,
  ICON_IMG_SNEAKERS,
  ICON_IMG_MAN2,
  ICON_IMG_WOMAN2,
  ICON_IMG_MAN3,
  ICON_IMG_WOMAN3,
  ICON_IMG_MENSHOE,
  ICON_IMG_WOMENSHOE,
  ICON_IMG_MAN4,
  ICON_IMG_MAN5,
  ICON_IMG_WOMAN4,
  ICON_IMG_WOMAN5,
  ICON_IMG_MENSHOE2,
  ICON_IMG_WOMENSHOE2,
  ICON_IMG_WOMENCLOTH,
  ICON_IMG_MENSHOE3,
  ICON_IMG_MENSHOE4,
} from "../assets/iconImgAssets.js";

// Binary assets (Android APKs, PWA icons) ship inside this repo as base64
// text embedded in JS modules (server/src/assets/*Assets.js) — the
// snapshot-based GitHub push accepts UTF-8 text only, so no binary can be
// committed directly, and loose files read via fs at runtime are not
// reliably bundled into the serverless function. Decoded ONCE here at
// module load into in-memory buffers and served from memory. Decoding is
// guarded so a bad asset can never crash the API — its route just 503s.

const decode = (b64) => {
  try {
    return Buffer.from(String(b64).replace(/\s+/g, ""), "base64");
  } catch {
    return null;
  }
};

const customerApk = decode(CUSTOMER_APK_B64);
const adminApk = decode(ADMIN_APK_B64);
const ogImage = decode(OG_IMAGE_B64);

const APK_TYPE = "application/vnd.android.package-archive";
const sendApk = (buffer, filename) => (req, res) => {
  if (!buffer) return res.status(503).json({ message: "App download is temporarily unavailable." });
  res.set({
    "Content-Type": APK_TYPE,
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Content-Length": buffer.length,
  });
  res.send(buffer);
};

const router = Router();

// Customer app — PUBLIC download (the storefront "Download App" button
// links here; Android downloads the file and installs it from the file
// manager).
router.get("/download/malac-app.apk", sendApk(customerApk, "MALAC-App.apk"));

// Admin app — STAFF-ONLY. The admin panel's "Download Admin App" button
// fetches this with the staff Bearer token (as a blob) and saves it as
// MALAC-Admin-App.apk. Without a staff login there is no way to fetch
// the admin app from the site.
router.get("/api/admin/app-download", protect, isStaff, sendApk(adminApk, "MALAC-Admin-App.apk"));

// App version manifest — the installed customer app polls this on
// startup and offers an in-app update when a newer build is published.
// Static on purpose: no DB access, so it answers even if the DB is down
// (same guarantee as the asset routes above). Bump versionCode here AND
// in the APK (AndroidManifest + MainActivity) whenever a new APK ships.
router.get("/api/app/version", (req, res) => {
  res.json({
    versionCode: 8,
    versionName: "1.01.2",
    apkUrl: "/download/malac-app.apk",
    notes: "Notification ke chhote icon me ab MALAC ka M saaf nazar ayega, aur bara logo pehle ki tarah sath ayega",
  });
});

// Admin app version manifest — STAFF-ONLY, like the admin APK itself.
// The installed MALAC Admin app polls this (with its staff token) on
// launch and offers an in-app update when a newer admin build ships;
// the update downloads through the staff-gated /api/admin/app-download
// above, so the admin app still has no public link. Bump these AND the
// admin APK's version whenever a new admin build ships.
router.get("/api/admin/app/version", protect, isStaff, (req, res) => {
  res.json({
    versionCode: 8,
    versionName: "1.01.2",
    apkUrl: "/api/admin/app-download",
  });
});

// Social share image (og:image / twitter:image) — PUBLIC. Branded
// 1200x630 PNG built from the official logo artwork (assets/ogImageAssets).
router.get("/og-image.png", (req, res) => {
  if (!ogImage) return res.status(503).json({ message: "Share image unavailable." });
  res.set({
    "Content-Type": "image/png",
    "Content-Length": ogImage.length,
    "Cache-Control": "public, max-age=604800",
  });
  res.send(ogImage);
});

// PWA icons generated from the real MALAC monogram (see assets/icons).
for (const [name, b64] of Object.entries(ICON_B64)) {
  const buffer = decode(b64);
  router.get(`/app-icons/${name}`, (req, res) => {
    if (!buffer) return res.status(503).json({ message: "Icon unavailable." });
    res.set({
      "Content-Type": "image/png",
      "Content-Length": buffer.length,
      "Cache-Control": "public, max-age=86400",
    });
    res.send(buffer);
  });
}

// The 5 design products' photos — PUBLIC, immutable. Their original
// admin-uploaded /uploads/catalog/ copies went 404 (ephemeral Vercel
// filesystem), so the products now point at these durable URLs.
const DESIGN_IMAGES = {
  "polo.jpg": { buffer: decode(DESIGN_IMG_POLO), type: "image/webp" },
  "watch.jpg": { buffer: decode(DESIGN_IMG_WATCH), type: "image/webp" },
  "hoodie.jpg": { buffer: decode(DESIGN_IMG_HOODIE), type: "image/webp" },
  "sunglasses.jpg": { buffer: decode(DESIGN_IMG_SUNGLASSES), type: "image/webp" },
  "wallet.jpg": { buffer: decode(DESIGN_IMG_WALLET), type: "image/webp" },
  "about-store.jpg": { buffer: decode(SITE_IMG_ABOUT_STORE), type: "image/webp" },
  "hero-main.jpg": { buffer: decode(SITE_IMG_HERO_MAIN), type: "image/webp" },
  "hero-main-mobile.jpg": { buffer: decode(SITE_IMG_HERO_MOBILE), type: "image/webp" },
  "cat-bags.jpg": { buffer: decode(SITE_IMG_CAT_BAGS), type: "image/webp" },
  "cat-women.jpg": { buffer: decode(SITE_IMG_CAT_WOMEN), type: "image/webp" },
  "p-polo.jpg": { buffer: decode(SITE_IMG_P_POLO), type: "image/webp" },
  "p-watch.jpg": { buffer: decode(SITE_IMG_P_WATCH), type: "image/webp" },
  "cat-eyewear-dark.jpg": { buffer: decode(SITE_IMG_CAT_EYEWEAR_DARK), type: "image/webp" },
  "cat-mobile.jpg": { buffer: decode(SITE_IMG_CAT_MOBILE), type: "image/webp" },
  "cat-watch-dark.jpg": { buffer: decode(SITE_IMG_CAT_WATCH_DARK), type: "image/webp" },
  "p-cap.jpg": { buffer: decode(SITE_IMG_P_CAP), type: "image/webp" },
  "p-hoodie.jpg": { buffer: decode(SITE_IMG_P_HOODIE), type: "image/webp" },
  "p-sunglasses.jpg": { buffer: decode(SITE_IMG_P_SUNGLASSES), type: "image/webp" },
  "p-wallet.jpg": { buffer: decode(SITE_IMG_P_WALLET), type: "image/webp" },
  "hero-silk.jpg": { buffer: decode(SITE_IMG_HERO_SILK), type: "image/webp" },
  "logo-full.png": { buffer: decode(SITE_IMG_LOGO_FULL), type: "image/png" },
  "logo-mark.png": { buffer: decode(SITE_IMG_LOGO_MARK), type: "image/png" },
  "logo-silver.png": { buffer: decode(SITE_IMG_LOGO_SILVER), type: "image/png" },
  "mark-logo-mark.png": { buffer: decode(SITE_IMG_MARK_LOGO_MARK), type: "image/png" },
  // Subcategory chip icons (Flaticon / Magnific, white recolour) —
  // served under flat icon-*.png names on the same route.
  "icon-man.png": { buffer: decode(ICON_IMG_MAN), type: "image/png" },
  "icon-woman.png": { buffer: decode(ICON_IMG_WOMAN), type: "image/png" },
  "icon-kids.png": { buffer: decode(ICON_IMG_KIDS), type: "image/png" },
  "icon-kids2.png": { buffer: decode(ICON_IMG_KIDS2), type: "image/png" },
  "icon-kids3.png": { buffer: decode(ICON_IMG_KIDS3), type: "image/png" },
  "icon-unisex.png": { buffer: decode(ICON_IMG_UNISEX), type: "image/png" },
  "icon-watch.png": { buffer: decode(ICON_IMG_WATCH), type: "image/png" },
  "icon-sunglasses.png": { buffer: decode(ICON_IMG_SUNGLASSES), type: "image/png" },
  "icon-handbag.png": { buffer: decode(ICON_IMG_HANDBAG), type: "image/png" },
  "icon-wallet.png": { buffer: decode(ICON_IMG_WALLET), type: "image/png" },
  "icon-smartphone.png": { buffer: decode(ICON_IMG_SMARTPHONE), type: "image/png" },
  "icon-charger.png": { buffer: decode(ICON_IMG_CHARGER), type: "image/png" },
  "icon-powerbank.png": { buffer: decode(ICON_IMG_POWERBANK), type: "image/png" },
  "icon-headphones.png": { buffer: decode(ICON_IMG_HEADPHONES), type: "image/png" },
  "icon-phonecase.png": { buffer: decode(ICON_IMG_PHONECASE), type: "image/png" },
  "icon-phoneholder.png": { buffer: decode(ICON_IMG_PHONEHOLDER), type: "image/png" },
  "icon-tshirt.png": { buffer: decode(ICON_IMG_TSHIRT), type: "image/png" },
  "icon-hoodie.png": { buffer: decode(ICON_IMG_HOODIE), type: "image/png" },
  "icon-sneakers.png": { buffer: decode(ICON_IMG_SNEAKERS), type: "image/png" },
  // v2 Men/Women — Abdullah's own Flaticon picks (2026-11-29). New file
  // names because icon-man.png / icon-woman.png are cached immutable.
  "icon-man2.png": { buffer: decode(ICON_IMG_MAN2), type: "image/png" },
  "icon-woman2.png": { buffer: decode(ICON_IMG_WOMAN2), type: "image/png" },
  "icon-man3.png": { buffer: decode(ICON_IMG_MAN3), type: "image/png" },
  "icon-woman3.png": { buffer: decode(ICON_IMG_WOMAN3), type: "image/png" },
  "icon-menshoe.png": { buffer: decode(ICON_IMG_MENSHOE), type: "image/png" },
  "icon-womenshoe.png": { buffer: decode(ICON_IMG_WOMENSHOE), type: "image/png" },
  "icon-man4.png": { buffer: decode(ICON_IMG_MAN4), type: "image/png" },
  "icon-man5.png": { buffer: decode(ICON_IMG_MAN5), type: "image/png" },
  "icon-woman4.png": { buffer: decode(ICON_IMG_WOMAN4), type: "image/png" },
  "icon-woman5.png": { buffer: decode(ICON_IMG_WOMAN5), type: "image/png" },
  "icon-menshoe2.png": { buffer: decode(ICON_IMG_MENSHOE2), type: "image/png" },
  "icon-womenshoe2.png": { buffer: decode(ICON_IMG_WOMENSHOE2), type: "image/png" },
  "icon-womencloth.png": { buffer: decode(ICON_IMG_WOMENCLOTH), type: "image/png" },
  "icon-menshoe3.png": { buffer: decode(ICON_IMG_MENSHOE3), type: "image/png" },
  "icon-menshoe4.png": { buffer: decode(ICON_IMG_MENSHOE4), type: "image/png" },
};
router.get("/design-img/:file", (req, res) => {
  const entry = DESIGN_IMAGES[req.params.file];
  if (!entry || !entry.buffer) return res.status(404).json({ message: "Image not found." });
  res.set({
    "Content-Type": entry.type,
    "Content-Length": entry.buffer.length,
    "Cache-Control": "public, max-age=31536000, immutable",
  });
  res.send(entry.buffer);
});

// Self-hosted webfonts (2026-11-24): replaces the render-blocking
// Google Fonts stylesheet. Same decode-behind-try/catch rule as every
// other asset here — a bad font 404s its own route only.
const FONT_FILES = {
  "cinzel.woff2": decode(FONT_CINZEL),
  "cormorant-garamond.woff2": decode(FONT_CORMORANT),
  "cormorant-garamond-italic.woff2": decode(FONT_CORMORANT_ITALIC),
  "plus-jakarta-sans.woff2": decode(FONT_JAKARTA),
};
router.get("/fonts/:file", (req, res) => {
  const buffer = FONT_FILES[req.params.file];
  if (!buffer) return res.status(404).json({ message: "Font not found." });
  res.set({
    "Content-Type": "font/woff2",
    "Content-Length": buffer.length,
    "Cache-Control": "public, max-age=31536000, immutable",
    "Access-Control-Allow-Origin": "*",
  });
  res.send(buffer);
});

export default router;
