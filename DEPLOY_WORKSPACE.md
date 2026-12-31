# SequentMath — Open Testing Deployment Guide

This package is configured in **Open Testing Mode** (`SEQUENT_OPEN_TESTING=true`), allowing anyone to open the app and switch between all four researcher personas (`elena`, `kenji`, `amara`, `tomas`) without a Google Workspace login or per-researcher access key.

## Option 1: Run Locally

Requires **Node.js 22+**.

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. No `.env` file is required (set `GEMINI_API_KEY` in `.env` only if you want Gemini-powered RAG synthesis and status drafts).

## Option 2: Deploy Publicly on Google Cloud Run

Requires the [Google Cloud CLI (`gcloud`)](https://cloud.google.com/sdk/docs/install) and a Google Cloud project with billing enabled.

```bash
gcloud auth login
gcloud config set project <YOUR_PROJECT_ID>
chmod +x deploy-cloudrun.sh
./deploy-cloudrun.sh
```

To include a Gemini API key:

```bash
GEMINI_API_KEY="YOUR_GEMINI_API_KEY" ./deploy-cloudrun.sh
```

The script prints a public HTTPS URL at the end that you can share with any tester.

## Re-Enabling Access Controls Later

To lock the app back down for private use:
1. Set `SEQUENT_OPEN_TESTING=false` and configure `SEQUENT_ACCESS_KEYS`.
2. Deploy to Cloud Run with `--no-allow-unauthenticated --iap` and grant `roles/iap.httpsResourceAccessor` only to authorized Google Workspace accounts.
