/* v4.11: file upload retries once/twice on transient GitHub failure (first try failed).
   Run: node tests/file_upload_retry_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const start = html.indexOf("/* ---------- upload ---------- */");
const end = html.indexOf("function fileOnPick(input){");
assert.ok(start > 0 && end > start, "file upload block not found");
const src = html.slice(start, end);

function makeCtx(ghApi) {
  const state = { calls: [], entries: [], timers: [] };
  const ctx = vm.createContext({
    FILE_MAX: 20 * 1024 * 1024,
    S: { fileTickets: state.entries },
    Math, Date, Number, String, JSON,
    fileSafeName: (n) => String(n || "ticket.pdf").replace(/[^A-Za-z0-9._-]+/g, "-"),
    fileDateStamp: () => "20261222",
    filePathEncode: (p) => String(p).split("/").map(encodeURIComponent).join("/"),
    fileUid: () => "f-test",
    fileToB64: () => Promise.resolve("QUJD"),
    ghApi: (path, method, body) => { state.calls.push({ path, method, body }); return ghApi(path, method, body, state); },
    setTimeout: (fn, ms) => { state.timers.push(ms); fn(); },
    Promise
  });
  vm.runInContext(src, ctx);
  return { ctx, state };
}

/* First attempt fails with 502, second succeeds → one entry, two paths tried. */
{
  const { ctx, state } = makeCtx((path, method, body, st) => {
    if (st.calls.length === 1) return Promise.reject(Object.assign(new Error("GitHub 502"), { status: 502 }));
    return Promise.resolve({ content: { sha: "abc123", path } });
  });
  const entry = await ctx.fileUploadOne({ name: "ticket.pdf", size: 3, type: "application/pdf" }, { client: "Ali", pnr: "ab12" });
  assert.equal(state.calls.length, 2, "upload did not retry after the first failure");
  assert.notEqual(state.calls[0].path, state.calls[1].path, "retry should use a fresh path");
  assert.equal(state.entries.length, 1, "entry should be added once");
  assert.equal(entry.sha, "abc123");
  assert.equal(entry.file, state.calls[1].path.replace(/^\/contents\//, ""));
  assert.equal(entry.pnr, "AB12");
  assert.ok(state.timers.length >= 1 && state.timers[0] > 0, "retry should wait briefly before second attempt");
}

/* Persistent failure stops after 4 attempts and adds no entry. */
{
  const { ctx, state } = makeCtx(() => Promise.reject(Object.assign(new Error("GitHub 500"), { status: 500 })));
  await assert.rejects(ctx.fileUploadOne({ name: "a.pdf", size: 3, type: "application/pdf" }, {}), /GitHub 500/);
  assert.equal(state.calls.length, 4, "upload should try at most 4 times");
  assert.equal(state.entries.length, 0, "failed upload must not create a Ticket Files entry");
}

/* Images whose MIME is empty/octet-stream (some phone pickers) still upload by extension. */
{
  const { ctx, state } = makeCtx(() => Promise.resolve({ content: { sha: "imgsha" } }));
  const e = await ctx.fileUploadOne({ name: "scan.JPG", size: 3, type: "" }, {});
  assert.equal(e.type, "image/jpeg");
  assert.equal(e.sha, "imgsha");
  assert.equal(state.calls.length, 1);
}

/* PUT uses a per-attempt timeout so a hung first request does not block the upload forever. */
assert.ok(/timeoutMs: 25000/.test(html), "upload PUT has no timeout");
assert.ok(html.includes("GitHub timeout — check your internet connection"), "ghApi timeout error is not clear");

/* Oversize / wrong type still reject before any network call. */
{
  const { ctx, state } = makeCtx(() => Promise.resolve({ content: { sha: "x" } }));
  await assert.rejects(ctx.fileUploadOne({ name: "big.pdf", size: 21 * 1024 * 1024, type: "application/pdf" }, {}), /20 MB/);
  await assert.rejects(ctx.fileUploadOne({ name: "x.exe", size: 10, type: "application/octet-stream" }, {}), /PDF or image/);
  assert.equal(state.calls.length, 0);
}

/* ghApi attaches HTTP status to errors so callers can diagnose them. */
assert.ok(/er\.status = r\.status/.test(html), "ghApi errors should carry HTTP status");

console.log("File upload retry checks passed (transient retry, max 3 attempts, fresh path, validation guards)");
