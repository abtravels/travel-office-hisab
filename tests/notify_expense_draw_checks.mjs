/* v3.53: hath se dale gaye kharche aur partner ki nikasi par Telegram / Discord notification.
   Run: node tests/notify_expense_draw_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
function grab(start, end) {
  const a = html.indexOf(start);
  const b = html.indexOf(end, a + start.length);
  assert.ok(a > 0 && b > a, "missing block: " + start);
  return html.slice(a, b);
}
/* "\n" se shuru: embedded worker code (ek lambi string) ke andar wale isi naam ke function na pakre jayen */
const src = "var _moneyFmt = null;"
  + grab("\nfunction money(n){", "\nfunction today(") + grab("\nfunction dmy(", "\n/* Native date picker")
  + grab("\nvar MONTH_NAMES = ", "\n", ) + grab("\nfunction monthLabel(", "\nfunction ", )
  + grab("\nfunction expenseNotifyText(", "/* ---------- filename se client / PNR guess");
const ctx = vm.createContext({ S: { settings: { partnerA: "Umair", partnerB: "Sarmad" } }, Number, String, Math, Intl, JSON });
vm.runInContext(src, ctx);

/* ---- kharcha ---- */
const e = ctx.expenseNotifyText("  Chai  ", 500, "2026-12-03");
assert.equal(e, "Chai · Rs 500 · 03/12/26 · Dec 2026", "expense: description, amount, date, month");
assert.equal(ctx.expenseNotifyText("Taxi", 1200, ""), "Taxi · " + ctx.money(1200), "expense: no date -> no date / month parts");

/* ---- nikasi ---- */
assert.equal(ctx.drawNotifyText("A", 20000, "2026-12-03", "ghar ka kharcha"), "Umair ne Rs 20,000 liye · 03/12/26 · ghar ka kharcha", "draw: partner A by name + note");
assert.equal(ctx.drawNotifyText("B", 5000, "2026-12-03", "  "), "Sarmad ne " + ctx.money(5000) + " liye · 03/12/26", "draw: partner B, empty note dropped");
ctx.S.settings.partnerA = "Ali"; ctx.S.settings.partnerB = "";
assert.ok(ctx.drawNotifyText("A", 1, "2026-12-03", "").startsWith("Ali ne "), "draw: follows the partner name saved in Settings");
assert.ok(ctx.drawNotifyText("B", 1, "2026-12-03", "").startsWith("Partner 2 ne "), "draw: fallback when the name is empty");

/* ---- nayi sale (v4.08) ---- */
ctx.ticketRemaining = (t) => (t.paid === true ? 0 : 45000);
assert.equal(ctx.saleNotifyText({ client: "Sarmad Ali", kind: "Ticket", detail: "PK-300",
  sale: 45000, cost: 40000, date: "2026-12-03", paid: true }),
  "Sarmad Ali · Ticket · PK-300 · Rs 45,000 · 03/12/26 · Paid", "sale: client, type, detail, amount, date, paid");
assert.equal(ctx.saleNotifyText({ client: "Ali", sale: 45000, date: "2026-12-03", paid: false }),
  "Ali · Rs 45,000 · 03/12/26 · Unpaid — baqi Rs 45,000", "sale: unpaid shows what is left");
assert.equal(ctx.saleNotifyText({ client: "Ali", cost: 40000, date: "2026-12-03", paid: true }),
  "Ali · cost Rs 40,000 · 03/12/26 · Paid", "sale: cost-only row is labelled");
assert.equal(ctx.saleNotifyText(null), "", "sale: no ticket, no text");
assert.ok(!/profit|Cost/i.test(ctx.saleNotifyText({ client: "Ali", sale: 45000, cost: 40000, paid: false })),
  "sale: profit is not broadcast to the team chat");

/* ---- wiring ---- */
const between = (a, b) => grab(a, b);
const expBlock = between('if(exa) exa.onclick = function(){', 'app.querySelectorAll(".del[data-type=\'ticket\']")');
assert.ok(/expenses\.push\(\{ id:uid\(\), desc:desc\.trim\(\), amount:amt, added:dd \}\);\s*save\(\); render\(\);\s*try\{ tgSend\("Naya kharcha", expenseNotifyText\(desc, amt, dd\)\); \}catch\(e\)\{\}/.test(expBlock),
  "manual expense sends a notification after saving");
