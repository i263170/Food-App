# Foodie — Food Delivery App

An interactive food delivery app with animated UI, customer authentication, order history, and an admin portal. Built with React, Vite, Tailwind CSS, Framer Motion, and Supabase.

## SDLC Phases Applied

| Phase | What was done |
| --- | --- |
| 1. Planning | Defined scope: customer browsing, cart, checkout, auth, order history, admin management |
| 2. Requirements | User stories: customers browse/order, admin manages menu and orders |
| 3. Design | Responsive animated UI, Supabase schema (`menu`, `orders`), PKR pricing |
| 4. Development | React components, Supabase client, auth, cart, order tracking, admin dashboard |
| 5. Testing | Build (`vite build`) verifies production bundle; manual flows validated |
| 6. Deployment | Static build served via GitHub Pages (base path configured) |
| 7. Maintenance | Env-driven Supabase config, `.env.example`, `SUPABASE_SETUP.md` for updates |

## Features

- Animated hero, menu grid, search and category filters
- Cart with add/remove quantities
- Checkout saved to Supabase `orders` table
- Customer sign-up / sign-in and order history with live status
- Admin portal: manage menu (add/edit/delete) and update order status

## Tech Stack

- React 19 + Vite
- Tailwind CSS
- Framer Motion (animations)
- Supabase (auth + database)

## Setup

1. Install dependencies:
   ```
   npm install
   ```
2. Create `.env` from `.env.example` and add your Supabase URL and anon key:
   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   ```
3. Run the SQL in `SUPABASE_SETUP.md` to create tables.
4. Create an admin user in Supabase Auth.
5. Start locally:
   ```
   npm run dev
   ```

## Scripts

- `npm run dev` — local dev server
- `npm run build` — production build
- `npm run lint` — lint with Oxlint
- `npm run preview` — preview production build

## Deployment

Static production build in `docs/` is committed for GitHub Pages. To redeploy:
```
npm run build
copy dist/* docs
git add docs
git commit -m "Deploy"
git push
```
