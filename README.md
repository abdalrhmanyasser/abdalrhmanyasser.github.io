# abdalrhmanyasser.github.io

Personal Daily Intake Ledger hosted with GitHub Pages: https://abdalrhmanyasser.github.io/

## Privacy & Security Architecture

- **No private data in this repository:** `index.html` contains zero meal logs, zero spreadsheet links, and zero passwords.
- **Password gate & encrypted local vault:** The page loads a lock screen and encrypts your endpoint URL, calorie target, and cached entries in `localStorage` using **AES-256-GCM** with a key derived from your password via **PBKDF2 (SHA-256, 300,000 iterations)**.
- **Private Google Sheet via Apps Script (`apps-script/Code.gs`):** Your Google Sheet stays **Restricted / Private** (never published to the web). A small Google Apps Script Web App verifies your password via `POST` against `LEDGER_PASSWORD` in Script Properties before returning rows.
- **Encrypted cross-device setup link:** Once unlocked, click **Copy Setup Link** in the connection drawer to generate a `#v=...` URL encrypted with your password for bookmarking on other devices.

## Setup (Private Google Sheet)

1. Open your **private** Google Sheet (with columns `Date`, `Meal`, `Portion`, `Calories`, `Protein_g`, `Carbs_g`, `Fat_g`, `Notes`).
2. Go to **Extensions → Apps Script** and paste the contents of `apps-script/Code.gs`.
3. In **Project Settings → Script Properties**, add `LEDGER_PASSWORD` with your chosen password.
4. Click **Deploy → New deployment → Web app** (*Execute as: Me*, *Who has access: Anyone*), then copy the `/exec` Web App URL.
5. Open the site, enter your password and the Web App URL on first-time setup, and click **Unlock**.
