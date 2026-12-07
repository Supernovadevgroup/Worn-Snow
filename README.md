# Worn Sports

Snowboard gear tracker: log ride days, track wear on each piece of gear, get wax/tune reminders, and know when to replace.

Built with Expo (React Native, Expo Router, TypeScript) and Supabase.

## Run it

```bash
npm install
cp .env.example .env   # fill in your Supabase URL and publishable key
npx expo start         # press w for web, or scan the QR code with Expo Go
```

Anonymous sign-ins must be enabled in the Supabase project (Authentication → Providers).

## Layout
- `src/app/`: screens (Expo Router). Tabs: Quiver, Log a day, Shop, Profile, plus gear detail and the add-gear form
- `src/lib/gear.ts`: wear and care logic (days used, cost per day, life used, wax/tune due)
- `src/data/store.tsx`: loads and saves data in Supabase
- `supabase/migrations/`: database schema with row-level security

## Waitlist page
- `docs/index.html` is a standalone page (published by GitHub Pages from `main` → `/docs`) (no build step). Signups go to the `waitlist` table in Supabase (insert-only; nobody can read it through the API).
- Preview locally: `node scripts/serve-site.mjs` then open http://localhost:8090
- Tag where signups come from with `?ref=`, e.g. `https://yoursite/?ref=instagram`.
- See signups in the Supabase dashboard → Table editor → `waitlist`.
