const STORE_KEY = "ab_blood_sales_v1";
const DEFAULT_FIXES = [
  { id: "fix-rent", label: "Office rent", amount: 70000, active: true },
  { id: "fix-bijli", label: "Bijli ka bill", amount: 0, active: true },
  { id: "fix-tanker", label: "Tanker", amount: 2000, active: true },
  { id: "fix-water", label: "Drinking water", amount: 0, active: true },
];

const els = {
  badge: document.getElementById("verBadge"),
  month: document.getElementById("monthSelect"),
  totalSales: document.getElementById("totalSales"),
  totalCost: document.getElementById("totalCost"),
  totalProfit: document.getElementById("totalProfit"),
  totalExpenses: document.getElementById("totalExpenses"),
  totalNet: document.getElementById("totalNet"),
  netStat: document.getElementById("netStat"),
  drawUmair: document.getElementById("drawUmair"),
  drawSarmad: document.getElementById("drawSarmad"),
  drawTotal: document.getElementById("drawTotal"),
  coreStatus: document.getElementById("coreStatus"),
  coreDot: document.getElementById("coreDot"),
  form: document.getElementById("saleForm"),
  formTitle: document.getElementById("formTitle"),
  date: document.getElementById("saleDate"),
  client: document.getElementById("saleClient"),
  kind: document.getElementById("saleKind"),
  detail: document.getElementById("saleDetail"),
  saleCost: document.getElementById("saleCost"),
  saleSale: document.getElementById("saleSale"),
  saveBtn: document.getElementById("saveBtn"),
  cancel: document.getElementById("cancelEdit"),
  list: document.getElementById("saleList"),
  count: document.getElementById("listCount"),
  expenseForm: document.getElementById("expenseForm"),
  expDate: document.getElementById("expDate"),
  expDesc: document.getElementById("expDesc"),
  expAmount: document.getElementById("expAmount"),
  expSaveBtn: document.getElementById("expSaveBtn"),
  applyFixed: document.getElementById("applyFixed"),
  expenseList: document.getElementById("expenseList"),
  expenseCount: document.getElementById("expenseCount"),
  fixedList: document.getElementById("fixedList"),
  fixedForm: document.getElementById("fixedForm"),
  fixedLabel: document.getElementById("fixedLabel"),
  fixedAmount: document.getElementById("fixedAmount"),
  fixedAddBtn: document.getElementById("fixedAddBtn"),
  drawForm: document.getElementById("drawForm"),
  drawDate: document.getElementById("drawDate"),
  drawPartner: document.getElementById("drawPartner"),
  drawAmount: document.getElementById("drawAmount"),
  drawNote: document.getElementById("drawNote"),
  drawSaveBtn: document.getElementById("drawSaveBtn"),
  drawList: document.getElementById("drawList"),
  drawCount: document.getElementById("drawCount"),
  drawSummary: document.getElementById("drawSummary"),
  pendingTotal: document.getElementById("pendingTotal"),
  pendingSaleTotal: document.getElementById("pendingSaleTotal"),
  pendingReceivedTotal: document.getElementById("pendingReceivedTotal"),
  pendingCount: document.getElementById("pendingCount"),
  pendingList: document.getElementById("pendingList"),
  advanceField: document.getElementById("advanceField"),
  saleAdvance: document.getElementById("saleAdvance"),
  advanceHint: document.getElementById("advanceHint"),
  clientNames: document.getElementById("clientNames"),
  clientForm: document.getElementById("clientForm"),
  clName: document.getElementById("clName"),
  clPhone: document.getElementById("clPhone"),
  clNic: document.getElementById("clNic"),
  clPassport: document.getElementById("clPassport"),
  clSaveBtn: document.getElementById("clSaveBtn"),
  clCancel: document.getElementById("clCancel"),
  clientList: document.getElementById("clientList"),
  clientsCount: document.getElementById("clientsCount"),
  stmtCard: document.getElementById("stmtCard"),
  stmtClient: document.getElementById("stmtClient"),
  stmtBody: document.getElementById("stmtBody"),
  toast: document.getElementById("toast"),
};

let core = null;
let state = load();
let month = monthFrom(state);
let editingId = "";
let paySaleId = "";
let editingClientId = "";
let statementClient = "";
let pendingRows = [];
let toastTimer = null;

function defaultFixes() {
  return DEFAULT_FIXES.map((f) => ({ ...f }));
}

function blankState() {
  return { sales: [], expenses: [], fixes: defaultFixes(), draws: [], clients: [], payments: [] };
}

function normalizeFix(f) {
  if (!f || typeof f !== "object") return null;
  return {
    id: String(f.id || ""),
    label: String(f.label || ""),
    amount: Number(f.amount) || 0,
    active: f.active === undefined ? true : !!f.active,
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return blankState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return blankState();
    const sales = Array.isArray(parsed.sales) ? parsed.sales : [];
    const expenses = Array.isArray(parsed.expenses) ? parsed.expenses : [];
    const draws = Array.isArray(parsed.draws) ? parsed.draws : [];
    const fixes = Array.isArray(parsed.fixes)
      ? parsed.fixes.map(normalizeFix).filter((f) => f && f.id)
      : defaultFixes();
    const clients = Array.isArray(parsed.clients) ? parsed.clients : [];
    const payments = Array.isArray(parsed.payments) ? parsed.payments : [];
    return { sales, expenses, fixes, draws, clients, payments };
  } catch {
    return blankState();
  }
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    toast("Data save nahi hua — browser storage full ho sakti he.");
  }
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function monthFrom(s) {
  const list = [].concat(s.sales || [], s.expenses || [], s.draws || []);
  const m = list.map((x) => String((x && x.date) || "").slice(0, 7)).filter((x) => /^\d{4}-\d{2}$/.test(x));
  if (!m.length) return today().slice(0, 7);
  return m.sort()[m.length - 1];
}

