# PaperKit — Supabase Setup (5 minutes)

Your app is already wired to your existing project:

- **Project URL:** `https://your-project.supabase.co`
- **Publishable key:** `YOUR_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (already in the app)

Everything PaperKit uses is prefixed **`paperkit_`**, so your other project's tables
(e.g. `student_profiles`) are **never read or modified**. Follow the steps once.

---

## Step 1 — Create the tables (run the SQL)

1. Open your Supabase dashboard → **SQL Editor** → **New query**.
2. Paste the entire contents of **`supabase/schema.sql`** (in this folder).
3. Click **Run**. It is **idempotent** — safe to run again any time.

This creates:

| Table | Purpose |
|---|---|
| `paperkit_profiles` | One row per user: name, profession, email, phone |
| `paperkit_admins` | Admin email list (your email is pre-seeded) |
| `paperkit_notifications` | Announcements you send from the Admin Panel |
| `paperkit_posters` | Popup posters (image + button + close + duration) |
| `paperkit_banners` | The home hero banner |
| `paperkit_toolbox` | Admin-managed external tools (icon / link / about) |
| `paperkit_events` | Lightweight usage analytics |

It also enables **Row-Level Security** (users see only their own profile; only admins
write content) and creates a public-read / admin-write **storage bucket** named `paperkit`.

> ✅ After this runs, the app's console 404s (`PGRST205 paperkit_*`) disappear.

---

## Step 2 — Enable Google login

1. Dashboard → **Authentication → Providers → Google** → toggle **Enable**.
2. You need a Google OAuth client. In [Google Cloud Console](https://console.cloud.google.com/):
   - **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**.
   - **Authorized redirect URI:**
     ```
     https://your-project.supabase.co/auth/v1/callback
     ```
   - Copy the **Client ID** and **Client secret** back into the Supabase Google provider.
3. Save.

> Email/password login already works out of the box — no extra setup needed.

---

## Step 3 — Allow the app's redirect (THIS is the Google-login fix)

> **Required.** If the app's redirect is not in this list, Supabase ignores it and
> falls back to the project **Site URL** — which on this shared project points at the
> *other* (BEU BABA) website. That is exactly why Google sign-in landed on the wrong
> site. Adding these URLs does **not** disturb the other project; it only allow-lists
> additional return targets.

Dashboard → **Authentication → URL Configuration**:

- **Site URL:** leave as-is (the other project uses it). Do **not** change it.
- **Redirect URLs → Add URL** (add each, keep the existing ones):
  ```
  paperkit://auth-callback
  https://paperkittoll.netlify.app/**
  http://localhost:5173/**
  ```
  - `paperkit://auth-callback` — the Android deep link (already registered in the Manifest).
  - the `https://…/**` wildcard — your hosted web build.
  - the `http://localhost:5173/**` wildcard — local dev/preview.

No Google Cloud Console change is needed: the authorized redirect URI there stays
`https://your-project.supabase.co/auth/v1/callback` (already configured).

---

## Step 4 — Become the admin

1. Open the app and **sign up / sign in** with **`abhishekyadav954698@gmail.com`**
   (this email is pre-seeded in `paperkit_admins`).
2. Complete the profile (name, profession, phone).
3. The **Admin Panel** tab appears automatically. Regular users never see it.

To add another admin later, run in SQL Editor:
```sql
insert into public.paperkit_admins (email) values ('newadmin@example.com')
on conflict (email) do nothing;
```

---

## Step 5 — Try it

- **Admin Panel → Notifications:** send a test announcement → it shows in the user's
  inbox and as a native notification.
- **Admin Panel → Posters:** upload an image, optional button + URL, set a visibility
  window → it pops up for users until they close it or it expires.
- **Admin Panel → Banner:** change the home hero text/image/link.
- **Admin Panel → Toolbox:** add a tool with an icon, link and description.
- **Admin Panel → Users:** view every PaperKit user's profile details.

---

## How "use vs browse" works

- **Browse:** anyone can open and read every tool page — no login.
- **Use:** running a tool requires a signed-in user with a **complete profile**
  (`full_name` + `profession` + `phone`). The app shows a friendly login wall otherwise.
- The login screen offers **Continue with Google** and **email/password**.

## Privacy & safety notes

- Only `paperkit_*` tables and the `paperkit` storage bucket are touched.
- RLS guarantees a user can only read/write their **own** profile; content tables are
  public-read (active rows) but **admin-only write**.
- File processing (PDF/image/OCR) stays **on-device**; Supabase only stores accounts,
  admin content and analytics — never the user's documents.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Console `PGRST205 paperkit_profiles` | You haven't run Step 1 yet. Run `schema.sql`. |
| Google button does nothing | Step 2 (provider) or Step 3 (redirect URL) missing. |
| Admin Panel not showing | Sign in with the exact seeded email; check `paperkit_admins`. |
| Image upload fails in Admin (`Bucket not found`) | Run **`supabase/fix-storage.sql`** in the SQL Editor (creates the bucket + policies), then retry. Or paste an **Image link** in the Admin image field instead of uploading. |
| Google login opens the other project's site | The app redirect isn't allow-listed — do **Step 3** (add `paperkit://auth-callback` + your web origin to Redirect URLs). |
