# PatoApp 🐤

A habit app for couples with a shared duckling to take care of. See [docs/SPEC.md](docs/SPEC.md) for everything the app does.

## 1. Supabase (database + login) — ~5 min
1. Create a free project at [supabase.com](https://supabase.com) (region: EU West).
2. **SQL Editor → New query** → paste the whole [supabase/schema.sql](supabase/schema.sql) → **Run**.
3. **Authentication → Sign In / Providers → Email**: turn **off** "Confirm email" (so you can log in right away).
4. **Project Settings → API**: copy the *Project URL* and the *anon public* key.
5. Copy `.env.example` to `.env` and paste them in:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```

## 2. Run locally
```bash
npm install
npm run dev
```
Open the "Network" URL it prints on your iPhone (same Wi-Fi) to try it on the phone.

Test the duck's room in any weather: add `?phase=night&sky=snow&temp=2` to the URL
(phase: dawn · morning · afternoon · sunset · night — sky: clear · clouds · rain · storm · snow · fog).

## 3. Put it online (Vercel)
1. Push this folder to a GitHub repo (GitHub Desktop works).
2. On [vercel.com](https://vercel.com) → **Add New → Project** → import the repo.
3. In **Environment Variables** add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` → **Deploy**.

## 4. Install on iPhone
Open the Vercel URL in **Safari** → Share → **Add to Home Screen**. 
One of you signs up and adopts the duck; the other signs up and joins with the 6-letter code.

## Structure
- `supabase/schema.sql` — tables, permissions (RLS) and all the rules for coins, rewards and messages.
- `src/duck/` — the duck (SVG, moods, outfits) and its room (live Lisbon weather).
- `src/pages/` — Today, Goals, Duck, Rewards, Us.
- `src/lib/` — data store (realtime sync), habit/streak logic, dates (Europe/Lisbon).
