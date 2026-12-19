#!/usr/bin/env node
/**
 * LocalPost cold email sender: Hostinger Mail, studio@glimsera.com. Zero dependencies.
 *
 *   node outreach/send.js status                 what's been sent, replied, due today
 *   node outreach/send.js preview [--n 3]        print the next emails, sends nothing
 *   node outreach/send.js test you@example.com   send email 1 for the first prospect to yourself
 *   node outreach/send.js replies                read the inbox, mark replies, stop their follow-ups
 *   node outreach/send.js run [--max 20] [--dry] send what's due, slowly, within the daily cap
 *
 * Private files (gitignored, never commit them):
 *   outreach/private/.env            OUTREACH_PASS=... and the other settings below
 *   outreach/private/prospects.csv   one row per business; only rows with approved=y are emailed
 *   outreach/private/log.jsonl       every send and reply (written by this script)
 *   outreach/private/suppress.txt    emails never to contact again (one per line)
 *
 * Settings (environment or .env):
 *   OUTREACH_USER       studio@glimsera.com
 *   OUTREACH_PASS       the mailbox password (only here, never in chat or git)
 *   OUTREACH_FROM_NAME  the person the email is from, e.g. "Mayur Sevak"
 *   OUTREACH_ADDRESS    a real postal address (US law, CAN-SPAM). US emails are refused without it.
 *   OUTREACH_DAILY_MAX  default 20 (all steps together, rolling 24 hours)
 *   OUTREACH_SMTP_HOST  default smtp.hostinger.com (port 465)
 *   OUTREACH_IMAP_HOST  default imap.hostinger.com (port 993)
 */
const fs = require("fs");
const path = require("path");
const { buildMessage, smtpSend, imapAppend, imapRecent } = require("./mailer");
const { STEPS, render } = require("./templates");

const DIR = process.env.OUTREACH_DIR || path.join(__dirname, "private");
const F = {
  env: path.join(DIR, ".env"),
  prospects: path.join(DIR, "prospects.csv"),
  log: path.join(DIR, "log.jsonl"),
  suppress: path.join(DIR, "suppress.txt"),
};

