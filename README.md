# Inside Out Pickle Club app

Open play queue, live courts, admin score entry, standings, awards and member profiles.
Built with Vite + Supabase, hosted on Vercel.

## One-time setup (about 20 minutes)

### 1. Supabase: create the database
1. In Supabase, create a new project (region: Singapore is closest to the Philippines).
2. Open **SQL Editor → New query**, paste everything from `supabase/schema.sql`, click **Run**.
3. Go to **Project Settings → API** and keep this page open. You need:
   - **Project URL**
   - **anon public** key (safe to use in the app; never use the `service_role` key here)

### 2. GitHub: put the code online
1. Create a new **private** repository called `insideout-club` (leave it empty).
2. Upload all files from this folder (or let Claude push them for you).

### 3. Vercel: publish the app
1. **Add New → Project → Import** the `insideout-club` repository.
2. Framework: **Vite** (auto-detected).
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon public key
4. Click **Deploy**. You get a link like `insideout-club.vercel.app`.

### 4. Supabase: allow logins from your app
1. **Authentication → URL Configuration**
   - **Site URL**: your Vercel link, e.g. `https://insideout-club.vercel.app`
   - **Redirect URLs**: add the same link
2. Email links work right away (Supabase's built-in email sends a few per hour; add your own SMTP later for more).
3. Optional, Google sign-in: **Authentication → Providers → Google**, turn it on and follow Supabase's steps to create a Google OAuth client.

### 5. Make yourself admin
1. Open your app, sign in once.
2. In Supabase **SQL Editor**, run (with your email):
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
   ```
3. Reload the app. You'll see **Admin** under your photo and the admin tools.

## Running open play
- **Home → New open play**: date, time, courts, fee, slots.
- **Courts → Check in players**: search members or add walk-in guests (paid at the desk).
- Pick a queue mode, then **Enter score** after each game. The next group is called automatically on everyone's phone.
- **Awards → Close session and announce awards** at the end of the night.

## Install on phones
- iPhone: open the link in Safari → Share → **Add to Home Screen**.
- Android: open in Chrome → menu → **Add to Home screen**.

## Coming next
- Phase 2: QR Ph payments through PayMongo that check players in automatically.
- Phase 3: save award cards as images for stories, DUPR export, custom domain.

## Chat
Run `supabase/chat.sql` once in the Supabase SQL editor (already applied to the live project). GIF search needs `VITE_GIPHY_KEY` set in Vercel.
