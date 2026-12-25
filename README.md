<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1jBegr14pY-aiqnH3QEMmzULrjXYhhxbs

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Supabase setup

API routes require `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `SUPABASE_JWKS_URL` on the server. The secret key must not use a `VITE_` prefix. Set the matching server variables in Vercel and the browser-safe `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` values for the client.

Run these SQL files in the Supabase SQL Editor when setting up or updating the project:

1. `supabase/activity.sql` for activity rankings.
2. `supabase/live_polls.sql` for live polls.
3. `supabase/auto_approve_members.sql` to approve verified members automatically and approve existing pending members.

If activity data still fails to load on an existing database, run `supabase/fix_activity_access.sql` to grant the API role access and create the activity table safely.