// ---------- config ----------
function loadEnv() {
  if (!fs.existsSync(F.env)) return;
  for (const line of fs.readFileSync(F.env, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
loadEnv();
const cfg = {
  user: process.env.OUTREACH_USER || "studio@glimsera.com",
  pass: process.env.OUTREACH_PASS || "",
  fromName: process.env.OUTREACH_FROM_NAME || "Mayur Sevak",
  address: process.env.OUTREACH_ADDRESS || "",
  dailyMax: +(process.env.OUTREACH_DAILY_MAX || 20),
  smtpHost: process.env.OUTREACH_SMTP_HOST || "smtp.hostinger.com",
  smtpPort: +(process.env.OUTREACH_SMTP_PORT || 465),
  imapHost: process.env.OUTREACH_IMAP_HOST || "imap.hostinger.com",
  imapPort: +(process.env.OUTREACH_IMAP_PORT || 993),
  insecure: process.env.OUTREACH_INSECURE_TLS === "1", // tests against a local fake server only
};

// ---------- files ----------
function parseCSV(text) {
  const rows = []; let row = [], cell = "", inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cell += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = ""; if (row.some((c) => c !== "")) rows.push(row); row = [];
    } else cell += ch;
  }
  row.push(cell); if (row.some((c) => c !== "")) rows.push(row);
  const [head, ...rest] = rows;
  return rest.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] || "").trim()])));
}
const prospects = () => (fs.existsSync(F.prospects) ? parseCSV(fs.readFileSync(F.prospects, "utf8")) : []);
const readLog = () => (fs.existsSync(F.log) ? fs.readFileSync(F.log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
const addLog = (e) => { fs.mkdirSync(DIR, { recursive: true }); fs.appendFileSync(F.log, JSON.stringify({ ts: new Date().toISOString(), ...e }) + "\n"); };
const suppressed = () => new Set((fs.existsSync(F.suppress) ? fs.readFileSync(F.suppress, "utf8") : "").split(/\r?\n/).map((s) => s.trim().toLowerCase()).filter(Boolean));
const suppress = (email) => fs.appendFileSync(F.suppress, email.toLowerCase() + "\n");

// ---------- scheduling ----------
const DAY = 864e5;
function stateOf(p, log) {
  const mine = log.filter((e) => e.id === p.id);
  const sent = mine.filter((e) => e.type === "sent").sort((a, b) => a.step - b.step);
  return { sent, replied: mine.some((e) => e.type === "reply"), last: sent[sent.length - 1] };
}

/** Why this prospect can't be emailed now, or null. */
function blocked(p, st, sup) {
  if ((p.approved || "").toLowerCase() !== "y") return "not approved";
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(p.email)) return "no valid email";
  if (sup.has(p.email.toLowerCase())) return "suppressed";
  if (st.replied) return "replied";
  if (p.country === "GB" && (p.uk_ltd || "").toLowerCase() !== "y") return "UK: not a confirmed Ltd company (PECR)";
  if (p.country === "US" && !cfg.address) return "US: set OUTREACH_ADDRESS (CAN-SPAM)";
  if (st.sent.length >= STEPS.length) return "sequence finished";
  return null;
}

function nextDue(p, st) {
  const i = st.sent.length;
  if (i === 0) return 0;
  return Date.now() - Date.parse(st.last.ts) >= STEPS[i].waitDays * DAY ? i : -1;
}

function due(limit) {
  const log = readLog(), sup = suppressed(), out = [];
  for (const p of prospects()) {
    const st = stateOf(p, log);
    if (blocked(p, st, sup)) continue;
    const i = nextDue(p, st);
    if (i >= 0) out.push({ p, st, i });
  }
  // follow-ups first (they're time-sensitive), then new prospects in file order
  out.sort((a, b) => b.i - a.i);
  return out.slice(0, limit);
}

function compose(p, st, i, toOverride) {
  const first = st.sent[0];
  const r = render(i, p, cfg, first && first.subject);
  const msg = buildMessage({
    fromName: cfg.fromName, from: cfg.user, to: toOverride || p.email,
    subject: r.subject, text: r.text, html: r.html, unsubscribe: true,
    inReplyTo: st.last && st.last.messageId,
    references: st.sent.map((e) => e.messageId).join(" ") || undefined,
  });
  return { ...r, ...msg };
}

const sentLast24h = () => readLog().filter((e) => e.type === "sent" && Date.now() - Date.parse(e.ts) < DAY).length;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const arg = (name, def) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : def; };

function needPass() {
  if (!cfg.pass) { console.error(`Set OUTREACH_PASS in ${F.env} (never in git or chat).`); process.exit(1); }
}

