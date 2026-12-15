/**
 * Ads dashboard API (Meta Marketing API), mounted by server.js.
 *
 *   POST /api/ads/campaigns   { }                      -> { campaigns: [{ id, name, status }] }
 *   POST /api/ads/insights    { preset, level, ... }   -> { rows, currency, breakdown, fetched, cached }
 *
 * Every request needs the header  x-ads-key: <ADS_DASHBOARD_PASSWORD>.
 * The Meta token never leaves the server.
 *
 * Hostinger environment variables (never commit these, this repo is public):
 *   META_ADS_TOKEN           Meta token, ideally a System User token with only ads_read
 *   ADS_DASHBOARD_PASSWORD   password typed on the dashboard page
 *   META_ADS_ACCOUNT         optional, default act_830869314721904
 *   META_API_VERSION         optional, default v27.0
 *   ADS_CACHE_MINUTES        optional, default 15 (0 = off)
 *
 * Zero dependencies (Node 18+ fetch).
 */
const crypto = require("crypto");

const ACCOUNT = "act_" + String(process.env.META_ADS_ACCOUNT || "830869314721904").replace(/\D/g, "");
const VERSION = /^v\d+\.\d+$/.test(process.env.META_API_VERSION || "") ? process.env.META_API_VERSION : "v27.0";
const CACHE_MS = Math.max(0, Number(process.env.ADS_CACHE_MINUTES ?? 15) || 0) * 60000;

const BREAKDOWNS = {
  "": ["", []],
  age: ["age", ["age"]],
  gender: ["gender", ["gender"]],
  "age,gender": ["age,gender", ["age", "gender"]],
  publisher_platform: ["publisher_platform", ["publisher_platform"]],
  placement: ["publisher_platform,platform_position", ["publisher_platform", "platform_position"]],
  device_platform: ["device_platform", ["device_platform"]],
  country: ["country", ["country"]],
  region: ["region", ["region"]],
};
const PRESETS = ["today", "yesterday", "last_7d", "last_14d", "last_30d", "last_90d", "this_month", "last_month", "this_year", "maximum", "custom"];

const cache = new Map(); // key -> { at, val }
const fails = new Map(); // ip -> { n, at }

function send(res, code, data) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });
  res.end(JSON.stringify(data));
}
const ok = (res, data) => send(res, 200, { success: true, data });
const fail = (res, code, message) => send(res, code, { success: false, data: { message } });

function ipOf(req) {
  return String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
}

function authed(req) {
  const want = process.env.ADS_DASHBOARD_PASSWORD || "";
  const got = String(req.headers["x-ads-key"] || "");
  if (!want) return false;
  const a = crypto.createHash("sha256").update(want).digest();
  const b = crypto.createHash("sha256").update(got).digest();
  return crypto.timingSafeEqual(a, b);
}

function readBody(req) {
  return new Promise((resolve) => {
    let s = "";
    req.on("data", (c) => { s += c; if (s.length > 10000) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(s || "{}")); } catch { resolve({}); } });
    req.on("error", () => resolve({}));
  });
}

async function graph(path, params) {
  const token = process.env.META_ADS_TOKEN;
  if (!token) throw new Error("META_ADS_TOKEN is not set on the server.");
  let url = `https://graph.facebook.com/${VERSION}/${path}?` + new URLSearchParams({ ...params, access_token: token });
  const rows = [];
  for (let page = 0; url && page < 25; page++) {
    const r = await fetch(url, { signal: AbortSignal.timeout(40000) });
    const body = await r.json().catch(() => null);
    if (!body) throw new Error("Meta returned an unreadable response.");
    if (body.error) throw new Error(String(body.error.message || "Meta API error").replace(/access_token=[^&\s]+/g, "access_token=…"));
    if (!Array.isArray(body.data)) return body;
    rows.push(...body.data);
    url = body.paging && body.paging.next;
  }
  return rows;
}

async function cached(key, force, fn) {
  const hit = cache.get(key);
  if (CACHE_MS && !force && hit && Date.now() - hit.at < CACHE_MS) return { ...hit.val, cached: true };
  const val = await fn();
  if (CACHE_MS) {
    cache.set(key, { at: Date.now(), val });
    if (cache.size > 300) cache.delete(cache.keys().next().value);
  }
  return val;
}

const pick = (v, allowed, def) => (allowed.includes(v) ? v : def);

