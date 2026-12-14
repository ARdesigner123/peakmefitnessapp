# Peak Me 🏔️

A cute, mobile-first fitness app built with **Next.js** and a **Neon Postgres** database, ready to deploy on **Vercel**.

## Features

- **Onboarding**: asks for your name, creates your account, then gives an animated 9-step tour of the app (you can replay it from Settings).
- **Profile**: a cute default buddy avatar, or upload your own photo. Enter height, weight, age and activity level to get your **BMI** (with a colour scale), resting calories (BMR) and daily calorie needs.
- **Track**: calories eaten (by meal, with quick-add foods), calories burned (from workouts and runs), **water intake** with a daily goal, and a daily **supplement** checklist (protein powder, creatine, vitamins and more).
- **Train**: log Bench Press, Push Ups, Shoulder Press, Lat Pulldowns, Chest Press, Squats, Deadlifts, cardio and more, with sets, reps, weight and time. Calories are estimated with MET values. Also shows personal bests and a 14-day chart.
- **Run**: a Strava-style GPS tracker. Shows a live map (OpenStreetMap) with your route and location, plus distance, time, pace and calories. Supports pause and resume. Saved runs show a route thumbnail.
- **Plan**: a monthly calendar for scheduling gym, run or class sessions by day and time, optionally shared with a group.
- **Groups**: create a group (for example "Anytime Fitness Bedok") and share the invite code. Members see who is training when ("Bibi · Gym session · 6:00 PM"). **Admins** also get a stats dashboard with each member's 30-day workouts, km run, calories, favourite exercises, last active date and a recent-activity feed. Admins can promote or remove members.
- **Quests, badges and points**: daily and weekly quests (hit your water goal, log a workout, run 5 km a week and more) plus 16 achievement badges. Finishing one lets you claim points and XP, and XP raises your level.
- **Character shop**: spend points to unlock new buddy characters (Iron Pump, Volt Rush, Frosty, Shadow Ninja, Lava Beast) and use one as your avatar.
- **PeakMe Premium ($3/month)**: 2× points on every quest and badge, two Premium-only characters, a gold crown on your avatar, 4-week progress insights, and unlimited groups (free accounts can create 2).
- **Settings**: a dark mode switch (light mode is the default), a reduce-animations switch, tutorial replay, and account deletion.

## Tech

| Part | Choice |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS v4 |
| Database | Neon Postgres via `@neondatabase/serverless` |
| Auth | Email + password (bcrypt) with a signed httpOnly cookie (`jose`) |
| Maps | Leaflet + OpenStreetMap tiles |

The database schema is in `db/schema.sql`. `npm run build` runs `scripts/migrate.mjs` first, so **every Vercel deploy creates or updates the tables automatically**. The migration is safe to run many times.

## Deploy: Neon + Vercel

1. **Create the database.** At [neon.tech](https://neon.tech), create a project and click **Connect**. Copy the **pooled** connection string (`postgresql://...neon.tech/neondb?sslmode=require`).
2. **Make a session secret.** Run this command:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. **Import the repo into Vercel.** In [vercel.com/new](https://vercel.com/new), import `peakmefitnessapp`. The framework is detected as Next.js automatically.
4. **Add environment variables** before deploying (Settings → Environment Variables):
   - `DATABASE_URL`: your Neon connection string
   - `AUTH_SECRET`: the random string from step 2
   
   - Optional, for real payments: `STRIPE_SECRET_KEY` (from the Stripe dashboard) and `STRIPE_PRICE_ID` (a $3/month recurring price; leave it out and the app creates the price inline). Without a Stripe key, the Premium button starts a free 30-day **demo** membership so you can try every feature.

   Alternatively, add Neon from the Vercel **Storage / Marketplace** tab. It sets `DATABASE_URL` for you, but you still need to add `AUTH_SECRET`.
5. **Deploy.** The build creates the tables in Neon, and the app goes live at `https://your-project.vercel.app`.

> GPS run tracking needs HTTPS, which Vercel gives you automatically. On phones, allow location access when asked and keep the screen open while running. Use "Add to Home Screen" for an app-like experience.

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in DATABASE_URL and AUTH_SECRET
npm run db:migrate
npm run dev
```

`DATABASE_URL` can be a Neon URL or any normal Postgres URL. Local Postgres is supported through `pg`.

## Project layout

```
app/
  (app)/            logged-in screens: home, track, workouts, run, schedule, groups, profile
  welcome/          onboarding (name → account → feature tour)
  login/
  api/              JSON route handlers (auth, me, day, food, water, supplements, workouts, runs, schedules, groups)
components/         AppShell (nav + user context), Avatar (cute buddy), RunMap (Leaflet), UI bits
lib/                db (Neon/pg query helper), auth, fitness maths (BMI, BMR, MET, haversine), client helpers
db/schema.sql       database tables
scripts/migrate.mjs applies the schema
```

## Privacy note

When someone joins a group, its admins can see that member's workout and run stats and any sessions they share with the group. The join screen tells users this. Sessions are private unless shared with a group.
