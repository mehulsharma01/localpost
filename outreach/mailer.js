/**
 * Minimal, zero-dependency mail client for Hostinger Mail (or any SMTP/IMAP host).
 *
 *   smtpSend(cfg, msg)      send one message over SMTPS (implicit TLS, port 465)
 *   imapAppend(cfg, raw)    save a copy in the Sent folder so it shows in webmail
 *   imapRecent(cfg, since)  read From/Subject/start of body of recent INBOX mail
 *   buildMessage(opts)      RFC 5322 message: text + HTML, threading, List-Unsubscribe
 *
 * cfg: { smtpHost, smtpPort, imapHost, imapPort, user, pass, insecure }
 * The password only ever comes from the environment. Never log it.
 */
const tls = require("tls");
const crypto = require("crypto");

// ---------- message building ----------

function qp(str) {
  // quoted-printable over UTF-8 bytes, soft-wrapped at 76 chars
  const bytes = Buffer.from(str.replace(/\r?\n/g, "\r\n"), "utf8");
  let out = "", line = "";
  const push = (tok) => {
    if (line.length + tok.length > 75) { out += line + "=\r\n"; line = ""; }
    line += tok;
  };
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 13 && bytes[i + 1] === 10) {
      // encode trailing space/tab before a line break
      if (/[ \t]$/.test(line)) line = line.slice(0, -1) + "=" + line.charCodeAt(line.length - 1).toString(16).toUpperCase().padStart(2, "0");
      out += line + "\r\n"; line = ""; i++; continue;
    }
    if ((b >= 33 && b <= 126 && b !== 61) || b === 32 || b === 9) push(String.fromCharCode(b));
    else push("=" + b.toString(16).toUpperCase().padStart(2, "0"));
  }
  return out + line;
}

function encodeHeader(v) {
  return /^[\x20-\x7e]*$/.test(v) ? v : `=?UTF-8?B?${Buffer.from(v, "utf8").toString("base64")}?=`;
}

function address(name, email) {
  return name ? `${encodeHeader(name.includes(",") ? `"${name}"` : name)} <${email}>` : `<${email}>`;
}

function newMessageId(domain) {
  return `<${Date.now().toString(36)}.${crypto.randomBytes(6).toString("hex")}@${domain}>`;
}

/**
 * opts: { fromName, from, to, subject, text, html, messageId, inReplyTo, references, unsubscribe }
 */
function buildMessage(opts) {
  const domain = opts.from.split("@")[1];
  const messageId = opts.messageId || newMessageId(domain);
  const boundary = "lp_" + crypto.randomBytes(8).toString("hex");
  const h = [
    `From: ${address(opts.fromName, opts.from)}`,
    `To: ${opts.to}`,
    `Subject: ${encodeHeader(opts.subject)}`,
    `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: ${messageId}`,
    "MIME-Version: 1.0",
  ];
  if (opts.inReplyTo) h.push(`In-Reply-To: ${opts.inReplyTo}`);
  if (opts.references) h.push(`References: ${opts.references}`);
  if (opts.unsubscribe) h.push(`List-Unsubscribe: <mailto:${opts.from}?subject=unsubscribe>`);
  let body;
  if (opts.html) {
    h.push(`Content-Type: multipart/alternative; boundary="${boundary}"`);
    body = [
      `--${boundary}`, "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: quoted-printable", "", qp(opts.text),
      `--${boundary}`, "Content-Type: text/html; charset=utf-8", "Content-Transfer-Encoding: quoted-printable", "", qp(opts.html),
      `--${boundary}--`, "",
    ].join("\r\n");
  } else {
    h.push("Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: quoted-printable");
    body = qp(opts.text) + "\r\n";
  }
  return { raw: h.join("\r\n") + "\r\n\r\n" + body, messageId };
}

// ---------- a tiny line-protocol connection ----------

function connect(host, port, insecure) {
  return new Promise((resolve, reject) => {
    const sock = tls.connect({ host, port, servername: host, rejectUnauthorized: !insecure }, () => resolve(wrap(sock)));
    sock.once("error", reject);
    sock.setTimeout(60000, () => sock.destroy(new Error(`timeout talking to ${host}`)));
  });
}

function wrap(sock) {
  let buf = "", waiter = null;
  sock.setEncoding("utf8");
  sock.on("data", (d) => { buf += d; if (waiter) waiter(); });
  sock.on("error", (e) => { if (waiter) waiter(e); });
  return {
    write: (s) => sock.write(s),
    // wait until test(buf) returns a match; consume up to the end of it
    until(test) {
      return new Promise((resolve, reject) => {
        const check = (err) => {
          if (err) { waiter = null; return reject(err); }
          const m = test(buf);
          if (m == null) return;
          waiter = null;
          const got = buf.slice(0, m); buf = buf.slice(m); resolve(got);
        };
        waiter = check; check();
      });
    },
    end: () => sock.end(),
  };
}

// ---------- SMTP ----------

function smtpReply(buf) {
  // a reply is complete at a line "NNN text\r\n" (space, not dash, after the code)
  const re = /^(\d{3}) .*\r?\n/m;
  const m = re.exec(buf);
  return m ? m.index + m[0].length : null;
}

async function smtpCmd(c, line, expect) {
  if (line != null) c.write(line + "\r\n");
  const r = await c.until(smtpReply);
  const code = +(/^(\d{3}) /m.exec(r) || [])[1];
  if (!expect.includes(code)) {
    const shown = line && /^(AUTH|[A-Za-z0-9+/=]{12,}$)/.test(line) ? "[auth]" : line;
    throw new Error(`SMTP ${shown || "greeting"} -> ${r.trim()}`);
  }
  return r;
}