function dmy(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
  return m ? `${m[3]}/${m[2]}/${m[1].slice(2)}` : String(iso || "");
}

function money(v) {
  const n = Number(v) || 0;
  const abs = Math.abs(Math.round(n)).toLocaleString("en-PK");
  return (n < 0 ? "- Rs " : "Rs ") + abs;
}

function toast(msg) {
  if (!els.toast) return;
  els.toast.textContent = msg;
  els.toast.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 3200);
}

function makeAction(op, fields) {
  return {
    op,
    id: "",
    date: "",
    client: "",
    kind: "",
    detail: "",
    cost: 0,
    sale: 0,
    desc: "",
    amount: 0,
    partner: "",
    note: "",
    label: "",
    active: false,
    ref: "",
    phone: "",
    nic: "",
    passport: "",
    ...(fields || {}),
  };
}

function emptyResponse() {
  return {
    ok: false,
    error: "wasm core load nahi hua",
    state,
    view: [],
    expenses: [],
    draws: [],
    totals: {
      month,
      count: 0,
      sales: 0,
      cost: 0,
      profit: 0,
      expenses: 0,
      net: 0,
      umair: 0,
      sarmad: 0,
      withdrawn: 0,
    },
    months: [],
    pending: [],
  };
}

function callCore(action, targetMonth) {
  if (!core) return emptyResponse();
  const req = JSON.stringify({ state, action, month: targetMonth });
  const inBytes = new TextEncoder().encode(req);
  const outCap = 1024 * 1024;
  const inPtr = core.blood_alloc(inBytes.length, 8);
  const outPtr = core.blood_alloc(outCap, 8);
  if (!inPtr || !outPtr) return emptyResponse();
  try {
    new Uint8Array(core.memory.buffer, inPtr, inBytes.length).set(inBytes);
    const n = core.ab_sales(inPtr, inBytes.length, outPtr, outCap) >>> 0;
    if (n === 0xffffffff) return { ...emptyResponse(), error: "jawab ka size zyada tha" };
    const text = new TextDecoder().decode(new Uint8Array(core.memory.buffer, outPtr, n));
    return JSON.parse(text);
  } catch (e) {
    return { ...emptyResponse(), error: String((e && e.message) || e) };
  } finally {
    core.blood_free(inPtr, inBytes.length);
    core.blood_free(outPtr, outCap);
  }
}

function setCoreStatus(ok, text) {
  if (!els.coreStatus) return;
  els.coreStatus.textContent = text;
  els.coreStatus.classList.toggle("bad", !ok);
  if (els.coreDot) els.coreDot.classList.toggle("bad", !ok);
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function monthLabel(ym) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || ""));
  if (!m) return String(ym || "");
  const idx = Number(m[2]) - 1;
  return (MONTH_NAMES[idx] || m[2]) + " " + m[1];
}

function renderMonths(months) {
  if (!els.month) return;
  const opts = [{ value: "all", label: "All months" }];
  (months || []).forEach((m) => {
    if (m && /^\d{4}-\d{2}$/.test(m.month)) opts.push({ value: m.month, label: monthLabel(m.month) });
  });
  if (!opts.some((o) => o.value === month)) opts.push({ value: month, label: monthLabel(month) });
  els.month.innerHTML = opts.map((o) => `<option value="${o.value}">${o.label}</option>`).join("");
  els.month.value = month;
}

function paidForSale(saleId) {
  return (state.payments || []).reduce((sum, p) => sum + (p && p.ref === saleId ? Number(p.amount) || 0 : 0), 0);
}

function renderList(view) {
  if (!els.list) return;
  const rows = Array.isArray(view)
    ? view.slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(a.id || "").localeCompare(String(b.id || "")))
    : [];
  els.count.textContent = rows.length ? `${rows.length} sale${rows.length === 1 ? "" : "s"}` : "";
  if (!rows.length) {
    els.list.innerHTML = `<div class="empty"><strong>Koi sale nahi.</strong><br>Upar form se pehli sale add karein.</div>`;
    return;
  }
  els.list.innerHTML = rows
    .map((s) => {
      const profit = (Number(s.sale) || 0) - (Number(s.cost) || 0);
      const saleAmount = Number(s.sale) || 0;
      const paid = paidForSale(s.id);
      const due = Math.max(0, saleAmount - paid);
      const status = saleAmount > 0 ? (due > 0 ? `<span class="pill due">Baqi</span>` : `<span class="pill paid">Paid</span>`) : "";
      const panel =
        paySaleId === s.id
          ? `<div class="pay-panel">
              <div class="form-grid">
                <label class="field"><span>Date</span><input type="date" data-pay-date value="${today()}"></label>
                <label class="field"><span>Amount (Rs)</span><input type="number" min="1" step="1" inputmode="numeric" data-pay-amount placeholder="0" value="${Math.round(due) || ""}"></label>
                <label class="field"><span>Note</span><input type="text" maxlength="100" data-pay-note placeholder="Payment / receipt note"></label>
              </div>
              <div class="form-foot">
                <button type="button" class="btn primary small" data-pay-save="${escapeAttr(s.id)}">Save payment</button>
                <button type="button" class="btn small" data-pay-cancel>Cancel</button>
                <span class="hint">Baqi ${escapeHtml(money(due))}</span>
              </div>
            </div>`
          : "";
      return `<article class="sale" data-id="${escapeAttr(s.id)}">
        <div class="sale-main">
          <div class="sale-top">
            <strong>${escapeHtml(s.client)}</strong>
            <span class="pill">${escapeHtml(s.kind || "Ticket")}</span>
            ${status}
            <span class="date">${escapeHtml(dmy(s.date))}</span>
          </div>
          <div class="sale-sub">${escapeHtml(s.detail || "—")}</div>
          <div class="sale-figures">
            <span>Sale <b>${escapeHtml(money(s.sale))}</b></span>
            <span>Cost <b>${escapeHtml(money(s.cost))}</b></span>
            <span class="profit">Profit <b>${escapeHtml(money(profit))}</b></span>
            <span>Received <b>${escapeHtml(money(paid))}</b></span>
            <span class="${due > 0 ? "due" : "profit"}">Baqi <b>${escapeHtml(money(due))}</b></span>
          </div>
          ${panel}
        </div>
        <div class="sale-actions">
          <button type="button" class="btn small" data-edit="${escapeAttr(s.id)}">Edit</button>
          ${due > 0 ? `<button type="button" class="btn small" data-pay="${escapeAttr(s.id)}">Payment</button>` : ""}
          <button type="button" class="btn small danger" data-delete="${escapeAttr(s.id)}">Delete</button>
        </div>
      </article>`;
    })
    .join("");
}

