const STORE_KEY = "ab_blood_sales_v1";
const EMPTY = { sales: [] };

const els = {
  badge: document.getElementById("verBadge"),
  month: document.getElementById("monthSelect"),
  totalSales: document.getElementById("totalSales"),
  totalCost: document.getElementById("totalCost"),
  totalProfit: document.getElementById("totalProfit"),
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
  toast: document.getElementById("toast"),
};

let core = null;
let state = load();
let month = monthFrom(state);
let editingId = "";
let toastTimer = null;

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return { sales: [] };
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.sales)) return { sales: [] };
    return parsed;
  } catch {
    return { sales: [] };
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
  const m = (s.sales || []).map((x) => String(x.date || "").slice(0, 7)).filter((x) => /^\d{4}-\d{2}$/.test(x));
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

function emptyResponse() {
  return {
    ok: false,
    error: "wasm core load nahi hua",
    state,
    view: [],
    totals: { month, count: 0, sales: 0, cost: 0, profit: 0 },
    months: [],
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
      return `<article class="sale" data-id="${escapeAttr(s.id)}">
        <div class="sale-main">
          <div class="sale-top">
            <strong>${escapeHtml(s.client)}</strong>
            <span class="pill">${escapeHtml(s.kind || "Ticket")}</span>
            <span class="date">${escapeHtml(dmy(s.date))}</span>
          </div>
          <div class="sale-sub">${escapeHtml(s.detail || "—")}</div>
          <div class="sale-figures">
            <span>Sale <b>${escapeHtml(money(s.sale))}</b></span>
            <span>Cost <b>${escapeHtml(money(s.cost))}</b></span>
            <span class="profit">Profit <b>${escapeHtml(money(profit))}</b></span>
          </div>
        </div>
        <div class="sale-actions">
          <button type="button" class="btn small" data-edit="${escapeAttr(s.id)}">Edit</button>
          <button type="button" class="btn small danger" data-delete="${escapeAttr(s.id)}">Delete</button>
        </div>
      </article>`;
    })
    .join("");
}

function escapeHtml(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function escapeAttr(v) {
  return escapeHtml(v).replace(/`/g, "&#96;");
}

function render(res) {
  if (res.state) state = res.state;
  const totals = res.totals || { sales: 0, cost: 0, profit: 0 };
  if (els.totalSales) els.totalSales.textContent = money(totals.sales);
  if (els.totalCost) els.totalCost.textContent = money(totals.cost);
  if (els.totalProfit) els.totalProfit.textContent = money(totals.profit);
  renderMonths(res.months);
  renderList(res.view);
}

function resetForm() {
  editingId = "";
  els.formTitle.textContent = "Add sale";
  els.saveBtn.textContent = "Add sale";
  els.cancel.hidden = true;
  els.form.reset();
  els.date.value = pickDate();
  els.kind.value = "Ticket";
  els.saleCost.value = "";
  els.saleSale.value = "";
  els.saveBtn.disabled = !core;
}

function pickDate() {
  const t = today();
  if (month === "all" || t.slice(0, 7) === month) return t;
  return `${month}-01`;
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
  els.form.scrollIntoView({ behavior: "smooth", block: "start" });
  els.client.focus();
}

function submit(ev) {
  ev.preventDefault();
  if (!core) return toast("Blood core load nahi hua — page reload karein.");
  const action = {
    op: editingId ? "edit" : "add",
    id: editingId,
    date: els.date.value,
    client: els.client.value.trim(),
    kind: els.kind.value,
    detail: els.detail.value.trim(),
    cost: Number(els.saleCost.value) || 0,
    sale: Number(els.saleSale.value) || 0,
  };
  const wasEdit = !!editingId;
  if (/^\d{4}-\d{2}-\d{2}$/.test(action.date)) month = action.date.slice(0, 7);
  const res = callCore(action, month);
  if (!res.ok) return toast(res.error || "Sale save nahi hui.");
  render(res);
  save();
  resetForm();
  toast(wasEdit ? "Sale update ho gayi." : "Sale add ho gayi.");
}

async function boot() {
  els.date.value = today();
  els.cancel.hidden = true;
  resetForm();
  els.form.addEventListener("submit", submit);
  els.cancel.addEventListener("click", () => {
    resetForm();
    render(callCore({ op: "list", id: "", date: "", client: "", kind: "", detail: "", cost: 0, sale: 0 }, month));
  });
  els.month.addEventListener("change", () => {
    month = els.month.value;
    render(callCore({ op: "list", id: "", date: "", client: "", kind: "", detail: "", cost: 0, sale: 0 }, month));
  });
  els.list.addEventListener("click", (ev) => {
    const del = ev.target.closest("[data-delete]");
    const edit = ev.target.closest("[data-edit]");
    if (del) {
      const id = del.getAttribute("data-delete");
      const row = state.sales.find((x) => x.id === id);
      if (!row) return;
      if (!window.confirm(`Delete this sale?\n\n${row.client} — ${money(row.sale)} (${dmy(row.date)})`)) return;
      const res = callCore({ op: "delete", id, date: "", client: "", kind: "", detail: "", cost: 0, sale: 0 }, month);
      if (!res.ok) return toast(res.error || "Delete nahi hua.");
      if (editingId === id) resetForm();
      render(res);
      save();
      toast("Sale delete ho gayi.");
    } else if (edit) {
      const id = edit.getAttribute("data-edit");
      const row = state.sales.find((x) => x.id === id);
      if (row) fillForm(row);
    }
  });

  try {
    const res = await fetch("./ab_travels_blood.wasm?v=" + encodeURIComponent(els.badge ? els.badge.textContent : "1"), { cache: "no-store" });
    if (!res.ok) throw new Error("wasm fetch " + res.status);
    const bytes = await res.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(bytes, {});
    core = instance.exports;
    if (typeof core.ab_sales !== "function" || typeof core.blood_alloc !== "function" || typeof core.blood_free !== "function" || !core.memory) throw new Error("wasm exports missing");
    setCoreStatus(true, "Blood wasm core chal raha he — sales aur totals blood wasm se aa rahe hain.");
  } catch (e) {
    core = null;
    setCoreStatus(false, "Blood wasm load nahi hua (" + String((e && e.message) || e) + ") — data mehfooz he, page reload karein.");
  }
  resetForm();

  render(callCore({ op: "list", id: "", date: "", client: "", kind: "", detail: "", cost: 0, sale: 0 }, month));
}

boot();
