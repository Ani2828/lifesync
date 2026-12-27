# React + TypeScript + Vite

## Shared Pinterest inspiration hub (local development)

The Pinterest Hub connects to Pinterest, imports image Pins from a selected board, and lets you assign each Pin to any LifeSync module. Assigned inspiration appears inside that module, and Pinterest image Pins also appear on the Journal & Growth scrapbook. The connection uses Pinterest OAuth on the local Node server; the client secret and access tokens never go to the browser bundle.

1. Create a Pinterest developer app and register this exact redirect URI: `http://localhost:8790/auth/pinterest/callback`. Pinterest must approve API access for the app.
2. Copy `.env.example` to `.env` and set `PINTEREST_CLIENT_ID` and `PINTEREST_CLIENT_SECRET` from that app. Keep `.env` private; it is ignored by Git.
3. In one terminal run `npm run dev:pinterest`.
4. In a second terminal run `npm run dev`, then open the Vite address shown in the terminal.
5. Open Pinterest Hub, choose **Connect Pinterest**, approve read access, select a board, then sync it. Assign Pins to Today, Plans, Health, Money, Family & Friends, Library, Journal & Growth, Vision Board, Daily Reminders, or Analytics.

The integration requests only `boards:read` and `pins:read`. Pinterest connection sessions are kept in server memory, so restarting the local bridge requires reconnecting. This local bridge is for local development; a hosted LifeSync deployment needs the same OAuth routes deployed as secure server functions and its own registered production redirect URI.

## LifeSync cloud data (Supabase)

LifeSync accounts, username-based friend requests, accepted friendships, and per-account module data use Supabase Row Level Security. The planner, health, money, library, BookVerse reading preview, vision board, journal, reminders, Pinterest assignments, and personal connection plans can sync across devices after the user opts in.

1. Run `supabase/schema.sql` in the LifeSync project’s SQL Editor (this includes `goal_checkins` and the updated shared-goal check-in function).
2. Set `VITE_SUPABASE_URL` and the project publishable/anon key in `.env`.
3. Restart Vite after adding environment values. Users create accounts with a unique 3–24 character username.
4. On first sign-in, users choose inside an in-app privacy modal whether this browser’s module data (including money entries, journal notes/images, XP worlds, and reminders) may sync to their LifeSync project. Declining keeps those modules local; account and friend features still work.
5. Signing out stashes the previous account’s data separately on that device and clears active `lifesync-*` keys so the next person doesn’t see private data.

Only the public anon/publishable key belongs in `VITE_SUPABASE_ANON_KEY`; never use the service-role key in this app. Friend requests and accepted friendships sync between accounts. Activities and goals stay private unless the creator checks “Share with all accepted friends”; invited friends can update completion and goal streaks. Removing a friendship asks for inline confirmation and also removes access to that person’s shared plans. The BookVerse shelf continues to sync through BookVerse’s explicit “Share bookshelf” handoff.

### Deployment Checklist (Vercel / Netlify / Cloudflare Pages)
- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host’s environment settings (never commit `.env`).
- Add a SPA fallback rewrite to `index.html` so React Router URLs (`/plans`, `/worlds`, `/health`, etc.) work on direct refresh.
- Host `pinterest-server.mjs` routes as secure server functions with production `PINTEREST_REDIRECT_URI` and `LIFESYNC_APP_ORIGIN` if you enable Pinterest OAuth in production.

## Android App (Installable PWA & TWA APK)

LifeSync ships with full Android installability (`public/manifest.webmanifest`, offline-safe `public/sw.js`, PNG app icons, maskable icon, and `public/.well-known/assetlinks.json`):

1. **Instant install from Chrome (zero setup, auto-updates):** Open `https://lifesync-ten-swart.vercel.app` in Chrome on Android, tap the **Install LifeSync app** button (or Chrome menu `⋮` → **Install app / Add to Home screen**). Launches fullscreen with Google Sign-In, cloud sync, shortcuts, and offline app-shell caching.
2. **Native Android APK (`android/`):** A clean Trusted Web Activity (TWA) project (`app.vercel.lifesync.twa`) using `androidbrowserhelper` so Google OAuth uses Chrome Custom Tabs (avoiding `403 disallowed_useragent` WebView errors) and auto-updates from Vercel.
   - Generate your own signing keystore outside Git (never commit `*.jks` or passwords).
   - Set `LIFESYNC_KEYSTORE`, `LIFESYNC_KEYSTORE_PASSWORD`, `LIFESYNC_KEY_ALIAS`, and `LIFESYNC_KEY_PASSWORD` in your shell, then run `gradle assembleRelease` inside `android/`.
   - Copy the keystore's public SHA-256 fingerprint into `public/.well-known/assetlinks.json` and deploy so Android hides the browser bar.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