function renderExpenses(view) {
  if (!els.expenseList) return;
  const rows = Array.isArray(view)
    ? view.slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(b.id || "").localeCompare(String(a.id || "")))
    : [];
  els.expenseCount.textContent = rows.length ? `${rows.length} expense${rows.length === 1 ? "" : "s"}` : "";
  if (!rows.length) {
    els.expenseList.innerHTML = `<div class="empty">Is month koi kharcha nahi.<br>Upar form se kharcha add karein.</div>`;
    return;
  }
  els.expenseList.innerHTML = rows
    .map(
      (x) => `<article class="sale">
        <div class="sale-main">
          <div class="sale-top">
            <strong>${escapeHtml(x.desc)}</strong>
            ${x.fix ? '<span class="pill fixed">Fixed</span>' : ""}
            <span class="date">${escapeHtml(dmy(x.date))}</span>
          </div>
          <div class="sale-figures">
            <span class="neg">Amount <b>${escapeHtml(money(x.amount))}</b></span>
          </div>
        </div>
        <div class="sale-actions">
          <button type="button" class="btn small danger" data-del-expense="${escapeAttr(x.id)}">Delete</button>
        </div>
      </article>`
    )
    .join("");
}

function renderDraws(view) {
  if (!els.drawList) return;
  const rows = Array.isArray(view)
    ? view.slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(b.id || "").localeCompare(String(a.id || "")))
    : [];
  els.drawCount.textContent = rows.length ? `${rows.length} entr${rows.length === 1 ? "y" : "ies"}` : "";
  if (!rows.length) {
    els.drawList.innerHTML = `<div class="empty">Koi nikaasi record nahi.<br>Upar form se Umair ya Sarmad ki nikaasi add karein.</div>`;
    return;
  }
  els.drawList.innerHTML = rows
    .map(
      (x) => `<article class="sale">
        <div class="sale-main">
          <div class="sale-top">
            <strong>${escapeHtml(x.partner)}</strong>
            <span class="pill">Nikaasi</span>
            <span class="date">${escapeHtml(dmy(x.date))}</span>
          </div>
          <div class="sale-sub">${escapeHtml(x.note || "—")}</div>
          <div class="sale-figures">
            <span>Amount <b>${escapeHtml(money(x.amount))}</b></span>
          </div>
        </div>
        <div class="sale-actions">
          <button type="button" class="btn small danger" data-del-draw="${escapeAttr(x.id)}">Delete</button>
        </div>
      </article>`
    )
    .join("");
}

function renderFixes() {
  if (!els.fixedList) return;
  const fixes = Array.isArray(state.fixes) ? state.fixes : [];
  if (!fixes.length) {
    els.fixedList.innerHTML = `<div class="empty">Koi fixed expense nahi. Neeche se add karein.</div>`;
    return;
  }
  els.fixedList.innerHTML = fixes
    .map(
      (f) => `<div class="fixed-row" data-fixed-row="${escapeAttr(f.id)}">
        <input type="text" class="fix-label" data-fixed-label="${escapeAttr(f.id)}" value="${escapeAttr(f.label)}" maxlength="80" aria-label="Fixed expense name">
        <input type="number" class="fix-amount" data-fixed-amount="${escapeAttr(f.id)}" value="${escapeAttr(Number(f.amount) || 0)}" min="0" step="1" inputmode="numeric" aria-label="Monthly amount (Rs)">
        <label class="fix-toggle"><input type="checkbox" data-fixed-active="${escapeAttr(f.id)}"${f.active ? " checked" : ""}> <span>Add</span></label>
        <button type="button" class="btn small danger" data-del-fixed="${escapeAttr(f.id)}">Delete</button>
      </div>`
    )
    .join("");
}

function allClientNames() {
  const names = [];
  (state.clients || []).forEach((c) => {
    if (c && c.name && !names.includes(c.name)) names.push(c.name);
  });
  (state.sales || []).forEach((s) => {
    if (s && s.client && !names.includes(s.client)) names.push(s.client);
  });
  return names.sort((a, b) => a.localeCompare(b));
}

function renderClientOptions() {
  if (!els.clientNames) return;
  els.clientNames.innerHTML = allClientNames()
    .map((n) => `<option value="${escapeAttr(n)}"></option>`)
    .join("");
}

