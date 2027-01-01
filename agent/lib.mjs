/* AB Agent — shared libraries: site adapters, normalization, comparison.
   Node/Playwright. Meezab uses the Worker API directly (no browser); other
   sites use the PC's installed Chromium browser (Brave/Chrome/Edge) via Playwright. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const AGENT_VERSION = "1.0.0";
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_WORKER = "https://ab-travels-ignav.umair5075.workers.dev";

export function loadSites() {
  try { return JSON.parse(fs.readFileSync(path.join(HERE, "sites.json"), "utf8").replace(/^\uFEFF/, "")); }
  catch (e) { return {}; }
}

export function findBrowser() {
  const env = process.env.BROWSER_PATH;
  const candidates = [
    env,
    "C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",
    "C:\\Program Files (x86)\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"
  ].filter(Boolean);
  for (const p of candidates) { try { if (fs.existsSync(p)) return p; } catch (e) {} }
  return "";
}

export function parsePrice(text) {
  const m = String(text || "").match(/(?:PKR|Rs\.?|₨)\s*([\d,]+)/i);
  if (!m) return null;
  const n = Number(String(m[1]).replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}
export function hhmm(iso) {
  const m = String(iso || "").match(/T(\d{2}:\d{2})/);
  return m ? m[1] : "";
}

export function buildGoogleFlightsUrl(p) {
  const adults = Math.max(1, Number(p.adults) || 1);
  const children = Math.max(0, Number(p.children) || 0);
  const pax = `${adults} adult${adults === 1 ? "" : "s"}` + (children ? ` and ${children} child${children === 1 ? "" : "ren"}` : "");
  const q = `Flights from ${p.from} to ${p.to} on ${p.date}` + (p.returnDate ? ` through ${p.returnDate}` : "") + ` for ${pax}`;
  return "https://www.google.com/travel/flights?q=" + encodeURIComponent(q) + "&curr=PKR&hl=en&gl=pk";
}

/* Sastaticket flight cards: "PIA PK-941 (L) 02:35 AM 6h 40m 07:15 AM Islamabad (ISB) - Nonstop - Jeddah (JED) ... PKR 101,621" */
export function parseSastaticketCards(texts, p, limit = 8) {
  const out = [], seen = new Set();
  for (const raw of texts || []) {
    const text = String(raw || "").replace(/\s+/g, " ").trim();
    if (!text || text.length > 700) continue;
    if (!/\b([01]?\d|2[0-3]):[0-5]\d\s*(AM|PM)\b/i.test(text)) continue;
    const prices = [...text.matchAll(/(?:PKR|Rs\.?)\s*([\d,]+)/gi)].map(m => Number(m[1].replace(/,/g, ""))).filter(n => n > 0);
    if (!prices.length) continue;
    const price = prices[prices.length - 1];
    const times = [...text.matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\s*(AM|PM)\b/gi)].map(m => {
      let h = Number(m[1]) % 12; if (/pm/i.test(m[3])) h += 12;
      return String(h).padStart(2, "0") + ":" + m[2];
    });
    if (times.length < 2) continue;
    const fnoM = text.match(/\b([A-Z0-9]{2})-(\d{2,4})\b/);
    const flight = fnoM ? (fnoM[1] + " " + fnoM[2]) : "";
    const airline = fnoM ? text.slice(0, fnoM.index).trim().slice(-40) : "";
    const stops = /nonstop|non-stop|direct/i.test(text) ? 0 : (Number((text.match(/(\d+)\s+stop/i) || [])[1]) || 0);
    const key = [price, times[0], times[1], flight].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ site: "sastaticket", airline: airline.replace(/^Save.*$/i, "").trim(), flight, from: p.from, to: p.to, date: p.date, returnDate: p.returnDate || "", departure: times[0], arrival: times[1], stops, price, currency: "PKR", link: "https://www.sastaticket.pk/air/search", raw: text });
    if (out.length >= limit) break;
  }
  return out.sort((a, b) => a.price - b.price);
}

/* Extract normalized offers from loose browser page texts (best effort). */
export function extractOffersFromTexts(texts, site, p, limit = 8) {
  const out = [], seen = new Set();
  for (const raw of texts || []) {
    const text = String(raw || "").replace(/\s+/g, " ").trim();
    if (!text || text.length > 500) continue;
    const price = parsePrice(text);
    if (!price) continue;
    const times = [...text.matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g)].map(m => m[0].padStart(5, "0"));
    const key = [price, times[0] || "", times[1] || "", text.slice(0, 60)].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    const flight = (text.match(/\b([A-Z0-9]{2})\s?(\d{2,4})\b/) || [])[0] || "";
    out.push({
      site, airline: "", flight,
      from: p.from, to: p.to, date: p.date, returnDate: p.returnDate || "",
      departure: times[0] || "", arrival: times[1] || "", stops: null,
      price, currency: "PKR", link: site === "google" ? "https://www.google.com/travel/flights" : "", raw: text
    });
    if (out.length >= limit) break;
  }
  return out.sort((a, b) => a.price - b.price);
}

