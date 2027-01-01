#!/usr/bin/env node
/* AB Agent — PC browser worker (Phase 3 MVP)
   Usage:
     node agent/agent.mjs doctor
     node agent/agent.mjs search --from KHI --to JED --date 2027-01-20 [--return 2027-01-27] [--adults 1] [--children 0] [--cabin economy] [--sites meezab,google,sastaticket] [--headed] [--json]
     node agent/agent.mjs daemon [--worker URL] [--interval 5] [--headed] [--name "Office PC"]
   Config: env WORKER_URL, AGENT_KEY; optional agent/config.json {workerUrl, agentKey, browserPath, headed}
   Agent key is only sent in X-Agent-Key header — never printed. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AGENT_VERSION, DEFAULT_WORKER, findBrowser, runSearch, formatTable, loadSites } from "./lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
function loadConfig() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(path.join(HERE, "config.json"), "utf8").replace(/^\uFEFF/, "")); } catch (e) {}
  return {
    workerUrl: String(process.env.WORKER_URL || c.workerUrl || DEFAULT_WORKER).replace(/\/+$/, ""),
    fallbackWorkerUrl: String(process.env.FALLBACK_WORKER_URL || c.fallbackWorkerUrl || "").replace(/\/+$/, ""),
    agentKey: String(process.env.AGENT_KEY || c.agentKey || ""),
    browserPath: String(process.env.BROWSER_PATH || c.browserPath || ""),
    headed: !!(c.headed || false),
    name: String(c.name || "AB Agent")
  };
}
function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") { out.json = true; continue; }
    if (a === "--headed") { out.headed = true; continue; }
    if (a === "--debug") { out.debug = true; continue; }
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
      out[k] = v;
    } else out._.push(a);
  }
  return out;
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function publicQuery(p) {
  return { from: p.from, to: p.to, date: p.date, returnDate: p.returnDate || "", adults: Number(p.adults) || 1, children: Number(p.children) || 0, infants: Number(p.infants) || 0, cabin: p.cabin || "economy" };
}

async function cmdDoctor(cfg) {
  console.log("AB Agent " + AGENT_VERSION);
  const b = cfg.browserPath || findBrowser();
  console.log("Browser: " + (b || "NOT FOUND (install Brave/Chrome/Edge or set BROWSER_PATH)"));
  console.log("Worker:  " + cfg.workerUrl);
  console.log("Agent key in env/config: " + (cfg.agentKey ? "yes (hidden)" : "no — set AGENT_KEY"));
  const sites = loadSites();
  console.log("Sites: " + Object.keys(sites).map(k => k + (sites[k].url ? " (url set)" : " (no url)")).join(", "));
  try {
    const r = await fetch(cfg.workerUrl + "/agent/status", { headers: { Origin: "https://abtravels.github.io" } });
    const j = await r.json();
    console.log("Worker agent status: " + (r.ok ? ("online=" + (j.online ? "yes" : "no") + ", AGENT_KEY configured=" + (j.agentKeyConfigured ? "yes" : "no")) : ("HTTP " + r.status)));
  } catch (e) { console.log("Worker status failed: " + (e.message || e)); }
  try {
    const r = await fetch("https://www.google.com/generate_204", { method: "GET" });
    console.log("Internet: " + (r.ok || r.status === 204 ? "ok" : "HTTP " + r.status));
  } catch (e) { console.log("Internet: failed (" + (e.message || e) + ")"); }
}

async function cmdSearch(args, cfg) {
  const p = {
    from: String(args.from || "").toUpperCase(), to: String(args.to || "").toUpperCase(),
    date: String(args.date || ""), returnDate: String(args.return || ""),
    adults: Number(args.adults) || 1, children: Number(args.children) || 0, infants: Number(args.infants) || 0,
    cabin: String(args.cabin || "economy").toLowerCase()
  };
  if (!/^[A-Z]{3}$/.test(p.from) || !/^[A-Z]{3}$/.test(p.to)) throw new Error("--from and --to need 3-letter IATA codes (e.g. KHI JED)");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date)) throw new Error("--date needs YYYY-MM-DD");
  const sites = args.sites ? String(args.sites).split(",").map(s => s.trim()).filter(Boolean) : ["meezab", "sastaticket"];
  const opts = {
    sites, workerUrl: cfg.workerUrl, browserPath: cfg.browserPath,
    headed: !!(args.headed || cfg.headed), timeoutMs: args.timeout ? Number(args.timeout) : undefined,
    debugText: !!args.debug, limit: args.limit ? Number(args.limit) : 15
  };
  const comp = await runSearch(p, opts);
  if (args.json) console.log(JSON.stringify(comp, null, 2));
  else console.log(formatTable(comp));
  process.exitCode = comp.offers.length ? 0 : 2;
}

async function post(cfg, base, pathname, body, extraHeaders = {}) {
  const r = await fetch(base + pathname, {
    method: "POST",
    headers: Object.assign({ "Content-Type": "application/json", "X-Agent-Key": cfg.agentKey, "X-Agent-Name": cfg.name }, extraHeaders),
    body: JSON.stringify(body || {}),
    signal: AbortSignal.timeout(30000)
  });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw new Error((j && j.error) || ("HTTP " + r.status));
  return j || {};
}

async function cmdDaemon(args, cfg) {
  if (!cfg.agentKey) { console.error("AGENT_KEY missing. Set env AGENT_KEY or agent/config.json agentKey (same value as Worker secret AGENT_KEY)."); process.exit(1); }
  const interval = Math.max(2, Number(args.interval) || 5) * 1000;
  const defSites = args.sites ? String(args.sites).split(",").map(s => s.trim()).filter(Boolean) : ["meezab", "sastaticket"];
  const browser = cfg.browserPath || findBrowser() || "none";
  /* Local app (127.0.0.1:8787) aur Cloudflare (production app) ? dono queues poll karein. */
  const bots = [cfg.workerUrl, cfg.fallbackWorkerUrl].filter((x, i, a) => x && a.indexOf(x) === i);
  let stop = false;
  process.on("SIGINT", () => { stop = true; console.log("\nStopping AB Agent?"); });
  process.on("SIGTERM", () => { stop = true; });
  console.log("AB Agent " + AGENT_VERSION + " daemon ? queues: " + bots.join(", ") + " ? browser " + browser + " ? default sites " + defSites.join(","));
  console.log("Press Ctrl+C to stop.");
  const lastHeartbeat = {};
  while (!stop) {
    for (const base of bots) {
      if (stop) break;
      try {
        if (Date.now() - (lastHeartbeat[base] || 0) > 25000) {
          await post(cfg, base, "/agent/heartbeat", { name: cfg.name, version: AGENT_VERSION, browser: path.basename(browser) });
          lastHeartbeat[base] = Date.now();
        }
        const r = await post(cfg, base, "/agent/next", {});
        const task = r.task;
        if (task && task.type === "flight_search") {
          const p = publicQuery(task.params || {});
          const taskSites = (task.params && Array.isArray(task.params.sites) && task.params.sites.length ? task.params.sites : defSites).map(s => String(s).toLowerCase());
          console.log("[" + new Date().toLocaleTimeString() + "] Task " + task.id + " (" + base + "): " + p.from + " -> " + p.to + " " + p.date + " ? " + taskSites.join(","));
          let result = null, error = "";
          try {
            result = await runSearch(p, { sites: taskSites, workerUrl: base, browserPath: cfg.browserPath, headed: !!(args.headed || cfg.headed), timeoutMs: args.timeout ? Number(args.timeout) : undefined });
          } catch (e) { error = String((e && e.message) || e).slice(0, 300); }
          await post(cfg, base, "/agent/result", { id: task.id, ok: !!result && result.offers.length > 0, result, error });
          console.log("[" + new Date().toLocaleTimeString() + "] Task " + task.id + (result && result.offers.length ? (" done ? best PKR " + Math.round(result.best.price) + " (" + result.best.siteLabel + ")") : (" failed: " + error)));
        }
      } catch (e) {
        console.error("[" + new Date().toLocaleTimeString() + "] " + base + ": " + String((e && e.message) || e).slice(0, 160));
      }
    }
    await sleep(interval);
  }
}

const args = parseArgs(process.argv.slice(2));
const cmd = args._[0] || "help";
const cfg = loadConfig();
try {
  if (cmd === "doctor") await cmdDoctor(cfg);
  else if (cmd === "search") await cmdSearch(args, cfg);
  else if (cmd === "daemon") await cmdDaemon(args, cfg);
  else {
    console.log("AB Agent " + AGENT_VERSION + " — PC browser worker for AB Travels\n");
    console.log("Commands:");
    console.log("  doctor                         check browser / Worker / internet");
    console.log("  search --from KHI --to JED --date 2027-01-20 [--sites meezab,sastaticket,google] [--headed] [--json]");
    console.log("  daemon [--worker URL] [--interval 5] [--headed]   poll Worker /agent/next and run tasks");
    console.log("Config: WORKER_URL, AGENT_KEY, BROWSER_PATH env or agent/config.json");
  }
} catch (e) {
  console.error("AB Agent error: " + ((e && e.message) || e));
  process.exitCode = 1;
}
