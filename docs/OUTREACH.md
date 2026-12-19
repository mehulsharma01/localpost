# LocalPost cold email: 2 paying clients from US and UK cleaners

**Goal:** 2 cleaning businesses on $49/month, from cold email alone.
**From:** studio@glimsera.com (Hostinger Mail), sent by a real person.
**Method:** short, personal emails about *their* reviews. One easy ask: "reply yes and I'll make you a free post from one of your reviews". Selling happens only after they reply.

---

## 1. Checks before the first send

| Check | Status | What to do |
|---|---|---|
| SPF for glimsera.com | OK: `include:_spf.mail.hostinger.com` | Nothing |
| DKIM | OK: `hostingermail-a._domainkey` is published | Nothing |
| DMARC | Set to `p=none` with no reports | Optional: add `rua=mailto:studio@glimsera.com` so you see if anyone spoofs you |
| Hostinger sending limit | 1,000/day on Business Starter, 3,000 on higher plans. Domains under 30 days old get less | We send 15–30 a day, far below it |
| Hostinger rules | Mail is for normal email, not bulk lists | Keep it 1:1, personal and slow. That's what the sender does |
| Landing page | `localpost.adsnora.com` didn't answer from our cloud check (502) | **Open it on your phone and check it loads** before sending anything |
| Who the email is from | The page says **Mayur Sevak** | Must be a real person who will answer the replies |
| Postal address | Missing | **Required by US law (CAN-SPAM)** in every US email. A business address or PO box is fine |

## 2. Who we email

**Keep:** independent house, end-of-tenancy, office and Airbnb cleaners. 4.5★ or more, 15–150 Google reviews, has a website.
**Skip:** franchises (Molly Maid, Maid Brigade, Maid2Clean, Bright & Beautiful, ecomaids, etc.), chains sharing one website, closed listings, and anyone already posting most weeks (they don't need us, or they already have someone).

**Best first:** Instagram linked but quiet for 30+ days (the email can say "your last post was in April"). Next: no Instagram linked at all.

### The law, by country

- **US (CAN-SPAM):** cold B2B email is allowed if the email is honest, the subject isn't misleading, it includes **a real postal address** and a **clear way to opt out**, and you honour opt-outs within 10 business days. The sender handles the last three. You provide the address.
- **UK (PECR + UK GDPR):** you can cold-email **limited companies and LLPs** with an opt-out. **Sole traders and ordinary partnerships need prior consent**, so we don't email them. Every UK prospect is checked against Companies House, and the sender refuses any UK row without `uk_ltd=y`. Scottish partnerships count as companies.
- Both: use only the business's published contact email (info@, hello@, or the one on their website). Keep a suppression list forever. Say who you are.

## 3. The emails

Plain, short, no links in the body, no images, no attachments. The free post is made **after** they say yes, so we never claim something exists that doesn't. The exact wording lives in `outreach/templates.js`. Below, "Sparkle Home" and its numbers are made up, for illustration.

**Email 1 (day 0). Subject:** `{Business}'s 4.9★ reviews`
> Hi there,
>
> I was looking at house cleaners in Austin, and Sparkle Home stands out: 4.9★ from 87 Google reviews, and 28 of them mention "thorough cleaning".
>
> Your Instagram doesn't show that yet. The last post was in April, and a lot of people check a cleaner's page before they let them into their home.
>
> Can I turn one of your reviews into a ready-to-post image for you? It's free, no catch. Just reply "yes".
>
> Mayur

The numbers come from Google: rating, review count, and Google's own count of reviews that mention a theme. If a business has no Instagram linked, line 2 becomes: *"I couldn't find an Instagram linked from your website, and a lot of people look for one before they let a cleaner into their home."*

**Email 2 (day 3, same thread):**
> Hi there, just bumping this up in case it got buried.
>
> The post would use one of your real 5★ reviews, quoted word for word, with Sparkle Home's name and number on it. Ready for Instagram, Facebook or your Google profile.
>
> Want it? Reply "yes" and I'll make it for you.

**Email 3 (day 7, same thread):**
> Hi there, last note from me.
>
> If posting isn't a priority right now, no problem at all. If it ever is, reply "send" and I'll make the post for you, free.
>
> All the best with Sparkle Home,

Every email ends with the plain signature and *"Not for you? Reply "no" and I won't email again."*

### When they reply "yes" (within 2 hours)

1. Run the pipeline on their Maps link: `node pipeline/run.js --url "<maps link>"`.
2. Send **one** post plus its caption, from your normal mailbox with the full signature, and one line on what you found ("9 of your reviews say you're always on time, so I led with that").
3. Then: *"If you want 2 more made for you, it takes 2 minutes here: localpost.adsnora.com/?ref=email. No obligation."*
4. After the 3 free posts: *"Want 30 like these every month for $49? Cancel anytime."* Close on WhatsApp if they prefer.

### Replies to have ready

- **"How much?"** "$49 a month for 30 posts and 15 stories, made from your reviews and your town. That's the founding price for the first 10 businesses. The first 3 are free, so you can see them first."
- **"Who are you?"** "I'm Mayur. I make social posts for cleaning businesses from their real Google reviews. I found you because your reviews are better than most in {city}."
- **"We already have someone."** "No problem. Keep the free post if it's useful."
- **"No" / "stop"**: don't reply. The sender adds them to the suppression list automatically.

## 4. Volume, timing and the numbers to 2 clients

| | |
|---|---|
| Week 1 | 15 new a day (plus follow-ups), Tue–Thu best |
| Week 2+ | 25 new a day if bounces are under 3% and nobody complains |
| Hard cap | 30 emails a day in total from studio@ |
| Send time | 8–10am the prospect's time. UK first, then US East (Tampa, Charlotte), then Central (Austin), then Mountain (Denver, Phoenix) |
| Gaps | 2–5 minutes between emails (the sender does this) |

**Funnel to 2 clients:** about 200 prospects → 3 emails each → 7–10% reply (14–20 replies) → about 10 say yes to a free post → 4–6 do the 3 free posts → **2 paid**.
**If** fewer than 5% reply after the first 80 prospects, change the subject and first line, not the offer.

**Watch:** bounce rate (over 3%: stop and clean the list), replies, yes-to-post, free-to-paid.

## 5. The system

```
DataForSEO business listings   →  businesses, rating, review count, praise themes
Website crawl                  →  public email, Instagram/Facebook links, "Ltd" signals
Glimsera Instagram Scraper     →  last post date (quiet or active)
Companies House search         →  UK limited company check (PECR)
        ↓
outreach/private/prospects.csv  (gitignored, you approve each row: approved=y)
        ↓
node outreach/send.js run       →  Hostinger SMTP, copies saved in Sent, log, daily cap
node outreach/send.js replies   →  reads the inbox, stops follow-ups, records opt-outs
```

Setup and commands are in [`outreach/README.md`](../outreach/README.md).

**Where it runs:** your mailbox can't be reached from Claude's cloud session (SMTP is blocked there). Run the sender on your own computer, or connect your computer to this session with Remote Control so Claude runs it there for you. The password stays in `outreach/private/.env` on your machine.

## 6. Never

- Promise bookings, growth or "viral".
- Invent a number, a review or a reason ("I was recommended to you").
- Email a UK sole trader, or anyone who said no.
- Attach images or put links in the first email.
- Send more than 30 a day from studio@.