async function campaigns(body) {
  return cached("campaigns", !!body.force, async () => {
    const rows = await graph(`${ACCOUNT}/campaigns`, { fields: "id,name,effective_status", limit: 200 });
    return { campaigns: rows.map((c) => ({ id: String(c.id || ""), name: String(c.name || ""), status: String(c.effective_status || "") })) };
  });
}

async function insights(body) {
  const level = pick(body.level, ["account", "campaign", "adset", "ad"], "campaign");
  const bdkey = pick(body.breakdown, Object.keys(BREAKDOWNS), "");
  const inc = pick(String(body.increment ?? ""), ["", "1", "7", "monthly"], "");
  const preset = pick(body.preset, PRESETS, "last_30d");

  let fields = ["spend", "impressions", "reach", "frequency", "clicks", "inline_link_clicks", "actions", "account_currency"];
  if (level !== "account") fields.push("campaign_id", "campaign_name", "objective");
  if (level === "adset" || level === "ad") fields.push("adset_id", "adset_name");
  if (level === "ad") fields.push("ad_id", "ad_name");
  const params = { fields: fields.join(","), level, limit: "500" };

  if (preset === "custom") {
    const re = /^\d{4}-\d{2}-\d{2}$/;
    const since = String(body.since || ""), until = String(body.until || "");
    if (!re.test(since) || !re.test(until) || since > until) { const e = new Error("Choose a valid start and end date."); e.user = true; throw e; }
    params.time_range = JSON.stringify({ since, until });
  } else params.date_preset = preset;

  const [bdParam, bdFields] = BREAKDOWNS[bdkey];
  if (bdParam) params.breakdowns = bdParam;
  if (inc) params.time_increment = inc;
  const ids = String(body.campaigns || "").split(",").map((s) => s.trim()).filter((s) => /^\d+$/.test(s));
  if (ids.length) params.filtering = JSON.stringify([{ field: "campaign.id", operator: "IN", value: ids }]);

  return cached(JSON.stringify(params), !!body.force, async () => {
    const rows = await graph(`${ACCOUNT}/insights`, params);
    let cur = "";
    const data = rows.map((r) => {
      const a = {};
      (r.actions || []).forEach((x) => (a[x.action_type] = Number(x.value) || 0));
      cur = cur || r.account_currency || "";
      const name = level === "ad" ? r.ad_name : level === "adset" ? r.adset_name : r.campaign_name;
      const row = {
        date_start: r.date_start || "", date_stop: r.date_stop || "",
        name: name || "", campaign: r.campaign_name || "",
        spend: Number(r.spend) || 0, impressions: Number(r.impressions) || 0, reach: Number(r.reach) || 0,
        frequency: Number(r.frequency) || 0, clicks: Number(r.clicks) || 0, link_clicks: Number(r.inline_link_clicks) || 0,
        engagement: a.post_engagement || 0, video_views: a.video_view || 0, leads: a.lead || 0,
        purchases: a.purchase || a["offsite_conversion.fb_pixel_purchase"] || 0,
      };
      bdFields.forEach((f) => (row[f] = String(r[f] || "")));
      return row;
    });
    return { rows: data, currency: cur || "INR", breakdown: bdFields, fetched: Math.floor(Date.now() / 1000), cached: false };
  });
}

/** Returns true when it handled the request. */
function handle(req, res, url) {
  if (!url.startsWith("/api/ads/")) return false;
  if (req.method !== "POST") { fail(res, 405, "POST only."); return true; }

  const ip = ipOf(req), f = fails.get(ip);
  if (f && f.n >= 10 && Date.now() - f.at < 15 * 60000) { fail(res, 429, "Too many wrong passwords. Try again in 15 minutes."); return true; }
  if (!process.env.ADS_DASHBOARD_PASSWORD) { fail(res, 503, "ADS_DASHBOARD_PASSWORD is not set on the server."); return true; }
  if (!authed(req)) {
    fails.set(ip, { n: (f && Date.now() - f.at < 15 * 60000 ? f.n : 0) + 1, at: Date.now() });
    fail(res, 401, "Wrong password.");
    return true;
  }
  fails.delete(ip);

  const route = url.slice("/api/ads/".length);
  const fn = route === "campaigns" ? campaigns : route === "insights" ? insights : null;
  if (!fn) { fail(res, 404, "Unknown request."); return true; }

  readBody(req)
    .then(fn)
    .then((data) => ok(res, data))
    .catch((e) => fail(res, e.user ? 400 : 502, e.message || "Something went wrong."));
  return true;
}

module.exports = { handle };