function renderPending(pending) {
  pendingRows = Array.isArray(pending) ? pending : [];
  const totalDue = pendingRows.reduce((a, r) => a + (Number(r.due) || 0), 0);
  const totalSale = pendingRows.reduce((a, r) => a + (Number(r.total) || 0), 0);
  const totalReceived = pendingRows.reduce((a, r) => a + (Number(r.received) || 0), 0);
  if (els.pendingTotal) els.pendingTotal.textContent = money(totalDue);
  if (els.pendingSaleTotal) els.pendingSaleTotal.textContent = money(totalSale);
  if (els.pendingReceivedTotal) els.pendingReceivedTotal.textContent = money(totalReceived);
  const rows = pendingRows
    .filter((r) => (Number(r.due) || 0) > 0)
    .sort((a, b) => (Number(b.due) || 0) - (Number(a.due) || 0) || String(a.client || "").localeCompare(String(b.client || "")));
  if (els.pendingCount) els.pendingCount.textContent = rows.length ? `${rows.length} client${rows.length === 1 ? "" : "s"}` : "";
  if (!els.pendingList) return;
  if (!rows.length) {
    els.pendingList.innerHTML = `<div class="empty">Koi pending payment nahi — sab clear he.</div>`;
    return;
  }
  els.pendingList.innerHTML = rows
    .map(
      (r) => `<article class="sale">
        <div class="sale-main">
          <div class="sale-top">
            <strong>${escapeHtml(r.client)}</strong>
            <span class="pill due">Baqi</span>
          </div>
          <div class="sale-sub">${Number(r.count) || 0} sale(s)</div>
          <div class="sale-figures">
            <span>Total <b>${escapeHtml(money(r.total))}</b></span>
            <span>Received <b>${escapeHtml(money(r.received))}</b></span>
            <span class="due">Baqi <b>${escapeHtml(money(r.due))}</b></span>
          </div>
        </div>
        <div class="sale-actions">
          <button type="button" class="btn small" data-statement="${escapeAttr(r.client)}">Statement</button>
        </div>
      </article>`
    )
    .join("");
}

function renderClients() {
  if (!els.clientList) return;
  const clients = (state.clients || []).slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  if (els.clientsCount) els.clientsCount.textContent = clients.length ? `${clients.length} client${clients.length === 1 ? "" : "s"}` : "";
  if (!clients.length) {
    els.clientList.innerHTML = `<div class="empty">Abhi koi client record nahi.<br>Upar form se add karein — nayi sale se client khud bhi jud jayega.</div>`;
    return;
  }
  const pmap = {};
  pendingRows.forEach((r) => {
    pmap[r.client] = r;
  });
  els.clientList.innerHTML = clients
    .map((c) => {
      const p = pmap[c.name];
      const count = p ? Number(p.count) || 0 : 0;
      const total = p ? Number(p.total) || 0 : 0;
      const due = p ? Number(p.due) || 0 : 0;
      const pill = count > 0 ? (due > 0 ? `<span class="pill due">Baqi</span>` : `<span class="pill paid">Clear</span>`) : "";
      return `<article class="sale">
        <div class="sale-main">
          <div class="sale-top">
            <strong>${escapeHtml(c.name)}</strong>
            ${pill}
          </div>
          <div class="sale-sub">Phone: ${escapeHtml(c.phone || "—")} · NIC: ${escapeHtml(c.nic || "—")} · Passport: ${escapeHtml(c.passport || "—")}</div>
          <div class="sale-figures">
            <span>Sales <b>${escapeHtml(money(total))}</b></span>
            <span>${count} sale(s)</span>
            <span class="${due > 0 ? "due" : "profit"}">Baqi <b>${escapeHtml(money(due))}</b></span>
          </div>
        </div>
        <div class="sale-actions">
          <button type="button" class="btn small" data-client-edit="${escapeAttr(c.id)}">Edit</button>
          <button type="button" class="btn small" data-statement="${escapeAttr(c.name)}">Statement</button>
          <button type="button" class="btn small danger" data-client-del="${escapeAttr(c.id)}">Delete</button>
        </div>
      </article>`;
    })
    .join("");
}

