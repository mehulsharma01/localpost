/**
 * The cold email sequence for LocalPost: 3 short, plain emails.
 *
 * Rules (see docs/OUTREACH.md):
 *  - About THEIR business, using only real numbers from Google.
 *  - No links, images or attachments in the body. The only link is in the signature.
 *  - One easy ask: reply "yes". The post is made after they say yes, so we never claim it already exists.
 *  - Never promise bookings, growth or "viral".
 *  - Every email says how to opt out.
 *
 * Prospect fields used: business, first_name, city, country (US/GB), rating, reviews,
 * topic, topic_count, ig_status (quiet/none/active), ig_last_post (YYYY-MM-DD).
 */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function lastPostWhen(iso) {
  if (!iso) return null;
  const d = new Date(iso + "T00:00:00Z");
  if (isNaN(d)) return null;
  const now = new Date();
  const sameYear = d.getUTCFullYear() === now.getUTCFullYear();
  return sameYear ? MONTHS[d.getUTCMonth()] : `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

const poss = (name) => (/s$/i.test(name) ? `${name}'` : `${name}'s`);
// review themes too generic or ambiguous to quote back to an owner
const WEAK_TOPICS = /^(price|prices|cost|money|time|job|work|house|home|service|place|day|people|staff)$/i;

function vars(p) {
  const uk = p.country === "GB";
  const n = Number(p.topic_count) || 0;
  const topic = p.topic && n >= 3 && !WEAK_TOPICS.test(p.topic.trim()) ? p.topic : "";
  return {
    hi: p.first_name ? `Hi ${p.first_name},` : "Hi there,",
    business: p.business,
    businessPoss: poss(p.business),
    city: p.city,
    cleaners: uk ? "cleaners" : "house cleaners",
    rating: String(p.rating),
    reviews: String(p.reviews),
    praise: topic ? `, and ${n} of them mention "${topic}"` : "",
    when: lastPostWhen(p.ig_last_post),
    uk,
  };
}

// Step 1: day 0. Step 2: day 3, same thread. Step 3: day 7, same thread.
const STEPS = [
  {
    step: 1,
    waitDays: 0,
    subject: (v) => `${v.businessPoss} ${v.rating}★ reviews`,
    body(v, p) {
      // Only say what we actually checked: a dated last post, or no Instagram link on their site.
      const gap =
        p.ig_status === "quiet" && v.when
          ? `Your Instagram doesn't show that yet. The last post was in ${v.when}, and a lot of people check a cleaner's page before they let them into their home.`
          : p.ig_status === "empty"
            ? `Your Instagram doesn't show that yet. There are no posts on it so far, and a lot of people check a cleaner's page before they let them into their home.`
          : p.ig_status === "none"
            ? `I couldn't find an Instagram linked from your website, and a lot of people look for one before they let a cleaner into their home.`
            : `Reviews like these are the best thing you could be posting, because a lot of people check a cleaner's Instagram before they let them into their home.`;
      return [
        v.hi,
        "",
        `I was looking at ${v.cleaners} in ${v.city}, and ${v.business} stands out: ${v.rating}★ from ${v.reviews} Google reviews${v.praise}.`,
        "",
        gap,
        "",
        `Can I turn one of your reviews into a ready-to-post image for you? It's free, no catch. Just reply "yes".`,
      ].join("\n");
    },
  },
  {
    step: 2,
    waitDays: 3,
    subject: null, // "Re: " + step 1 subject, in the same thread
    body: (v) => [
      v.hi.replace(",", ", just bumping this up in case it got buried."),
      "",
      `The post would use one of your real 5★ reviews, quoted word for word, with ${v.businessPoss} name and number on it. Ready for Instagram, Facebook or your Google profile.`,
      "",
      `Want it? Reply "yes" and I'll make it for you.`,
    ].join("\n"),
  },
  {
    step: 3,
    waitDays: 4, // after step 2, so day 7 in total
    subject: null,
    body: (v) => [
      v.hi.replace(",", ", last note from me."),
      "",
      `If posting isn't a priority right now, no problem at all. If it ever is, reply "send" and I'll make the post for you, free.`,
      "",
      `All the best with ${v.business},`,
    ].join("\n"),
  },
];

function signatureText(cfg) {
  return [
    cfg.fromName,
    "LocalPost: posts for cleaning businesses, made from your real reviews",
    "localpost.adsnora.com",
    cfg.address,
  ].filter(Boolean).join("\n");
}

const OPT_OUT = `Not for you? Reply "no" and I won't email again.`;

function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

/** -> { subject, text, html } */
function render(stepIndex, p, cfg, firstSubject) {
  const s = STEPS[stepIndex];
  const v = vars(p);
  const subject = s.subject ? s.subject(v) : `Re: ${firstSubject || STEPS[0].subject(v)}`;
  const first = cfg.fromName.split(" ")[0];
  const body = s.body(v, p);
  const text = `${body}\n\n${first}\n\n--\n${signatureText(cfg)}\n\n${OPT_OUT}`;
  const para = (t) => `<p style="margin:0 0 14px">${esc(t).replace(/\n/g, "<br>")}</p>`;
  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1a1a1a">` +
    body.split("\n\n").map(para).join("") +
    para(first) +
    `<p style="margin:18px 0 0;font-size:12px;line-height:1.45;color:#666">` +
    signatureText(cfg).split("\n").map(esc).join("<br>") +
    `<br><br>${esc(OPT_OUT)}</p></div>`;
  return { subject, text, html };
}

module.exports = { STEPS, render, vars };