/* ---------- Meezab (Worker API, no browser) ---------- */
export async function meezabSearch(p, opts = {}) {
  const workerUrl = String(opts.workerUrl || DEFAULT_WORKER).replace(/\/+$/, "");
  const fetchImpl = opts.fetchImpl || fetch;
  const body = {
    origin: p.from, destination: p.to, departure_date: p.date,
    adults: Math.max(1, Number(p.adults) || 1), children: Math.max(0, Number(p.children) || 0),
    infants_on_lap: Math.max(0, Number(p.infants) || 0), infants_in_seat: 0,
    cabin_class: p.cabin || "economy", pages: 1, light: true
  };
  if (p.returnDate) { body.trip_type = "round"; body.return_date = p.returnDate; }
  else body.trip_type = "oneway";
  const r = await fetchImpl(workerUrl + "/meezab/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Origin": "https://abtravels.github.io" },
    body: JSON.stringify(body)
  });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (!r.ok || !j || !Array.isArray(j.fares)) throw new Error((j && j.error) || ("Meezab HTTP " + r.status));
  const fares = j.fares.slice().sort((a, b) => (Number(a.amount) || 0) - (Number(b.amount) || 0)).slice(0, 8).map(f => {
    const segs = Array.isArray(f.segments) ? f.segments : [];
    const leg0 = (Array.isArray(f.legs) && f.legs[0]) || null;
    const s0 = segs[0] || {};
    return {
      site: "meezab", airline: f.airline || "", airline_code: f.airline_code || "",
      flight: String(s0.flight || ((String(s0.carrier || s0.marketing_carrier_code || f.airline_code || "").trim() + " " + String(s0.flight_number || "").trim()).trim())).trim(),
      from: p.from, to: p.to, date: p.date, returnDate: p.returnDate || "",
      departure: hhmm((leg0 && leg0.departure) || f.departure), arrival: hhmm((leg0 && leg0.arrival) || f.arrival),
      stops: Number(f.stops) || 0, price: Number(f.amount) || 0, currency: f.currency || "PKR",
      baggage: f.baggage || "", link: "", raw: ""
    };
  }).filter(x => x.price > 0);
  return { site: "meezab", label: "Meezab", ok: true, fares, total: j.total || 0, complete: !!j.complete };
}