function renderStatement() {
  if (!els.stmtBody || !els.stmtClient) return;
  const names = allClientNames();
  if (statementClient && !names.includes(statementClient)) statementClient = "";
  els.stmtClient.innerHTML =
    `<option value="">Select client</option>` +
    names.map((n) => `<option value="${escapeAttr(n)}"${n === statementClient ? " selected" : ""}>${escapeHtml(n)}</option>`).join("");
  els.stmtClient.value = statementClient;
  if (!statementClient) {
    els.stmtBody.innerHTML = `<div class="empty">Client select karein — statement aur receipts yahan dikhenge.</div>`;
    return;
  }
  const cRecord = (state.clients || []).find((c) => c.name === statementClient);
  const sales = (state.sales || [])
    .filter((s) => s.client === statementClient)
    .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")) || String(a.id || "").localeCompare(String(b.id || "")));
  const saleById = {};
  sales.forEach((s) => {
    saleById[s.id] = s;
  });
  const payments = (state.payments || [])
    .filter((p) => p && saleById[p.ref])
    .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")) || String(a.id || "").localeCompare(String(b.id || "")));
  let totalSale = 0;
  let pending = 0;
  sales.forEach((s) => {
    const amount = Number(s.sale) || 0;
    totalSale += amount;
    pending += Math.max(0, amount - paidForSale(s.id));
  });
  let totalReceived = 0;
  payments.forEach((p) => {
    totalReceived += Number(p.amount) || 0;
  });
  const info = cRecord
    ? `<div class="stmt-client"><strong>${escapeHtml(cRecord.name)}</strong><br>Phone: ${escapeHtml(cRecord.phone || "—")} · NIC: ${escapeHtml(cRecord.nic || "—")} · Passport: ${escapeHtml(cRecord.passport || "—")}</div>`
    : `<div class="stmt-client"><strong>${escapeHtml(statementClient)}</strong><br>Client record nahi mila — ye naam sale se aaya he.</div>`;
  const entries = [];
  let seq = 0;
  sales.forEach((s) => {
    entries.push({
      date: s.date,
      order: 0,
      seq: seq++,
      desc: `Sale #${s.id} — ${s.kind || "Sale"}${s.detail ? " — " + s.detail : ""}`,
      debit: Number(s.sale) || 0,
      credit: 0,
    });
  });
  payments.forEach((p) => {
    const s = saleById[p.ref];
    entries.push({
      date: p.date,
      order: 1,
      seq: seq++,
      desc: `Receipt #${p.id} — ${p.note || "Payment"}${s ? ` (Sale #${s.id}${s.detail ? " · " + s.detail : ""})` : ""}`,
      debit: 0,
      credit: Number(p.amount) || 0,
    });
  });
  entries.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")) || a.order - b.order || a.seq - b.seq);
  let bal = 0;
  const ledgerRows = entries
    .map((e) => {
      bal += e.debit - e.credit;
      return `<tr>
        <td>${escapeHtml(dmy(e.date))}</td>
        <td>${escapeHtml(e.desc)}</td>
        <td class="num">${e.debit ? escapeHtml(money(e.debit)) : ""}</td>
        <td class="num">${e.credit ? escapeHtml(money(e.credit)) : ""}</td>
        <td class="num"><b>${escapeHtml(money(bal))}</b></td>
      </tr>`;
    })
    .join("");
  const receipts = payments
    .slice()
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(b.id || "").localeCompare(String(a.id || "")));
  const receiptHtml = receipts.length
    ? receipts
        .map((p) => {
          const s = saleById[p.ref];
          const remaining = s ? Math.max(0, (Number(s.sale) || 0) - paidForSale(s.id)) : 0;
          return `<article class="sale">
            <div class="sale-main">
              <div class="sale-top">
                <strong>Receipt #${escapeHtml(p.id)}</strong>
                <span class="pill paid">Received</span>
                <span class="date">${escapeHtml(dmy(p.date))}</span>
              </div>
              <div class="sale-sub">${escapeHtml(p.note || "Payment")}${s ? ` · Sale #${escapeHtml(s.id)} — ${escapeHtml(s.kind || "Sale")}${s.detail ? " · " + escapeHtml(s.detail) : ""}` : ""}</div>
              <div class="sale-figures">
                <span>Amount <b>${escapeHtml(money(p.amount))}</b></span>
                ${s ? `<span class="${remaining > 0 ? "due" : "profit"}">Sale baqi <b>${escapeHtml(money(remaining))}</b></span>` : ""}
              </div>
            </div>
            <div class="sale-actions">
              <button type="button" class="btn small danger" data-del-payment="${escapeAttr(p.id)}">Delete</button>
            </div>
          </article>`;
        })
        .join("")
    : `<div class="empty">Is client ka koi receipt nahi.</div>`;
  els.stmtBody.innerHTML = `${info}
    <div class="stmt-stats">
      <div class="stat"><span>Total sale</span><strong>${escapeHtml(money(totalSale))}</strong></div>
      <div class="stat"><span>Received</span><strong>${escapeHtml(money(totalReceived))}</strong></div>
      <div class="stat expense"><span>Pending</span><strong>${escapeHtml(money(pending))}</strong></div>
    </div>
    <div class="card-head sub-head">
      <h3>Ledger</h3>
      <span class="hint">${entries.length} entr${entries.length === 1 ? "y" : "ies"}</span>
    </div>
    ${
      entries.length
        ? `<div class="table-wrap"><table><tr><th>Date</th><th>Detail</th><th class="num">Debit</th><th class="num">Credit</th><th class="num">Balance</th></tr>${ledgerRows}</table></div>`
        : `<div class="empty">Is client ki koi sale ya receipt nahi.</div>`
    }
    <div class="card-head sub-head">
      <h3>Receipts</h3>
      <span class="hint">${receipts.length} receipt${receipts.length === 1 ? "" : "s"}</span>
    </div>
    ${receiptHtml}`;
}

function scrollStatement() {
  if (els.stmtCard && els.stmtCard.scrollIntoView) els.stmtCard.scrollIntoView({ behavior: "smooth", block: "start" });
}

function escapeHtml(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function escapeAttr(v) {
  return escapeHtml(v).replace(/`/g, "&#96;");
}

function render(res) {
  if (res.state) state = res.state;
  const totals = res.totals || {};
  if (els.totalSales) els.totalSales.textContent = money(totals.sales);
  if (els.totalCost) els.totalCost.textContent = money(totals.cost);
  if (els.totalProfit) els.totalProfit.textContent = money(totals.profit);
  if (els.totalExpenses) els.totalExpenses.textContent = money(totals.expenses);
  if (els.totalNet) els.totalNet.textContent = money(totals.net);
  if (els.netStat) els.netStat.classList.toggle("loss", (Number(totals.net) || 0) < 0);
  if (els.drawUmair) els.drawUmair.textContent = money(totals.umair);
  if (els.drawSarmad) els.drawSarmad.textContent = money(totals.sarmad);
  if (els.drawTotal) els.drawTotal.textContent = money(totals.withdrawn);
  if (els.drawSummary) els.drawSummary.textContent = `Umair ${money(totals.umair)} · Sarmad ${money(totals.sarmad)}`;
  renderMonths(res.months);
  renderList(res.view);
  renderExpenses(res.expenses);
  renderDraws(res.draws);
  renderFixes();
  renderPending(res.pending);
  renderClients();
  renderClientOptions();
  renderStatement();
}

function resetForm() {
  editingId = "";
  els.formTitle.textContent = "Add sale";
  els.saveBtn.textContent = "Add sale";
  els.cancel.hidden = true;
  els.form.reset();
  if (els.advanceField) els.advanceField.hidden = false;
  els.date.value = pickDate();
  els.kind.value = "Ticket";
  els.saleCost.value = "";
  els.saleSale.value = "";
  if (els.saleAdvance) els.saleAdvance.value = "";
  updateAdvanceHint();
  els.saveBtn.disabled = !core;
}

function updateAdvanceHint() {
  if (!els.advanceHint) return;
  if (editingId) {
    els.advanceHint.textContent = "Advance/payments neeche sale ke Payment button se add hote hain.";
    return;
  }
  const saleN = Number(els.saleSale && els.saleSale.value) || 0;
  const rawAdv = Number(els.saleAdvance && els.saleAdvance.value) || 0;
  if (!saleN && !rawAdv) {
    els.advanceHint.textContent = "Advance likhein to baqi yahan dikhega.";
    return;
  }
  const adv = Math.min(saleN, Math.max(0, rawAdv));
  const left = Math.max(0, saleN - adv);
  els.advanceHint.textContent = adv > 0 ? `Advance ${money(adv)} · Baqi ${money(left)}` : `Poora ${money(saleN)} baqi`;
}

function resetExpenseForm() {
  if (!els.expenseForm) return;
  els.expenseForm.reset();
  els.expDate.value = pickDate();
  els.expSaveBtn.disabled = !core;
}

function resetDrawForm() {
  if (!els.drawForm) return;
  els.drawForm.reset();
  els.drawDate.value = pickDate();
  els.drawPartner.value = "Umair";
  els.drawSaveBtn.disabled = !core;
}

function resetFixedForm() {
  if (!els.fixedForm) return;
  els.fixedForm.reset();
  els.fixedAddBtn.disabled = !core;
}

function resetClientForm() {
  if (!els.clientForm) return;
  editingClientId = "";
  els.clientForm.reset();
  els.clSaveBtn.textContent = "Add client";
  els.clCancel.hidden = true;
  els.clSaveBtn.disabled = !core;
}

function pickDate() {
  const t = today();
  if (month === "all" || t.slice(0, 7) === month) return t;
  return `${month}-01`;
}

function syncDatesToMonth() {
  if (els.date) els.date.value = pickDate();
  if (els.expDate) els.expDate.value = pickDate();
  if (els.drawDate) els.drawDate.value = pickDate();
}

function fillForm(s) {
  editingId = s.id;
  els.formTitle.textContent = "Edit sale";
  els.saveBtn.textContent = "Update sale";
  els.cancel.hidden = false;
  els.date.value = s.date || today();
  els.client.value = s.client || "";
  els.kind.value = ["Ticket", "Umrah", "Visa", "Hotel", "Other"].includes(s.kind) ? s.kind : "Other";
  els.detail.value = s.detail || "";
  els.saleCost.value = Number(s.cost) || "";
  els.saleSale.value = Number(s.sale) || "";
  if (els.advanceField) els.advanceField.hidden = true;
  if (els.saleAdvance) els.saleAdvance.value = "";
  updateAdvanceHint();
  els.form.scrollIntoView({ behavior: "smooth", block: "start" });
  els.client.focus();
}

function fillClientForm(c) {
  editingClientId = c.id;
  els.clName.value = c.name || "";
  els.clPhone.value = c.phone || "";
  els.clNic.value = c.nic || "";
  els.clPassport.value = c.passport || "";
  els.clSaveBtn.textContent = "Update client";
  els.clCancel.hidden = false;
  els.clientForm.scrollIntoView({ behavior: "smooth", block: "start" });
  els.clName.focus();
}

function submit(ev) {
  ev.preventDefault();
  if (!core) return toast("Blood core load nahi hua — page reload karein.");
  const adv = editingId ? 0 : Number(els.saleAdvance && els.saleAdvance.value) || 0;
  const action = makeAction(editingId ? "edit" : "add", {
    id: editingId,
    date: els.date.value,
    client: els.client.value.trim(),
    kind: els.kind.value,
    detail: els.detail.value.trim(),
    cost: Number(els.saleCost.value) || 0,
    sale: Number(els.saleSale.value) || 0,
    amount: adv,
  });
  const wasEdit = !!editingId;
  if (/^\d{4}-\d{2}-\d{2}$/.test(action.date)) month = action.date.slice(0, 7);
  const res = callCore(action, month);
  if (!res.ok) return toast(res.error || "Sale save nahi hui.");
  render(res);
  save();
  resetForm();
  toast(wasEdit ? "Sale update ho gayi." : adv > 0 ? "Sale add ho gayi — advance receipt bhi save ho gaya." : "Sale add ho gayi.");
}

function submitClient(ev) {
  ev.preventDefault();
  if (!core) return toast("Blood core load nahi hua — page reload karein.");
  const oldName = editingClientId ? (((state.clients || []).find((c) => c.id === editingClientId) || {}).name || "") : "";
  const action = makeAction(editingClientId ? "edit_client" : "add_client", {
    id: editingClientId,
    client: els.clName.value.trim(),
    phone: els.clPhone.value.trim(),
    nic: els.clNic.value.trim(),
    passport: els.clPassport.value.trim(),
  });
  const wasEdit = !!editingClientId;
  const res = callCore(action, month);
  if (!res.ok) return toast(res.error || "Client save nahi hua.");
  if (wasEdit && statementClient && statementClient === oldName) statementClient = action.client;
  render(res);
  save();
  resetClientForm();
  toast(wasEdit ? "Client update ho gaya." : "Client add ho gaya.");
}

function submitExpense(ev) {
  ev.preventDefault();
  if (!core) return toast("Blood core load nahi hua — page reload karein.");
  const action = makeAction("add_expense", {
    date: els.expDate.value,
    desc: els.expDesc.value.trim(),
    amount: Number(els.expAmount.value) || 0,
  });
  if (/^\d{4}-\d{2}-\d{2}$/.test(action.date)) month = action.date.slice(0, 7);
  const res = callCore(action, month);
  if (!res.ok) return toast(res.error || "Kharcha save nahi hua.");
  render(res);
  save();
  resetExpenseForm();
  toast("Kharcha add ho gaya.");
}

function submitDraw(ev) {
  ev.preventDefault();
  if (!core) return toast("Blood core load nahi hua — page reload karein.");
  const action = makeAction("add_draw", {
    date: els.drawDate.value,
    partner: els.drawPartner.value,
    amount: Number(els.drawAmount.value) || 0,
    note: els.drawNote.value.trim(),
  });
  if (/^\d{4}-\d{2}-\d{2}$/.test(action.date)) month = action.date.slice(0, 7);
  const res = callCore(action, month);
  if (!res.ok) return toast(res.error || "Nikaasi save nahi hui.");
  render(res);
  save();
  resetDrawForm();
  toast("Nikaasi add ho gayi.");
}

function submitFixed(ev) {
  ev.preventDefault();
  if (!core) return toast("Blood core load nahi hua — page reload karein.");
  const action = makeAction("add_fixed", {
    label: els.fixedLabel.value.trim(),
    amount: Number(els.fixedAmount.value) || 0,
    active: true,
  });
  const res = callCore(action, month);
  if (!res.ok) return toast(res.error || "Fixed expense save nahi hua.");
  render(res);
  save();
  resetFixedForm();
  toast("Fixed expense add ho gaya.");
}

function applyFixedToMonth() {
  if (!core) return toast("Blood core load nahi hua — page reload karein.");
  const t = today();
  const target = /^\d{4}-\d{2}$/.test(month) ? month : t.slice(0, 7);
  const date = target === t.slice(0, 7) ? t : `${target}-01`;
  const activeList = (state.fixes || []).filter((f) => f.active && (Number(f.amount) || 0) > 0);
  const total = activeList.reduce((a, f) => a + (Number(f.amount) || 0), 0);
  const ok = window.confirm(
    `Fixed monthly expenses ${monthLabel(target)} par add / fix kiye jayenge.\n\n${activeList.length} active expense (total ${money(total)}). Purani fixed entries us month mein replace ho jayengi.`
  );
  if (!ok) return;
  month = target;
  const res = callCore(makeAction("apply_fixed", { date }), month);
  if (!res.ok) return toast(res.error || "Fixed expenses apply nahi hue.");
  render(res);
  save();
  toast(
    activeList.length
      ? `${activeList.length} fixed expense add/update ho gaye — total ${money(total)}.`
      : "Koi active fixed expense nahi (amount 0 se zyada karein) — purani fixed entries hata di gayin."
  );
}

async function boot() {
  if (els.date) els.date.value = today();
  if (els.cancel) els.cancel.hidden = true;
  resetForm();
  resetExpenseForm();
  resetDrawForm();
  resetFixedForm();
  resetClientForm();

  els.form.addEventListener("submit", submit);
  if (els.saleSale) {
    els.saleSale.addEventListener("input", updateAdvanceHint);
    els.saleSale.addEventListener("change", updateAdvanceHint);
  }
  if (els.saleAdvance) {
    els.saleAdvance.addEventListener("input", updateAdvanceHint);
    els.saleAdvance.addEventListener("change", updateAdvanceHint);
  }
  els.cancel.addEventListener("click", () => {
    resetForm();
    render(callCore(makeAction("list"), month));
  });
  els.month.addEventListener("change", () => {
    month = els.month.value;
    syncDatesToMonth();
    render(callCore(makeAction("list"), month));
  });
  els.list.addEventListener("click", (ev) => {
    const del = ev.target.closest("[data-delete]");
    const edit = ev.target.closest("[data-edit]");
    const pay = ev.target.closest("[data-pay]");
    const paySave = ev.target.closest("[data-pay-save]");
    const payCancel = ev.target.closest("[data-pay-cancel]");
    if (del) {
      const id = del.getAttribute("data-delete");
      const row = (state.sales || []).find((x) => x.id === id);
      if (!row) return;
      if (!window.confirm(`Delete this sale?\n\n${row.client} — ${money(row.sale)} (${dmy(row.date)})\n\nIs sale ke receipts bhi delete ho jayenge.`)) return;
      const res = callCore(makeAction("delete", { id }), month);
      if (!res.ok) return toast(res.error || "Delete nahi hua.");
      if (editingId === id) resetForm();
      if (paySaleId === id) paySaleId = "";
      render(res);
      save();
      toast("Sale delete ho gayi.");
    } else if (edit) {
      const id = edit.getAttribute("data-edit");
      const row = (state.sales || []).find((x) => x.id === id);
      if (row) fillForm(row);
    } else if (pay) {
      paySaleId = pay.getAttribute("data-pay") || "";
      render(callCore(makeAction("list"), month));
    } else if (payCancel) {
      paySaleId = "";
      render(callCore(makeAction("list"), month));
    } else if (paySave) {
      const id = paySave.getAttribute("data-pay-save");
      const panel = paySave.closest(".pay-panel");
      const dateEl = panel ? panel.querySelector("[data-pay-date]") : null;
      const amountEl = panel ? panel.querySelector("[data-pay-amount]") : null;
      const noteEl = panel ? panel.querySelector("[data-pay-note]") : null;
      const action = makeAction("add_payment", {
        ref: id,
        date: dateEl ? dateEl.value : "",
        amount: amountEl ? Number(amountEl.value) || 0 : 0,
        note: noteEl ? noteEl.value.trim() : "",
      });
      const res = callCore(action, month);
      if (!res.ok) return toast(res.error || "Payment save nahi hui.");
      paySaleId = "";
      render(res);
      save();
      toast("Payment save ho gaya — receipt client statement mein nazar aayega.");
    }
  });

  if (els.expenseForm) els.expenseForm.addEventListener("submit", submitExpense);
  if (els.expenseList) {
    els.expenseList.addEventListener("click", (ev) => {
      const del = ev.target.closest("[data-del-expense]");
      if (!del) return;
      const id = del.getAttribute("data-del-expense");
      const row = (state.expenses || []).find((x) => x.id === id);
      if (!row) return;
      if (!window.confirm(`Delete this expense?\n\n${row.desc} — ${money(row.amount)} (${dmy(row.date)})`)) return;
      const res = callCore(makeAction("delete_expense", { id }), month);
      if (!res.ok) return toast(res.error || "Delete nahi hua.");
      render(res);
      save();
      toast("Kharcha delete ho gaya.");
    });
  }
  if (els.applyFixed) els.applyFixed.addEventListener("click", applyFixedToMonth);

  if (els.fixedForm) els.fixedForm.addEventListener("submit", submitFixed);
  if (els.fixedList) {
    els.fixedList.addEventListener("click", (ev) => {
      const del = ev.target.closest("[data-del-fixed]");
      if (!del) return;
      const id = del.getAttribute("data-del-fixed");
      const row = (state.fixes || []).find((x) => x.id === id);
      if (!row) return;
      if (!window.confirm(`Delete this fixed expense?\n\n${row.label} — ${money(row.amount)}`)) return;
      const res = callCore(makeAction("delete_fixed", { id }), month);
      if (!res.ok) return toast(res.error || "Delete nahi hua.");
      render(res);
      save();
      toast("Fixed expense delete ho gaya.");
    });
    els.fixedList.addEventListener("change", (ev) => {
      const target = ev.target;
      if (!target || !target.closest) return;
      const row = target.closest(".fixed-row");
      if (!row) return;
      const id = row.getAttribute("data-fixed-row");
      if (!id) return;
      const labelEl = row.querySelector("[data-fixed-label]");
      const amountEl = row.querySelector("[data-fixed-amount]");
      const activeEl = row.querySelector("[data-fixed-active]");
      const action = makeAction("edit_fixed", {
        id,
        label: labelEl ? labelEl.value.trim() : "",
        amount: amountEl ? Number(amountEl.value) || 0 : 0,
        active: activeEl ? !!activeEl.checked : false,
      });
      const res = callCore(action, month);
      if (!res.ok) {
        toast(res.error || "Fixed expense save nahi hua.");
        render(callCore(makeAction("list"), month));
        return;
      }
      render(res);
      save();
    });
  }

  if (els.drawForm) els.drawForm.addEventListener("submit", submitDraw);
  if (els.drawList) {
    els.drawList.addEventListener("click", (ev) => {
      const del = ev.target.closest("[data-del-draw]");
      if (!del) return;
      const id = del.getAttribute("data-del-draw");
      const row = (state.draws || []).find((x) => x.id === id);
      if (!row) return;
      if (!window.confirm(`Delete this nikaasi?\n\n${row.partner} — ${money(row.amount)} (${dmy(row.date)})`)) return;
      const res = callCore(makeAction("delete_draw", { id }), month);
      if (!res.ok) return toast(res.error || "Delete nahi hua.");
      render(res);
      save();
      toast("Nikaasi delete ho gayi.");
    });
  }

  if (els.clientForm) els.clientForm.addEventListener("submit", submitClient);
  if (els.clCancel)
    els.clCancel.addEventListener("click", () => {
      resetClientForm();
      render(callCore(makeAction("list"), month));
    });
  if (els.clientList) {
    els.clientList.addEventListener("click", (ev) => {
      const edit = ev.target.closest("[data-client-edit]");
      const del = ev.target.closest("[data-client-del]");
      const stmt = ev.target.closest("[data-statement]");
      if (edit) {
        const id = edit.getAttribute("data-client-edit");
        const c = (state.clients || []).find((x) => x.id === id);
        if (c) fillClientForm(c);
        return;
      }
      if (del) {
        const id = del.getAttribute("data-client-del");
        const c = (state.clients || []).find((x) => x.id === id);
        if (!c) return;
        if (!window.confirm(`Delete this client record?\n\n${c.name}\n\nSales aur receipts mehfooz rahenge.`)) return;
        const res = callCore(makeAction("delete_client", { id }), month);
        if (!res.ok) return toast(res.error || "Delete nahi hua.");
        if (editingClientId === id) resetClientForm();
        render(res);
        save();
        toast("Client record delete ho gaya.");
        return;
      }
      if (stmt) {
        statementClient = stmt.getAttribute("data-statement") || "";
        renderStatement();
        scrollStatement();
      }
    });
  }
  if (els.pendingList) {
    els.pendingList.addEventListener("click", (ev) => {
      const stmt = ev.target.closest("[data-statement]");
      if (!stmt) return;
      statementClient = stmt.getAttribute("data-statement") || "";
      renderStatement();
      scrollStatement();
    });
  }
  if (els.stmtClient) {
    els.stmtClient.addEventListener("change", () => {
      statementClient = els.stmtClient.value;
      renderStatement();
    });
  }
  if (els.stmtBody) {
    els.stmtBody.addEventListener("click", (ev) => {
      const del = ev.target.closest("[data-del-payment]");
      if (!del) return;
      const id = del.getAttribute("data-del-payment");
      const p = (state.payments || []).find((x) => x.id === id);
      if (!p) return;
      if (!window.confirm(`Delete this receipt?\n\nReceipt #${p.id} — ${money(p.amount)} (${dmy(p.date)})`)) return;
      const res = callCore(makeAction("delete_payment", { id }), month);
      if (!res.ok) return toast(res.error || "Delete nahi hua.");
      render(res);
      save();
      toast("Receipt delete ho gayi.");
    });
  }

  try {
    const res = await fetch("./ab_travels_blood.wasm?v=" + encodeURIComponent(els.badge ? els.badge.textContent : "1"), { cache: "no-store" });
    if (!res.ok) throw new Error("wasm fetch " + res.status);
    const bytes = await res.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(bytes, {});
    core = instance.exports;
    if (typeof core.ab_sales !== "function" || typeof core.blood_alloc !== "function" || typeof core.blood_free !== "function" || !core.memory) throw new Error("wasm exports missing");
    setCoreStatus(true, "Blood wasm core chal raha he — sales, kharche, nikaasi, clients aur payments blood wasm se aa rahe hain.");
  } catch (e) {
    core = null;
    setCoreStatus(false, "Blood wasm load nahi hua (" + String((e && e.message) || e) + ") — data mehfooz he, page reload karein.");
  }
  resetForm();
  resetExpenseForm();
  resetDrawForm();
  resetFixedForm();
  resetClientForm();

  render(callCore(makeAction("list"), month));
}

boot();
