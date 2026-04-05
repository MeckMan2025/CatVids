# CatVids — Daily AI Cat Comedy Videos

## Project Overview
A daily AI-generated funny cat comedy video site, evolved from the DailyFunnyCat image project. Generates one new cat video per day from a 30-day rotating prompt schedule using Google Veo 3.1 Lite.

## URLs & Repos
- **Site**: catvids.meckman.org (Cloudflare)
- **GitHub**: https://github.com/MeckMan2025/CatVids
- **Base project reference**: ./DailyFunnyCat/ (original image version at cat.meckman.org)

## Architecture — Split Pipeline
Generation runs on Andrew's Mac. Serving runs on Cloudflare. The Worker never touches Veo.

### Mac (the brain)
- **Cron job** runs daily at 7 AM EST via launchd
- Generates video via Veo 3.1 Lite API (@google/genai SDK)
- Uploads the MP4 to Cloudflare R2 via S3-compatible API
- Mac stays plugged in 24/7 — other cron jobs also run on this machine
- **Dock icon app** (macOS .app bundle) allows manual on-demand generation anytime

### Cloudflare (the display)
- **Worker** at catvids.meckman.org serves the gallery website
- Reads videos from R2 bucket, renders gallery with Meckman UX
- No generation logic — purely a read-only gallery server
- **R2 bucket** stores all generated MP4s

### Content
- 30-day rotating prompt schedule in weekly-schedule.json
- Prompt selection: `daysSinceEpoch % 30`

## Key Files
- `weekly-schedule.json` — 30 video prompts (machine-readable, used by generation code)
- `weekly-schedule.txt` — Same 30 prompts (human-readable reference)
- `video-generation-preferences.txt` — Full Veo 3.1 API usage guide, prompting tips, gotchas
- `.env` — GOOGLE_API_KEY for Veo 3.1 API
- `DailyFunnyCat/` — Original image project for reference (UX, Worker structure, R2 setup)

## UX Design — Meckman Design System V4
All UI must follow the Meckman Design System defined in `DailyFunnyCat/Meckman_UX_Design_Standard_V4.md`:
- **Colors**: Black (#000) bg, Charcoal (#2A2A2A) panels, Tan (#FFF2CC) accents, Red (#CC0000) curiosity sparks
- **Ratio**: 70% Black / 20% Charcoal / 8% White & Gray / 2% Tan + Red
- **Layout**: Centered stacked content, max-width 680px, rounded panels (12px), thin tan borders
- **Typography**: System fonts, white headings, light gray body text
- **Red accent**: One per view, used sparingly (heading underline, hover state, structural dot)
- **Tone**: "Every Meckman modal is a moment of clarity in a dark space"
- See `DailyFunnyCat/src/index.js` for the existing CSS implementation (MECKMAN_STYLES)

## Video Format
- Aspect ratio: 9:16 vertical (TikTok/Reels/Shorts optimized)
- Duration: 8 seconds
- Resolution: 720p
- All videos feature cats with spoken dialogue — the punchline is audio-driven

## Veo 3.1 API Quick Reference
- Model: `veo-3.1-lite-generate-preview` ($0.05/sec = ~$0.40 per 8s video)
- durationSeconds must be a NUMBER not string: 4, 6, or 8
- aspectRatio: "9:16" for vertical
- Safety filter rejects real people's names — don't use them in prompts
- See `video-generation-preferences.txt` for full details

## Daily Generation Logic (runs on Mac)
1. Determine current day number: `Math.floor(Date.now() / 86400000) % 30` to pick prompt from schedule
2. Generate video via Veo 3.1 Lite API (takes 1-3 minutes)
3. Upload MP4 to Cloudflare R2 bucket via S3-compatible API with key like `videos/2026-04-05-banjo-cat.mp4` and metadata (title, day number, prompt)
4. Gallery at catvids.meckman.org picks it up automatically on next page load

## Mac Cron Setup (launchd)
- Create a launchd plist at `~/Library/LaunchAgents/com.meckman.catvids.plist`
- Runs the generation + upload script daily at 7 AM EST
- Mac must be awake and plugged in (it is — other crons run here too)

## Dock Icon (manual trigger)
- Create a macOS .app bundle in /Applications (or ~/Applications) that runs the same generation + upload script on demand
- Use Automator or a shell script wrapped in an .app so it appears in the Dock
- Allows Andrew to generate a new cat video anytime with one click

## Gallery UX
- Home page shows video gallery (newest first)
- Each entry: embedded video player + date + title from schedule
- Videos play inline, muted by default, tap to unmute
- Mobile-first vertical layout since videos are 9:16
- Follow DailyFunnyCat gallery pattern but adapted for video