/* ---------- Generic browser search (Playwright + installed Brave/Chrome/Edge) ---------- */
export async function browserSearch(site, url, p, opts = {}) {
  if (!url) throw new Error(site + " results URL is not configured in agent/sites.json");
  const { chromium } = await import("playwright");
  const browserPath = opts.browserPath || findBrowser();
  if (!browserPath) throw new Error("No Chromium browser found (Brave/Chrome/Edge). Set BROWSER_PATH.");
  const profileDir = opts.profileDir || path.join(HERE, ".profile-" + site);
  const timeout = Number(opts.timeoutMs) || 45000;
  let ctx = null;
  try {
    ctx = await chromium.launchPersistentContext(profileDir, {
      executablePath: browserPath,
      headless: opts.headed ? false : (opts.headless !== false),
      locale: "en-US",
      viewport: { width: 1366, height: 900 },
      args: ["--disable-blink-features=AutomationControlled"]
    });
    const page = ctx.pages()[0] || await ctx.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout });
    const waitStarted = Date.now();
    const waitUntil = waitStarted + Math.max(3000, Number(opts.waitMs) || 7000);
    const minWait = Math.max(0, Number(opts.minWaitMs) || 0);
    await page.waitForTimeout(1800);
    /* Cloudflare Turnstile / consent: agar page "Looking for flights…" par atka ho
       aur challenge iframe ho to checkbox area par click karein (headed profile). */
    let clicks = 0;
    while (Date.now() < waitUntil) {
      const st = await page.evaluate(() => {
        const t = document.body ? document.body.innerText : "";
        return { loading: /Looking for flights|Fetching results|Verify you are human|Just a moment/i.test(t), prices: (t.match(/(?:PKR|Rs\.?)\s?[\d,]{3,}/g) || []).length };
      });
      /* OTA pages stream results: minWait se pehle mat todo, warna aadhi list parse ho jati he. */
      if (!st.loading && st.prices > 3 && (Date.now() - waitStarted) >= minWait) break;
      if (st.loading && clicks < 4) {
        try {
          const fr = page.locator('iframe[src*="challenges.cloudflare.com"]').first();
          if (await fr.count()) {
            const box = await fr.boundingBox();
            if (box && box.width > 10 && box.height > 10) {
              await page.mouse.click(box.x + Math.min(30, box.width / 2), box.y + box.height / 2);
              clicks++;
            }
          }
        } catch (e) {}
      }
      await page.waitForTimeout(1400);
    }
    const title = await page.title();
    const texts = await page.evaluate(() => {
      const out = [];
      const nodes = document.querySelectorAll('[role="listitem"], li, [class*="flight"], [class*="result"], article');
      const seen = new Set();
      for (const n of nodes) {
        const t = (n.textContent || "").replace(/\s+/g, " ").trim();
        if (!t || t.length > 500 || seen.has(t)) continue;
        if (!/(PKR|Rs\.?)\s*[\d,]+/i.test(t)) continue;
        seen.add(t); out.push(t);
        if (out.length >= 80) break;
      }
      /* Leaf cards with both a price and a clock time (Sastaticket/OTA flight rows) */
      const all = [...document.querySelectorAll('div,li,article')].filter(e => {
        const t = (e.innerText || "").replace(/\s+/g, " ").trim();
        return t.length > 30 && t.length < 900 && /(PKR|Rs\.?)\s*[\d,]+/i.test(t) && /\b([01]?\d|2[0-3]):[0-5]\d\s*(AM|PM)\b/i.test(t);
      });
      const leaf = all.filter(e => !all.some(c => c !== e && e.contains(c)));
      for (const e of leaf.slice(0, 30)) {
        const t = (e.innerText || "").replace(/\s+/g, " ").trim();
        if (!seen.has(t)) { seen.add(t); out.unshift(t); }
      }
      return { texts: out, body: (document.body && document.body.innerText || "").slice(0, 30000) };
    });
    let fares = site === "sastaticket"
      ? parseSastaticketCards(texts.texts, p, 8)
      : extractOffersFromTexts(texts.texts, site, p, 8);
    if (fares.length < 3) {
      /* Fallback / supplement: whole page text lines */
      const lines = String(texts.body || "").split(/\n+/).map(x => x.trim()).filter(Boolean);
      const extra = extractOffersFromTexts(lines, site, p, 8);
      const seen = new Set(fares.map(f => f.price + "|" + f.raw));
      for (const f of extra) if (!seen.has(f.price + "|" + f.raw)) fares.push(f);
      fares = fares.sort((a, b) => a.price - b.price).slice(0, 8);
    }
    if (opts.debugText) {
      try { fs.writeFileSync(path.join(HERE, "debug-" + site + ".txt"), texts.texts.join("\n") || texts.body, "utf8"); } catch (e) {}
    }
    let note = "";
    if (!fares.length) {
      const body = String(texts.body || "").toLowerCase();
      if (/captcha|verify you are human|unusual traffic|challenge/.test(body) || /looking for flights|fetching results/.test(body)) note = "Cloudflare challenge or results still loading — run with --headed once, complete verification if shown, and keep the profile (agent/.profile-" + site + ").";
      else if (/consent|cookie/.test(body)) note = "Cookie/consent screen may need a manual accept (run --headed).";
      else note = "No readable fares found — site layout may need a calibrated profile (agent/sites.json). Run with --headed --debug to inspect.";
    }
    return { site, label: (loadSites()[site] && loadSites()[site].label) || site, ok: fares.length > 0, fares, title, note, url };
  } catch (e) {
    return { site, label: site, ok: false, fares: [], error: String((e && e.message) || e).slice(0, 300), url };
  } finally {
    try { if (ctx) await ctx.close(); } catch (e) {}
  }
}

