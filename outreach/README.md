# Outreach sender (studio@glimsera.com)

Zero-dependency Node script that sends the 3-email sequence from `templates.js` through Hostinger Mail.
It saves a copy of each email in your Sent folder, reads replies, and stops follow-ups for anyone who answered.
The plan and the rules are in [`docs/OUTREACH.md`](../docs/OUTREACH.md).

## Setup (once, on your computer)

1. Get the repo and Node 18+.
2. Create `outreach/private/.env` (this folder is gitignored):

   ```
   OUTREACH_USER=studio@glimsera.com
   OUTREACH_PASS=your-mailbox-password
   OUTREACH_FROM_NAME=Mayur Sevak
   OUTREACH_ADDRESS=Your business postal address, City, Country
   OUTREACH_DAILY_MAX=15
   ```

3. Put the prospect list at `outreach/private/prospects.csv`. Only rows with `approved=y` are ever emailed.
   Columns: `id,business,first_name,email,country,city,rating,reviews,topic,topic_count,ig_status,ig_last_post,uk_ltd,approved` (extra columns are ignored).
4. Send yourself a test, then check it in Gmail or Outlook (look at Inbox vs Spam, and "show original" for `dkim=pass`):

   ```bash
   node outreach/send.js test your-own@gmail.com
   ```

## Daily routine (10 minutes)

```bash
node outreach/send.js replies      # first: read replies, stop their follow-ups
node outreach/send.js status       # what's due
node outreach/send.js preview --n 5
node outreach/send.js run          # sends what's due, 2–5 min apart, up to the daily cap
```

Reply to every "yes" by hand from webmail within 2 hours, with the full signature (`signature.html`).

## Safety built in

- UK rows are refused unless `uk_ltd=y` (PECR: no cold email to sole traders).
- US rows are refused until `OUTREACH_ADDRESS` is set (CAN-SPAM).
- Anyone who replies is never followed up. "no", "stop", "unsubscribe" and "not interested" go to `suppress.txt` for good.
- A `List-Unsubscribe` header on every email.
- Rolling 24-hour cap, and it stops by itself if Hostinger pushes back (rate limit or spam block).
- The password is read from `.env` only and never printed.