async function smtpSend(cfg, { from, to, raw }) {
  const c = await connect(cfg.smtpHost, cfg.smtpPort || 465, cfg.insecure);
  try {
    await smtpCmd(c, null, [220]);
    await smtpCmd(c, `EHLO ${from.split("@")[1]}`, [250]);
    await smtpCmd(c, "AUTH LOGIN", [334]);
    await smtpCmd(c, Buffer.from(cfg.user).toString("base64"), [334]);
    await smtpCmd(c, Buffer.from(cfg.pass).toString("base64"), [235]);
    await smtpCmd(c, `MAIL FROM:<${from}>`, [250]);
    await smtpCmd(c, `RCPT TO:<${to}>`, [250, 251]);
    await smtpCmd(c, "DATA", [354]);
    const data = raw.replace(/\r?\n/g, "\r\n").replace(/^\./gm, "..");
    const r = await smtpCmd(c, data + "\r\n.", [250]);
    c.write("QUIT\r\n");
    return r.trim();
  } finally { c.end(); }
}

// ---------- IMAP ----------

const q = (s) => `"${String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

async function imapSession(cfg, fn) {
  const c = await connect(cfg.imapHost, cfg.imapPort || 993, cfg.insecure);
  let n = 0;
  const cmd = async (line, literal) => {
    const tag = "a" + ++n;
    const tagged = (b) => { const m = new RegExp(`(^|\\r\\n)${tag} (OK|NO|BAD)[^\\r\\n]*\\r\\n`).exec(b); return m ? m.index + m[0].length : null; };
    if (literal != null) {
      c.write(`${tag} ${line} {${Buffer.byteLength(literal)}}\r\n`);
      const cont = await c.until((b) => { const m = /^\+[^\r\n]*\r\n/m.exec(b) || new RegExp(`${tag} (NO|BAD)[^\\r\\n]*\\r\\n`).exec(b); return m ? m.index + m[0].length : null; });
      if (!/^\+/m.test(cont)) throw new Error(`IMAP ${line.split(" ")[0]} -> ${cont.trim()}`);
      c.write(literal + "\r\n");
    } else c.write(`${tag} ${line}\r\n`);
    const r = await c.until(tagged);
    if (!new RegExp(`${tag} OK`).test(r)) throw new Error(`IMAP ${line.startsWith("LOGIN") ? "LOGIN" : line.split(" ")[0]} -> ${r.trim().split("\r\n").pop()}`);
    return r;
  };
  try {
    await c.until((b) => { const m = /^\* (OK|PREAUTH)[^\r\n]*\r\n/m.exec(b); return m ? m.index + m[0].length : null; });
    await cmd(`LOGIN ${q(cfg.user)} ${q(cfg.pass)}`);
    const out = await fn(cmd);
    try { await cmd("LOGOUT"); } catch {}
    return out;
  } finally { c.end(); }
}

async function findSent(cmd) {
  const r = await cmd('LIST "" "*"');
  const lines = r.split("\r\n").filter((l) => l.startsWith("* LIST"));
  const pick = lines.find((l) => /\\Sent/i.test(l)) || lines.find((l) => /"?(INBOX\.)?Sent( Items| Messages)?"?$/i.test(l));
  if (!pick) return "Sent";
  const m = /"([^"]+)"\s*$/.exec(pick) || /\s(\S+)$/.exec(pick);
  return m[1];
}

function imapAppend(cfg, raw) {
  return imapSession(cfg, async (cmd) => {
    const box = await findSent(cmd);
    await cmd(`APPEND ${q(box)} (\\Seen)`, raw.replace(/\r?\n/g, "\r\n"));
    return box;
  });
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Recent INBOX messages: [{ from, subject, inReplyTo, snippet }] */
function imapRecent(cfg, since) {
  const d = new Date(since);
  const day = `${d.getUTCDate()}-${MONTHS[d.getUTCMonth()]}-${d.getUTCFullYear()}`;
  return imapSession(cfg, async (cmd) => {
    await cmd("EXAMINE INBOX");
    const s = await cmd(`SEARCH SINCE ${day}`);
    const ids = ((/\* SEARCH([\d ]*)/.exec(s) || [])[1] || "").trim().split(/\s+/).filter(Boolean);
    if (!ids.length) return [];
    const r = await cmd(`FETCH ${ids.join(",")} (BODY.PEEK[HEADER.FIELDS (FROM SUBJECT IN-REPLY-TO)] BODY.PEEK[TEXT]<0.600>)`);
    return r.split(/\r\n\* \d+ FETCH /).slice(0).map((chunk) => {
      const from = (/^From:\s*(.*(?:\r\n[ \t].*)*)/im.exec(chunk) || [])[1] || "";
      const email = ((/<([^>]+)>/.exec(from) || [])[1] || (/[\w.+-]+@[\w.-]+/.exec(from) || [])[0] || "").toLowerCase();
      return {
        from: email,
        subject: ((/^Subject:\s*(.*)/im.exec(chunk) || [])[1] || "").trim(),
        inReplyTo: ((/^In-Reply-To:\s*(.*)/im.exec(chunk) || [])[1] || "").trim(),
        snippet: chunk.replace(/^[\s\S]*?BODY\[TEXT\]<0> \{\d+\}\r\n/, "").slice(0, 600),
      };
    }).filter((m) => m.from);
  });
}

module.exports = { buildMessage, smtpSend, imapAppend, imapRecent, qp };
