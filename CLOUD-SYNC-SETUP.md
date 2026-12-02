# Cloud Sync Setup (shared users & sites across devices)

This makes your app share the same **users** and **sites** list across every
device, securely. The secret stays on a small serverless "Worker" — never in
anyone's browser, and never in this public repo.

You deploy the Worker once (~10 minutes), then enter its URL + an app password
into the app on each device.

**You will need:** a free [Cloudflare](https://dash.cloudflare.com/sign-up)
account. Nothing to install.

---

## Part A — Deploy the Worker (once)

### 1. Create the Worker
1. Sign in at https://dash.cloudflare.com
2. Left sidebar → **Workers & Pages** → **Create** → **Create Worker**.
3. Give it a name, e.g. `so-sync`. Click **Deploy** (it deploys a placeholder).
4. Click **Edit code** (or **Continue to project → Edit code**).
5. Delete everything in the editor and paste the entire contents of
   **`cloud-sync-worker.js`** (in this repo). Click **Deploy**.

### 2. Create the data store (KV) and connect it
1. Sidebar → **Storage & Databases** → **KV** → **Create a namespace**.
   Name it `so-config` → **Add**.
2. Go back to your Worker → **Settings** → **Bindings** → **Add** →
   **KV namespace**.
   - **Variable name:** `SO_KV`  ← must be exactly this
   - **KV namespace:** select the `so-config` one you just made
   - **Save**.

### 3. Set the app password (secret)
1. Still in the Worker → **Settings** → **Variables and Secrets** → **Add**.
2. Type: **Secret**. Name: `APP_PASSWORD` (exactly). Value: choose a strong
   password — this is what your staff will type into the app. **Save**.

> After adding the binding and secret, click **Deploy** once more so they take
> effect.

### 4. Copy your Worker URL
On the Worker's page, copy its address — it looks like
`https://so-sync.<your-subdomain>.workers.dev`. That is your **Sync Server URL**.

---

## Part B — Connect the app (on each device)

1. Open the app. Tap in the admin PIN to sign in as **Administrator**.
2. Go to the **Admin** tab → **Cloud Sync Command Center**.
3. Make sure the mode toggle is set to **Cloud Sync** (not Local Server).
4. In **Cloud Sync Credentials**:
   - **Sync Server URL:** paste your Worker URL from step A4.
   - **App Password:** the `APP_PASSWORD` you set in step A3.
   - **Save**.
5. On the **first** device only, click **Push State to Cloud** once to upload
   your current users & sites.
6. On every other device, enter the **same** URL + App Password and click
   **Pull State from Cloud**. They now all share the same list.

That's it. From then on, changes sync automatically.

---

## How it works / security notes

- The app sends the **App Password** in an `X-App-Password` header on every
  read and write. Only holders of the password can see or change the data.
- The GitHub token / repo is **not involved** in sync anymore. Data lives in
  Cloudflare KV, so your staff PINs are **not** exposed in the public repo.
- To rotate the password: change the `APP_PASSWORD` secret in the Worker, then
  re-enter the new password on each device (**Change** button).
- Free tier limits (Cloudflare): 100,000 requests/day — far more than this app
  needs.

## Troubleshooting

- **"Unauthorized — the App Password is wrong"** → the password in the app
  doesn't match the Worker's `APP_PASSWORD` secret. Re-enter it, or re-set the
  secret and **Deploy** again.
- **"Could not reach the Sync Server"** → check the Sync Server URL is exactly
  the Worker address (starts with `https://`, no trailing path), the Worker is
  deployed, and the device is online.
- **"Worker is missing the APP_PASSWORD secret"** → you haven't added the
  secret yet (step A3), or didn't **Deploy** after adding it.