const drawBlock = between('if(ad) ad.onclick = function(){', 'var ab = document.getElementById("addAbbu");');
assert.ok(drawBlock.includes('try{ tgSend("Raqam nikali gayi", drawNotifyText(drP, amt, dd, drNote)); }catch(e){}'), "partner withdrawal sends a notification");
assert.ok(drawBlock.indexOf("save(); render();") < drawBlock.indexOf("tgSend("), "notification goes after the save");
/* fixed monthly expenses: app khud dalta he -> koi notification nahi */
const fixBlock = between("function addFixesToMonth(mid){", "function refreshFixes(mid){");
assert.ok(fixBlock.includes("fixId:f.id") && !/tgSend/.test(fixBlock), "fixed monthly expenses never notify");
/* Father (Owner) ki nikasi: user ne sirf partners kaha -> koi notification nahi */
const abbuBlock = between('if(ab) ab.onclick = function(){', "monthFilter.ABBU = String(dd).slice(0,7);");
const abbuTail = html.slice(html.indexOf("monthFilter.ABBU = String(dd).slice(0,7);"), html.indexOf("monthFilter.ABBU = String(dd).slice(0,7);") + 120);
assert.ok(!/tgSend/.test(abbuBlock + abbuTail), "owner withdrawal does not notify");
/* notifications off ho to kuch nahi jata (tgSend ka apna guard) */
assert.ok(html.includes("if(!opts.force && !tgNotifyOn()) return Promise.resolve(false);"), "respects the notifications on/off setting");
assert.equal((html.match(/tgSend\("Naya kharcha"/g) || []).length, 1, "exactly one expense notification site");
assert.equal((html.match(/tgSend\("Nayi sale"/g) || []).length, 1, "exactly one sale notification site");
const saleBlock = between('if(at) at.onclick = function(){', '// Sales search');
assert.ok(saleBlock.includes('tgSend("Nayi sale", text)'), "a new sale does not notify the team");
assert.ok(saleBlock.indexOf("save(); render();") < saleBlock.indexOf('tgSend("Nayi sale"'),
  "the sale notification goes after the save");
/* v4.10: app ke andar koi "gaya ya nahi" toast nahi — aur text fail ho to bhi notification jaye */
assert.ok(!/team ko notification bhi chali gayi/.test(saleBlock), "the sale toast still chatters about the notification");
assert.ok(!/magar notification nahi gayi/.test(saleBlock), "the sale toast still reports a failure");
assert.ok(saleBlock.includes('try{ text = saleNotifyText(t); }'), "the sale text is not guarded");
assert.ok(saleBlock.includes('try{ tgSend("Nayi sale", text); }'), "the sale notification is not sent with the fallback text");
/* sale ka notification sirf form se dali gayi sale par — sheet import par nahi */
assert.ok(!/tgSend\("Nayi sale"/.test(between("function importFromSheet(", "function addFixesToMonth(")),
  "sheet-imported rows never notify");
assert.ok(html.includes("Notify on new sales, manual expenses and partner withdrawals"),
  "the notifications toggle does not mention sales");
/* v4.10: purane Safari par AbortSignal.timeout nahi hota — relay call us par na giray */
const postBlock = between("function tgPostOnce(", "function tgPost(");
assert.ok(/typeof AbortSignal\.timeout === "function"/.test(postBlock), "the relay call still requires AbortSignal.timeout");
assert.ok(!/signal:\s*AbortSignal\.timeout/.test(postBlock), "the relay call sets an unguarded timeout signal");
/* off hone par Settings khud laal line dikhata he (app ke andar toast nahi) */
assert.ok(html.includes("Notifications abhi OFF hain"), "Settings does not say the notifications are off");
assert.equal((html.match(/tgSend\("Raqam nikali gayi"/g) || []).length, 1, "exactly one withdrawal notification site");

console.log("Expense + sale + withdrawal notification checks passed (texts, partner names, fixed expenses and owner draws stay silent, no in-app chatter, guarded relay signal)");
