# InkArc

High-velocity environment for the ingestion, triage, and synthesis of scientific literature.

**Source of truth:** [`blueprint.json`](./blueprint.json) — all features and implementations are defined there.

## Setup

```bash
npm install
npm run dev
```

### Google Drive sync (optional)

To sync library, channels, feed items, notes, and PDFs across devices:

1. **Google Cloud project:** [Create a project](https://console.cloud.google.com/) and enable **Google Drive API**.
2. **OAuth consent:** Configure the OAuth consent screen (e.g. External, add your email as test user).
3. **Credentials:** Create **OAuth 2.0 Client ID** (Application type: **Web application**). Add **Authorized JavaScript origins** (e.g. `http://localhost:5173`, `https://your-domain.com`) and **Authorized redirect URIs** if required.
4. **Env:** Copy the Client ID and set it when running the app:
   ```bash
   VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com npm run dev
   ```
   Or add to a `.env` file (do not commit secrets):
   ```
   VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   ```
5. **Settings:** In the app, open **Settings** → **Upload to Drive** or **Download from Drive**. Sign in with your Google account when prompted. Data is stored in Drive App Data (hidden from your Drive file list).

## Sections (from blueprint)

- **New** — RSS, authors, citation tracking
- **Reader** — PDF viewport, insights (Reviewer 2, What If, Rabbit Hole)
- **Library** — Article shelf, sort, view toggles
- **Notes** — Reader annotations panel
- **Channels** — Monitoring feeds configuration
- **Settings** — Sidebar, storage/sync status
- **System Logs** — version info at top of log buffer — Diagnostics, integrity suite

## Philosophy

Local-first, adversarial intelligence, high-velocity ingestion.
