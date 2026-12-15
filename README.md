# TCE CONNECT — 100% Offline Student Social Network

**Tagline:** *Your Campus. Your Community.*  
Exclusively built for **Thiagarajar College of Engineering (TCE)** students. Operates 100% offline over local Wi-Fi / LAN with zero external APIs or CDNs.

Core campus features work on the local network. Email-based password recovery requires a reachable SMTP server.

---

## 1. Prerequisites (Local Installation)

1. **Node.js** (v20.19+ required for the upgraded build and runtime dependencies)
2. **MongoDB Community Server** (running locally on `127.0.0.1:27017`)
3. **MongoDB Compass** (optional, for inspecting `tce_connect` database)
4. **Ollama** (optional, for local AI in **TCE Buddy** — e.g. `ollama run llama3.2`. A built-in rule-based fallback works automatically if Ollama is not running.)

---

## 2. Official TCE Logo Setup

Place the official Thiagarajar College of Engineering logo image at:
```
tce-connect/frontend/public/assets/tce-logo.png
```
If not placed yet, the app displays a clean `TCE` monogram fallback.

---

## 3. Installation & Running

### Backend
```bash
cd tce-connect/backend
npm install
npm run dev
```
The backend connects to `mongodb://127.0.0.1:27017/tce_connect`, seeds the default admin account, and prints your **LAN IP** (e.g. `http://192.168.1.15:5000`).

### Frontend
```bash
cd tce-connect/frontend
npm install
npm run dev
```
Open `http://localhost:5173` on the host laptop, or `http://<LAPTOP-LAN-IP>:5173` from any mobile device on the same Wi-Fi/hotspot.

---

## 4. Password Reset Email Setup

The forgot-password flow sends a 6-digit, 10-minute code through SMTP. Configure it once on the backend host:

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` for your mail provider.
3. Generate a reset secret with:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Put the result in `PASSWORD_RESET_SECRET`. Keep all `.env` values private and do not commit `backend/.env`.
4. Restart the backend after changing the settings.

For Gmail, use an App Password (with 2-Step Verification enabled), not your normal account password. The mail provider must allow SMTP connections from the backend host. Without SMTP configuration, the rest of the app still works, but password recovery reports that email is unavailable.

---

## 5. Default Admin & Verification

- Local development seeds `admin@tce.edu` with password `TceAdmin@2026` when no `ADMIN_EMAIL` or `ADMIN_PASSWORD` is set. Change these values in `backend/.env` before sharing the app on a network.
- Hosted deployments must set unique `ADMIN_EMAIL` and `ADMIN_PASSWORD` values in Render. The backend refuses to start in production if either is missing; never use the local defaults for a public deployment.
- **Student Verification:**
  - Students can register with an `@student.tce.edu` or `@tce.edu` email.
  - They can verify immediately using the college-issued code (`COLLEGE_VERIFICATION_CODE` in the backend environment), OR wait for the Admin to approve them in **Settings → Pending Student Verifications**.

---

## 6. MongoDB Compass Connection

- **Connection URI:** `mongodb://127.0.0.1:27017`
- **Database:** `tce_connect`
- In MongoDB Compass, create a new connection using the URI above, then open the `tce_connect` database after the backend has started once.

---

## 7. Offline Testing Checklist

1. Disconnect from the internet (keep Wi-Fi/hotspot LAN active).
2. Register two students (`@student.tce.edu` or `@tce.edu`) and verify them.
3. Create posts with local photo uploads, like, comment, and save posts.
4. Add a 24-hour story.
5. Open **Messages** on two devices (laptop + mobile on same LAN) and send real-time messages & images.
6. Open **TCE Buddy** (floating button) and test AI responses.
7. Restart the backend server and verify all data persists in MongoDB (`tce_connect`).

---

## 8. Hosting on Vercel and Render

The frontend is a Vercel static site, the API/socket server runs on Render, and MongoDB Atlas provides the database. For a no-cost setup, use Atlas's M0 free cluster and the free Vercel/Render plans, subject to each provider's current quotas and terms. Render's free filesystem is temporary, so uploaded images can disappear after a restart or redeploy.

### Deploy the backend to Render

1. In MongoDB Atlas, create an **M0 Free** cluster, a database user with access to the `tce_connect` database, and a database named `tce_connect`.
2. In the Atlas Network Access settings, allow the outbound IP addresses listed for your Render service. Do not use `0.0.0.0/0` for production.
3. Copy the Atlas connection string and replace its username/password placeholders. URL-encode special characters in the password.
4. Push the project to a GitHub repository. In Render, create a **Blueprint** from the repository root. Render reads `render.yaml`, which configures the API on the free plan, selects Node.js 24, and builds from `backend/`.
5. Set the prompted environment variables in the Render dashboard:
   - `MONGODB_URI`: the Atlas connection string, with the database name `tce_connect`.
   - `COLLEGE_VERIFICATION_CODE`: a private code for student verification.
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD`: a valid `@tce.edu` admin address and a unique, strong password.
   - `CORS_ORIGINS`: the exact Vercel site origin, such as `https://your-project.vercel.app` (no trailing slash). Add additional comma-separated origins only when needed.
   - `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM`: the mail sender settings. Use a newly generated Gmail App Password if using Gmail.
6. Wait for the service health check at `/api/health` to pass and copy the Render service URL.

Render generates `JWT_SECRET` and `PASSWORD_RESET_SECRET` from the Blueprint. Do not copy local `.env` files or credentials into the repository. The repository ignores `.env` variants except the safe `.env.example` templates.

### Deploy the frontend to Vercel

1. Import the same GitHub repository into Vercel and set **Root Directory** to `frontend`.
2. Use `npm run build` as the build command and `dist` as the output directory.
3. Add the environment variable `VITE_API_URL` with the Render service URL, for example `https://tce-connect-api.onrender.com`. Do not append `/api`.
4. Deploy or redeploy after setting `VITE_API_URL`; Vite embeds this value at build time.

`frontend/vercel.json` provides the SPA fallback. The frontend and real-time socket connections use the configured Render URL.

### Uploaded images

Render's default filesystem is ephemeral, so uploaded images can disappear on restart or redeploy. For persistent uploads, attach a Render persistent disk (paid plan), mount it at `/var/data`, and set `UPLOADS_DIR=/var/data/uploads` in the Render environment. Without a persistent disk or external object storage, treat uploads as temporary.

Hosted operation requires internet access to Vercel, Render, MongoDB Atlas, and SMTP; it is no longer an offline-only deployment.