// ---------- commands ----------
async function main() {
  const cmd = process.argv[2] || "status";

  if (cmd === "status") {
    const log = readLog(), sup = suppressed(), P = prospects();
    const why = {};
    for (const p of P) { const b = blocked(p, stateOf(p, log), sup) || "ready"; why[b] = (why[b] || 0) + 1; }
    console.log(`${P.length} prospects in ${F.prospects}`);
    console.log("by state:", why);
    console.log("sent by step:", [1, 2, 3].map((s) => `#${s}: ${log.filter((e) => e.type === "sent" && e.step === s).length}`).join("  "));
    console.log(`replies: ${log.filter((e) => e.type === "reply").length}   sent in last 24h: ${sentLast24h()}/${cfg.dailyMax}   due now: ${due(1e9).length}`);
    return;
  }

  if (cmd === "preview") {
    for (const { p, st, i } of due(+arg("--n", 3))) {
      const m = compose(p, st, i);
      console.log(`\n=== ${p.business} <${p.email}>  step ${i + 1}\nSubject: ${m.subject}\n\n${m.text}\n`);
    }
    return;
  }

  if (cmd === "test") {
    needPass();
    const to = process.argv[3];
    if (!to) throw new Error("usage: node outreach/send.js test you@example.com");
    const p = prospects()[0] || { business: "Sparkle Cleaning", city: "Leeds", country: "GB", rating: 4.9, reviews: 47, topic: "thorough cleaning", topic_count: 9, ig_status: "quiet", ig_last_post: "2026-04-12" };
    const m = compose(p, { sent: [] }, 0, to);
    console.log(await smtpSend(cfg, { from: cfg.user, to, raw: m.raw }));
    try { console.log("saved to", await imapAppend(cfg, m.raw)); } catch (e) { console.warn("sent, but not saved to Sent:", e.message); }
    return;
  }

  if (cmd === "replies") {
    needPass();
    const log = readLog();
    const first = log.find((e) => e.type === "sent");
    if (!first) return console.log("Nothing sent yet.");
    const byEmail = new Map(prospects().map((p) => [p.email.toLowerCase(), p]));
    const seen = new Set(log.filter((e) => e.type === "reply").map((e) => e.id));
    const msgs = await imapRecent(cfg, Date.parse(first.ts) - DAY);
    let n = 0;
    for (const m of msgs) {
      const p = byEmail.get(m.from);
      if (!p || seen.has(p.id)) continue;
      const optOut = /\b(unsubscribe|stop|remove me|not interested|no thanks|no thank you)\b/i.test(m.subject + " " + m.snippet) || /^\s*no\b/i.test(m.snippet);
      addLog({ type: "reply", id: p.id, email: p.email, subject: m.subject, optOut });
      if (optOut) suppress(p.email);
      seen.add(p.id); n++;
      console.log(`${optOut ? "OPT-OUT" : "REPLY  "}  ${p.business} <${p.email}>  "${m.subject}"`);
    }
    console.log(`${n} new repl${n === 1 ? "y" : "ies"}. Their follow-ups are stopped.`);
    return;
  }

  if (cmd === "run") {
    const dry = process.argv.includes("--dry");
    if (!dry) needPass();
    const room = Math.max(0, Math.min(+arg("--max", cfg.dailyMax), cfg.dailyMax - sentLast24h()));
    const list = due(room);
    console.log(`${list.length} to send${dry ? " (dry run)" : ""}. Daily cap ${cfg.dailyMax}, already sent ${sentLast24h()} in 24h.`);
    for (let k = 0; k < list.length; k++) {
      const { p, st, i } = list[k];
      const m = compose(p, st, i);
      if (dry) { console.log(`- would send step ${i + 1} to ${p.business} <${p.email}>: ${m.subject}`); continue; }
      try {
        await smtpSend(cfg, { from: cfg.user, to: p.email, raw: m.raw });
        addLog({ type: "sent", id: p.id, email: p.email, step: i + 1, subject: m.subject, messageId: m.messageId });
        console.log(`${new Date().toLocaleTimeString()}  sent step ${i + 1} -> ${p.business} <${p.email}>`);
        try { await imapAppend(cfg, m.raw); } catch (e) { console.warn("   (not saved to Sent folder:", e.message + ")"); }
      } catch (e) {
        addLog({ type: "error", id: p.id, email: p.email, step: i + 1, error: e.message });
        console.error(`FAILED ${p.business} <${p.email}>: ${e.message}`);
        if (/\b(421|451|452|550 5\.7|554)\b|rate|limit|blocked|spam/i.test(e.message)) { console.error("Stopping: the server is pushing back. Wait a day."); break; }
      }
      // look human: 2 to 5 minutes between emails
      if (k < list.length - 1) await sleep(120000 + Math.random() * 180000);
    }
    return;
  }

  console.log(fs.readFileSync(__filename, "utf8").split("*/")[0]);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
