# Job Hunting Agent

Automated remote job scraper + AI cover letter generator. Built for Shiva's remote job search.

## What It Does

Every morning at 8:30 AM IST, it:
1. **Scrapes** 4 job boards: Remotive, We Work Remotely, Himalayas, RemoteOK
2. **Filters** jobs matching your keywords (Node.js, TypeScript, backend, etc.)
3. **Removes** duplicates and jobs you've already seen
4. **Generates** tailored cover letters for each job using Claude AI
5. **Emails** you a beautiful digest with all new jobs + cover letters
6. **Tracks** what you've applied to and reminds you to follow up after 5 days

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
```
Fill in your `.env`:
- `GMAIL_USER` — your Gmail address
- `GMAIL_APP_PASSWORD` — Gmail App Password (same as your outreach script)
- `ANTHROPIC_API_KEY` — get from console.anthropic.com
- `DIGEST_EMAIL` — where to send the daily digest (can be same as Gmail)

### 3. Test it once
```bash
npm start
```

### 4. Run on schedule (daily 8:30 AM IST)
```bash
# Option A: keep terminal open
npm run schedule

# Option B: background with pm2 (recommended)
npm install -g pm2
pm2 start index.js --name job-hunter -- --schedule
pm2 save
pm2 startup  # auto-start on reboot
```

## Commands

| Command | Description |
|---------|-------------|
| `npm start` | Run pipeline once now |
| `npm run schedule` | Run daily at 8:30 AM IST |
| `npm run stats` | Show tracker stats + follow-ups |

## Tracking Applications

After you apply to a job, record it in `data/tracker.json` under `applied`:
```json
{
  "id": "remotive-12345",
  "title": "Backend Engineer",
  "company": "Acme Corp",
  "url": "https://...",
  "appliedAt": "2025-01-15T10:00:00.000Z",
  "status": "applied",
  "followedUp": false
}
```

The bot will automatically remind you to follow up after 5 days.

## Job Sources

| Source | URL | Type |
|--------|-----|------|
| Remotive | remotive.com | API |
| We Work Remotely | weworkremotely.com | RSS |
| Himalayas | himalayas.app | API |
| RemoteOK | remoteok.com | API |

## Customization

Edit `.env` to change:
- `JOB_KEYWORDS` — what to search for
- `JOB_EXCLUDE_KEYWORDS` — filter out senior/principal roles
- `YOUR_NAME`, `YOUR_GITHUB`, etc. — used in cover letter generation

Edit `src/coverLetter.js` → `YOUR_BIO` to update your background details.
