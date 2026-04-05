# CatVids

A daily AI-generated funny cat comedy video, every day.

**Live site:** [catvids.meckman.org](https://catvids.meckman.org)

## What is this?

CatVids generates a new 8-second AI cat comedy video every morning at 7 AM using Google Veo 3.1. Each video features a cat in a ridiculous scenario with spoken dialogue — the punchline is audio-driven. Videos rotate through a 30-day schedule of prompts, from Corporate Cat to Cat News Anchor.

## How it works

**Generation (runs on a Mac):**
- A daily cron job picks today's prompt from a 30-day rotating schedule
- Generates a 9:16 vertical video via Veo 3.1 Lite API
- Uploads the MP4 to Cloudflare R2

**Gallery (runs on Cloudflare):**
- A Worker at [catvids.meckman.org](https://catvids.meckman.org) serves a video gallery
- Reads videos from R2, displays them newest-first
- Videos play inline, muted by default, tap to unmute
- Mobile-first since all videos are vertical

There's also a macOS Dock app for on-demand generation anytime.

## Setup

1. Clone the repo
2. Copy `.env.example` to `.env` and fill in your API keys:
   - `GOOGLE_API_KEY` — Google AI / Veo 3.1 API key
   - `ACCESS_KEY_ID` / `SECRET_KEY_ACCESS` — Cloudflare R2 S3 credentials
   - `ENDPOINTS_FOR_S3_CLIENTS_DEFAULT` — R2 S3 endpoint URL
3. Install dependencies:
   ```
   npm install
   ```
4. Generate a video:
   ```
   npm run generate
   ```
5. Deploy the gallery Worker:
   ```
   cd worker && npx wrangler deploy
   ```

## The Schedule

30 rotating prompts including hits like:
- **Corporate Cat** — "I put in my two weeks but they said I have nine lives worth of PTO to burn first."
- **Banjo Cat** — A fluffy gray cat strumming bluegrass on a porch at sunset.
- **Cat Lawyer** — "The witness clearly ate my client's homework and I have the bite marks to prove it."
- **Cat News Anchor** — "Breaking news: the red dot has been spotted in the living room. This is not a drill."

See `weekly-schedule.txt` for the full lineup.

## Tech Stack

- [Google Veo 3.1 Lite](https://ai.google.dev/gemini-api/docs/video) — AI video generation
- [Cloudflare Workers](https://workers.cloudflare.com/) — Gallery hosting
- [Cloudflare R2](https://developers.cloudflare.com/r2/) — Video storage
- Node.js + macOS launchd — Daily automation

## License

[MIT](LICENSE)
