import dotenv from "dotenv";
import { fileURLToPath } from "url";
// fileURLToPath (not URL.pathname): on Windows, pathname is "/D:/.../.env"
// (leading slash), which silently fails to load — the root .env was never
// read on Windows PCs and every setting fell back to its local default.
// fileURLToPath returns a correct native path on Windows and Linux alike.
dotenv.config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });
dotenv.config(); // also allow server/.env

export const env = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/malac",
  jwtSecret: process.env.JWT_SECRET || "dev-only-secret-change-me",
  // Durable upload storage (audit M6): cloudinary://<key>:<secret>@<cloud>
  // — empty means uploads fall back to the local/ephemeral disk.
  cloudinaryUrl: process.env.CLOUDINARY_URL || "",
  seedToken: process.env.SEED_TOKEN || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "30d",
  // Staff sessions (Super Admin / Vice-Admin) are deliberately shorter
  // than customer sessions: a leaked staff token is far more damaging
  // than a leaked customer token, so staff re-authenticate daily.
  staffJwtExpiresIn: process.env.JWT_STAFF_EXPIRES_IN || "12h",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  // Super Admin allowlist: the ONLY email/phone that may ever hold the
  // "admin" (Super Admin) role. Public sign-up can never grant staff roles;
  // a fully verified sign-up with exactly this email is the owner account.
  // There is no public admin registration anywhere in the app.
  superAdminEmail: (process.env.SUPER_ADMIN_EMAIL || "developersbiuro@gmail.com").toLowerCase(),
  superAdminPhone: process.env.SUPER_ADMIN_PHONE || "+923236016684",
  otpSenderEmail: process.env.OTP_SENDER_EMAIL || "developersbiuro@gmail.com",
  otpSenderPhone: process.env.OTP_SENDER_PHONE || "+923236016684",
  otpSenderName: process.env.OTP_SENDER_NAME || "MALAC",
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
  },
  whatsapp: {
    // OWNER DECISION 2026-12-14: "card rehne do template bnd kr do" —
    // WhatsApp TEMPLATE sends (OTP + order notices) are OFF because Meta
    // charges per delivered template (~$0.015/OTP) and the owner does
    // not want that spend. The Meta card stays attached and the number
    // stays connected; only sending stops. Default OFF: sends resume
    // ONLY if WHATSAPP_TEMPLATES_ENABLED=true is set in the deployment
    // environment (and the client WhatsApp options are restored).
    templatesEnabled: process.env.WHATSAPP_TEMPLATES_ENABLED === "true",
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || "",
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || "",
    senderNumber: process.env.WHATSAPP_SENDER_NUMBER || "+923236016684",
    // ZapClaw REST API key (dashboard → API keys). Since 2026-11-12 all
    // WhatsApp sends ride ZapClaw's Tech-Provider gateway instead of the
    // owner's own Meta app token: the MALAC app is in Development mode
    // with Standard access, so Meta refused every recipient outside its
    // 5-number test list (error 131030) — only the owner's own number
    // received OTPs. ZapClaw's approved app has no such list. The key
    // lives ONLY in the deployment environment.
    zapclawApiKey: process.env.ZAPCLAW_API_KEY || "",
    // Approved Meta AUTHENTICATION template used for OTP delivery.
    // Template messages are required: plain text only reaches users
    // inside a 24-hour service window opened by the user messaging first.
    otpTemplate: process.env.WHATSAPP_OTP_TEMPLATE || "malac_otp",
    otpTemplateLang: process.env.WHATSAPP_OTP_TEMPLATE_LANG || "en",
    // Approved Meta UTILITY template for the order-placed confirmation
    // (owner's ask, 2026-11-11: order place hone par WhatsApp par bhi
    // confirmation jay). Until the template exists and is approved,
    // sends fail at Meta and are logged only — orders never break.
    orderTemplate: process.env.WHATSAPP_ORDER_TEMPLATE || "malac_order_confirm",
    orderTemplateLang: process.env.WHATSAPP_ORDER_TEMPLATE_LANG || "en_US",
    // Meta UTILITY template for the shipped ("on its way") notice —
    // {{1}} name, {{2}} order ID, {{3}} courier, {{4}} tracking ID
    // (owner's ask, 2026-11-12: customer ke liye tracking ID lazmi ho).
    // Sent only when BOTH courier and tracking were entered at
    // dispatch, because Meta rejects blank template parameters.
    shippedTemplate: process.env.WHATSAPP_SHIPPED_TEMPLATE || "malac_order_shipped",
    shippedTemplateLang: process.env.WHATSAPP_SHIPPED_TEMPLATE_LANG || "en_US",
    // Meta UTILITY template for the delivered notice —
    // {{1}} name, {{2}} order ID (owner's ask, 2026-11-12).
    deliveredTemplate: process.env.WHATSAPP_DELIVERED_TEMPLATE || "malac_order_delivered",
    deliveredTemplateLang: process.env.WHATSAPP_DELIVERED_TEMPLATE_LANG || "en_US",
  },
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID || "",
    authToken: process.env.TWILIO_AUTH_TOKEN || "",
    fromNumber: process.env.TWILIO_FROM_NUMBER || "+923236016684",
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
  },
  // Meta app credentials — used ONLY by the one-off Embedded Signup
  // endpoint (POST /api/whatsapp/embedded-signup) that connects the
  // owner's WhatsApp Business app number to the Cloud API. The app
  // secret is a real secret: it lives in the deployment environment
  // only, is never sent to the client, and never appears in responses.
  meta: {
    appId: process.env.META_APP_ID || "",
    appSecret: process.env.META_APP_SECRET || "",
  },
  // Google Gemini (free tier) — powers the MALAC Assistant's AI answers.
  // The key lives ONLY in the deployment environment; when it is absent
  // the assistant endpoint answers 503 and the client silently falls
  // back to the built-in rule-based replies, so the chat never breaks.
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || "",
    // Multi-key pool (Abdullah, 2026-11-24): the pool is the existing
    // GEMINI_API_KEY plus every key in the comma-separated
    // GEMINI_API_KEYS list. When one key hits its free-tier quota
    // (HTTP 429) the assistant fails over to the next key instead of
    // going silent. Adding a key = appending it to GEMINI_API_KEYS;
    // the original key never has to be touched or re-entered.
    apiKeys: [...new Set([
      process.env.GEMINI_API_KEY || "",
      ...(process.env.GEMINI_API_KEYS || "").split(",").map((k) => k.trim()),
    ].map((k) => k.trim()).filter(Boolean))],
    // gemini-3.8-flash: current free-tier Flash model (Nov 2026);
    // gemini-2.5-flash was retired for new users.
    model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
  },
  // Manual mobile-wallet payments. Defaults below are the store accounts
  // provided by the owner (the SAME account for JazzCash and Easypaisa).
  // They stay configurable via .env or Admin -> Settings — never hard-code
  // them in UI/business logic, and never reuse the OTP sender number here.
  jazzcash: {
    accountTitle: process.env.JAZZCASH_ACCOUNT_TITLE || "Muhammad Abdullah",
    accountNumber: process.env.JAZZCASH_ACCOUNT_NUMBER || "+923036253428",
  },
  easypaisa: {
    accountTitle: process.env.EASYPAISA_ACCOUNT_TITLE || "Muhammad Abdullah",
    accountNumber: process.env.EASYPAISA_ACCOUNT_NUMBER || "+923036253428",
  },
};
// Fail LOUD (not silent) if production is running on the built-in
// fallback JWT secret — tokens signed with a publicly known secret can
// be forged by anyone. Set JWT_SECRET in the deployment environment.
if (env.nodeEnv === "production" && env.jwtSecret === "dev-only-secret-change-me") {
  console.error("[MALAC] CRITICAL: JWT_SECRET is not set — using the built-in development fallback. Set JWT_SECRET in the production environment immediately.");
}

export default env;
