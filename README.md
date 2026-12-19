# Taranta Consultancy — backend employee login

This project includes the original Taranta website (Home, About, Services, Contact), a new brand-matched `/login.html`, and the existing employee dashboard with **server-side** authentication and attendance.

## Run locally

1. Install Node.js **22.13+**.
2. In this folder, run `npm install`.
3. Create an employee: `npm run add-employee` (follow prompts; employee IDs start with `EMP`). **Choose a unique strong password; do not reuse the example credentials found in older frontend code.**
4. Start server: `npm start`.
5. Open `http://localhost:3000`, then select **Employee Login** (or open `/login.html`).

## API

- `POST /api/auth/login` body `{"empId":"EMP001","password":"..."}`
- `GET /api/auth/me` requires session cookie
- `POST /api/auth/logout` requires session cookie
- `GET /api/attendance` requires session cookie

No employee passwords or session tokens are placed in frontend JavaScript or localStorage. Passwords are stored using salted `scrypt`, and randomly generated sessions are stored server-side by SHA-256 token hash. The server issues an HttpOnly SameSite=Strict cookie; Secure is enabled in production. Login attempts have a basic per-process lockout after 5 failures per IP+employee ID.

## Deployment

This is a **Node.js app**, not static-only hosting. Configure your hosting to run `npm start`, keep the `private/` SQLite directory persistent (or set `DATA_DIR` to a persistent writable directory), and serve the domain over HTTPS. Set `NODE_ENV=production`. When behind a proxy, ensure it passes the original `Host` and scheme, and configure the proxy to forward to this app. Deploy the **whole folder** (except `private` if migrating a production database deliberately) — uploading only HTML and JS will not provide authentication.

Existing contact form integration remains as uploaded. Existing Cloudflare-specific email decoder paths may need adjustment outside Cloudflare. Before production launch, configure backups, operational monitoring, a password reset/rotation process and stronger rate limiting through your reverse proxy. For large teams/multiple app instances use PostgreSQL or another shared database and distributed rate limits instead of local SQLite.

**Important:** The pre-existing `/auth.js` file had embedded example employee passwords. It is intentionally **not included** in the deployed `public/js` directory; change any real passwords that were ever based on those values. Older localStorage sessions are not recognized.
