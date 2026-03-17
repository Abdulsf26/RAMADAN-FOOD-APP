# Deploying to Render

This guide walks you through deploying the SSN SNU Muslims Ramadan Food Management System to [Render](https://render.com) as a **Static Site**.

---

## Prerequisites

1. A [Render account](https://dashboard.render.com/register)
2. Your code pushed to a **GitHub** (or GitLab) repository
3. Your Supabase project URL and Anon Key

---

## Step 1: Push Code to GitHub

If you haven't already, initialize git and push:

```bash
cd app
git init
git add -A
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

> **Important:** Make sure `.env` is in your `.gitignore` so your Supabase keys are not committed.

---

## Step 2: Create a Static Site on Render

1. Go to [Render Dashboard](https://dashboard.render.com)
2. Click **New** → **Static Site**
3. Connect your GitHub repo
4. Configure the following:

| Setting              | Value             |
|----------------------|-------------------|
| **Name**             | ssn-snu-muslims   |
| **Branch**           | main              |
| **Root Directory**   | app               |
| **Build Command**    | `npm install && npm run build` |
| **Publish Directory**| `dist`            |

---

## Step 3: Add Environment Variables

In the Render dashboard, go to your static site's **Environment** tab and add:

| Key                      | Value                                    |
|--------------------------|------------------------------------------|
| `VITE_SUPABASE_URL`     | `https://your-project.supabase.co`       |
| `VITE_SUPABASE_ANON_KEY`| `your-anon-key-here`                     |

These are used at **build time** by Vite.

---

## Step 4: Add Rewrite Rules (SPA Routing)

Since this is a single-page app, you need to add a rewrite rule so all routes serve `index.html`.

Create a `_redirects` file in the `app/public/` directory:

```
/*    /index.html   200
```

Or in Render dashboard, go to **Redirects/Rewrites** and add:

| Source | Destination    | Action  |
|--------|----------------|---------|
| `/*`   | `/index.html`  | Rewrite |

---

## Step 5: Deploy

Click **Create Static Site**. Render will:
1. Clone your repo
2. Run `npm install && npm run build`
3. Serve the `dist/` folder

Your site will be live at `https://your-site-name.onrender.com`.

---

## Updating the Site

Every push to the `main` branch will trigger an automatic re-deploy on Render.

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| **Blank page** | Check browser console. Likely missing env vars — make sure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in Render. |
| **Build fails** | Check the build logs in Render. Run `npm run build` locally first to verify. |
| **404 on refresh** | Add the `_redirects` file or SPA rewrite rule as described in Step 4. |
| **Supabase errors** | Verify your Supabase project is running, RLS policies are configured, and the anon key is correct. |