export async function googleFlightsSearch(p, opts = {}) {
  return browserSearch("google", buildGoogleFlightsUrl(p), p, opts);
}
export function buildSastaticketUrl(p) {
  const cabinMap = { economy: ["Y", "Economy"], premium_economy: ["W", "Premium economy"], business: ["C", "Business"], first: ["F", "First"] };
  const cabin = cabinMap[String(p.cabin || "economy").toLowerCase()] || cabinMap.economy;
  const leg = (origin, destination, departureDate) => ({ departureDate, origin, destination, originName: origin, destinationName: destination });
  const legs = [leg(p.from, p.to, p.date)];
  if (p.returnDate) legs.push(leg(p.to, p.from, p.returnDate));
  const q = [
    "cabinClass=" + encodeURIComponent(JSON.stringify({ code: cabin[0], label: cabin[1] })),
    "legs[]=" + encodeURIComponent(JSON.stringify(legs[0])),
    ...(legs[1] ? ["legs[]=" + encodeURIComponent(JSON.stringify(legs[1]))] : []),
    "routeType=" + (p.returnDate ? "ROUNDTRIP" : "ONEWAY"),
    "travelerCount=" + encodeURIComponent(JSON.stringify({ numAdult: Math.max(1, Number(p.adults) || 1), numChild: Math.max(0, Number(p.children) || 0), numInfant: Math.max(0, Number(p.infants) || 0) })),
    "sortBy=cheapest&"
  ];
  return "https://www.sastaticket.pk/air/search?" + q.join("&");
}
export async function sastaticketSearch(p, opts = {}) {
  const sites = loadSites();
  const prof = sites.sastaticket || {};
  const url = prof.url && prof.url !== "built-in"
    ? String(prof.url)
      .replaceAll("{from}", encodeURIComponent(p.from)).replaceAll("{to}", encodeURIComponent(p.to))
      .replaceAll("{date}", encodeURIComponent(p.date)).replaceAll("{returnDate}", encodeURIComponent(p.returnDate || ""))
      .replaceAll("{adults}", String(p.adults || 1)).replaceAll("{children}", String(p.children || 0))
    : buildSastaticketUrl(p);
  opts = Object.assign({ waitMs: 20000, minWaitMs: 11000 }, opts);
  let res = await browserSearch("sastaticket", url, p, opts);
  /* Sastaticket Cloudflare Turnstile headless mein atak jata he — ek dafa headed try. */
  if ((!res.fares || !res.fares.length) && !opts.headed) {
    const res2 = await browserSearch("sastaticket", url, p, Object.assign({}, opts, { headed: true }));
    if (res2.fares && res2.fares.length) return res2;
    return res2;
  }
  return res;
}

export async function runSearch(p, opts = {}) {
  const sites = (Array.isArray(opts.sites) && opts.sites.length ? opts.sites : ["meezab", "sastaticket"]).map(x => String(x).toLowerCase());
  const jobs = sites.map(site => {
    if (site === "meezab" || site === "m") return meezabSearch(p, opts).catch(e => ({ site: "meezab", label: "Meezab", ok: false, fares: [], error: String(e.message || e) }));
    if (site === "google" || site === "googleflights" || site === "g") return googleFlightsSearch(p, opts);
    if (site === "sastaticket" || site === "sasta" || site === "s") return sastaticketSearch(p, opts);
    return Promise.resolve({ site, label: site, ok: false, fares: [], error: "Unknown site" });
  });
  const results = await Promise.all(jobs);
  return compareResults(results, p, opts);
}

export function compareResults(results, p, opts = {}) {
  const sites = (results || []).map(r => {
    const fares = (r.fares || []).slice().sort((a, b) => a.price - b.price);
    return { site: r.site, label: r.label || r.site, ok: !!r.ok && fares.length > 0, count: fares.length, minPrice: fares.length ? fares[0].price : null, error: r.error || "", note: r.note || "", fares };
  });
  const offers = [];
  for (const s of sites) for (const f of s.fares) offers.push(Object.assign({ siteLabel: s.label }, f));
  offers.sort((a, b) => a.price - b.price);
  const limit = Number(opts.limit) || 15;
  return {
    query: p ? { from: p.from, to: p.to, date: p.date, returnDate: p.returnDate || "", adults: p.adults || 1, children: p.children || 0, cabin: p.cabin || "economy" } : null,
    generatedAt: new Date().toISOString(),
    sites,
    offers: offers.slice(0, limit),
    best: offers[0] || null
  };
}

export function formatTable(comp) {
  const lines = [];
  const q = comp.query;
  if (q) lines.push(`Search ${q.from} -> ${q.to} on ${q.date}${q.returnDate ? " returning " + q.returnDate : ""} · ${q.adults} adult(s)` + (q.children ? ` + ${q.children} child` : ""));
  lines.push("");
  lines.push("Site            Status   Best (PKR)   Options");
  for (const s of comp.sites) {
    lines.push((s.label || s.site).padEnd(15) + " " + (s.ok ? "ok" : "failed").padEnd(8) + " " + (s.minPrice != null ? Number(Math.round(s.minPrice)).toLocaleString("en-US").padStart(10) : "-".padStart(10)) + "   " + s.count + (s.ok ? "" : "  " + (s.error || s.note || "").slice(0, 90)));
  }
  lines.push("");
  if (comp.offers.length) {
    lines.push("Cheapest offers:");
    comp.offers.slice(0, 10).forEach((o, i) => {
      const bits = [(i + 1) + ".", o.siteLabel || o.site, o.airline || "", o.flight || "", (o.departure || "?") + "-" + (o.arrival || "?"), o.stops == null ? "" : (o.stops === 0 ? "non-stop" : o.stops + " stop(s)"), "PKR " + Number(Math.round(o.price)).toLocaleString("en-US")];
      lines.push("  " + bits.filter(Boolean).join(" | "));
    });
  } else {
    lines.push("No fares found. Check errors above (try --headed to see the browser / solve captcha).");
  }
  return lines.join("\n");
}
