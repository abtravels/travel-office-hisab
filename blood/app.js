const STORE_KEY = "ab_blood_sales_v1";
const MEZAB_WORKER = "https://ab-travels-ignav.umair5075.workers.dev";
const FARE_PAGE_STEP = 30;
const DEFAULT_FIXES = [
  { id: "fix-rent", label: "Office rent", amount: 70000, active: true },
  { id: "fix-bijli", label: "Bijli ka bill", amount: 0, active: true },
  { id: "fix-tanker", label: "Tanker", amount: 2000, active: true },
  { id: "fix-water", label: "Drinking water", amount: 0, active: true },
];
const GH_SYNC_KEY = "ab_blood_ghsync_v1";
const GH_SYNC_DEFAULTS = { branch: "main", path: "blood-data.json" };
const TICKET_FILE_MAX = 20 * 1024 * 1024;
const TICKET_FILE_CACHE = "ab_blood_ticket_files_v1";
const LOOKUP_PORTALS_KEY = "ab_blood_portals_v1";
const LOOKUP_RECENT_KEY = "ab_blood_lookups_v1";
const LOOKUP_AIRLINES = [
  { c: "PK", n: "PIA", m: "https://www.piac.com.pk/manage-booking", s: "https://www.piac.com.pk/flight-status" },
  { c: "PA", n: "AirBlue", m: "https://www.airblue.com/manage-booking", s: "https://www.airblue.com/flight-status" },
  { c: "ER", n: "Serene Air", m: "https://www.sereneair.com/manage-booking", s: "https://www.sereneair.com/flight-status" },
  { c: "EK", n: "Emirates", m: "https://www.emirates.com/manage-booking", s: "https://www.emirates.com/flight-status" },
  { c: "QR", n: "Qatar Airways", m: "https://www.qatarairways.com/managebooking", s: "https://www.qatarairways.com/flight-status" },
  { c: "EY", n: "Etihad", m: "https://www.etihad.com/manage", s: "https://www.etihad.com/flight-status" },
  { c: "TK", n: "Turkish Airlines", m: "https://www.turkishairlines.com/manage-booking", s: "https://www.turkishairlines.com/flight-status" },
  { c: "SV", n: "Saudia", m: "https://www.saudia.com/manage-booking", s: "https://www.saudia.com/flight-status" },
  { c: "FZ", n: "flydubai", m: "https://www.flydubai.com/manage-booking", s: "https://www.flydubai.com/flight-status" },
  { c: "NL", n: "Flynas", m: "https://www.flynas.com/en/manage-booking", s: "https://www.flynas.com/en/flight-status" },
  { c: "XF", n: "Flyadeal", m: "https://www.flyadeal.com/en/manage-booking", s: "https://www.flyadeal.com/en/flight-status" },
  { c: "G9", n: "Air Arabia", m: "https://www.airarabia.com/manage-booking", s: "https://www.airarabia.com/flight-status" },
  { c: "BA", n: "British Airways", m: "https://www.britishairways.com/travel/managebooking", s: "https://www.britishairways.com/travel/flightstatus" },
  { c: "SQ", n: "Singapore Air", m: "https://www.singaporeair.com/manage-booking", s: "https://www.singaporeair.com/flight-status" },
  { c: "TG", n: "Thai Airways", m: "https://www.thaiairways.com/manage-booking", s: "https://www.thaiairways.com/flight-status" },
  { c: "MH", n: "Malaysia Air", m: "https://www.malaysiaairlines.com/manage-booking", s: "https://www.malaysiaairlines.com/flight-status" },
  { c: "ME", n: "MEA", m: "https://www.mea.com.lb/english/manage-booking", s: "https://www.mea.com.lb/english/flight-status" },
  { c: "RJ", n: "Royal Jordanian", m: "https://www.rj.com/en/manage-booking", s: "https://www.rj.com/en/flight-status" },
  { c: "ET", n: "Ethiopian", m: "https://www.ethiopianairlines.com/aa/manage-booking", s: "https://www.ethiopianairlines.com/aa/flight-status" },
  { c: "MS", n: "EgyptAir", m: "https://www.egyptair.com/en/fly/Pages/manage-booking.aspx", s: "https://www.egyptair.com/en/fly/Pages/flight-status.aspx" },
  { c: "GF", n: "Gulf Air", m: "https://www.gulfair.com/manage-booking", s: "https://www.gulfair.com/flight-status" },
  { c: "KU", n: "Kuwait Airways", m: "https://www.kuwaitairways.com/en/manage-booking", s: "https://www.kuwaitairways.com/en/flight-status" },
  { c: "WY", n: "Oman Air", m: "https://www.omanair.com/en/manage-booking", s: "https://www.omanair.com/en/flight-status" },
  { c: "UL", n: "SriLankan", m: "https://www.srilankan.com/en_uk/manage-booking", s: "https://www.srilankan.com/en_uk/flight-status" },
  { c: "BG", n: "Biman BD", m: "https://www.biman-airlines.com/manage-booking", s: "https://www.biman-airlines.com/flight-status" },
  { c: "9P", n: "Fly Jinnah", m: "https://www.flyjinnah.com/manage-bookings", s: "https://www.flyjinnah.com/en/manage/flight-status" },
  { c: "PF", n: "AirSial", m: "https://www.airsial.com/manage-reservation", s: "https://www.airsial.com/flight-status" },
  { c: "OV", n: "Salam Air", m: "https://www.salamair.com/", s: "https://www.salamair.com/" },
];

const els = {
  badge: document.getElementById("verBadge"),
  tabBar: document.getElementById("tabBar"),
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
  saleSearch: document.getElementById("saleSearch"),
  saleTypeFilter: document.getElementById("saleTypeFilter"),
  salePayFilter: document.getElementById("salePayFilter"),
  saleClearFilters: document.getElementById("saleClearFilters"),
  saleMonth: document.getElementById("saleMonth"),
  saleCsvBtn: document.getElementById("saleCsvBtn"),
  expMonth: document.getElementById("expMonth"),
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
  stmtPrintBtn: document.getElementById("stmtPrintBtn"),
  stmtDocModal: document.getElementById("stmtDocModal"),
  stmtDocTitle: document.getElementById("stmtDocTitle"),
  stmtDocBody: document.getElementById("stmtDocBody"),
  stmtDocClose: document.getElementById("stmtDocClose"),
  stmtDocPrintBtn: document.getElementById("stmtDocPrintBtn"),
  stmtDocPdfBtn: document.getElementById("stmtDocPdfBtn"),
  stmtBody: document.getElementById("stmtBody"),
  invClearBtn: document.getElementById("invClearBtn"),
  invoiceForm: document.getElementById("invoiceForm"),
  invName: document.getElementById("invName"),
  invPhone: document.getElementById("invPhone"),
  invNic: document.getElementById("invNic"),
  invDate: document.getElementById("invDate"),
  invPnr: document.getElementById("invPnr"),
  invLegs: document.getElementById("invLegs"),
  invAddLeg: document.getElementById("invAddLeg"),
  invAddPax: document.getElementById("invAddPax"),
  invExtraPax: document.getElementById("invExtraPax"),
  invBase: document.getElementById("invBase"),
  invTax: document.getElementById("invTax"),
  invOther: document.getElementById("invOther"),
  invDiscount: document.getElementById("invDiscount"),
  invPaid: document.getElementById("invPaid"),
  invTotalBox: document.getElementById("invTotalBox"),
  invBalanceBox: document.getElementById("invBalanceBox"),
  invModeTicket: document.getElementById("invModeTicket"),
  invModeUmrah: document.getElementById("invModeUmrah"),
  invTicketFields: document.getElementById("invTicketFields"),
  invUmrahFields: document.getElementById("invUmrahFields"),
  invTicketBaggage: document.getElementById("invTicketBaggage"),
  invUmrahNotesHead: document.getElementById("invUmrahNotesHead"),
  invUHotel: document.getElementById("invUHotel"),
  invUNights: document.getElementById("invUNights"),
  invUBed: document.getElementById("invUBed"),
  invUShuttle: document.getElementById("invUShuttle"),
  invUZiyarat: document.getElementById("invUZiyarat"),
  invUPrice: document.getElementById("invUPrice"),
  invUChild: document.getElementById("invUChild"),
  invUPax: document.getElementById("invUPax"),
  invUPaid: document.getElementById("invUPaid"),
  invUTotalBox: document.getElementById("invUTotalBox"),
  invUBalanceBox: document.getElementById("invUBalanceBox"),
  invHand: document.getElementById("invHand"),
  invBag: document.getElementById("invBag"),
  invNotes: document.getElementById("invNotes"),
  invPrintBtn: document.getElementById("invPrintBtn"),
  invPdfBtn: document.getElementById("invPdfBtn"),
  invStatus: document.getElementById("invStatus"),
  invSaveBtn: document.getElementById("invSaveBtn"),
  invoicePreview: document.getElementById("invoicePreview"),
  savedInvoicesCount: document.getElementById("savedInvoicesCount"),
  savedInvoicesList: document.getElementById("savedInvoicesList"),
  fareForm: document.getElementById("fareForm"),
  fareFrom: document.getElementById("fareFrom"),
  fareTo: document.getElementById("fareTo"),
  fareTrip: document.getElementById("fareTrip"),
  fareDate: document.getElementById("fareDate"),
  fareRet: document.getElementById("fareRet"),
  fareSearchBtn: document.getElementById("fareSearchBtn"),
  fareStopBtn: document.getElementById("fareStopBtn"),
  fareStatus: document.getElementById("fareStatus"),
  fareResults: document.getElementById("fareResults"),
  fareModal: document.getElementById("fareModal"),
  fareModalTitle: document.getElementById("fareModalTitle"),
  fareModalClose: document.getElementById("fareModalClose"),
  fareModalBody: document.getElementById("fareModalBody"),
  quotesCount: document.getElementById("quotesCount"),
  quotesList: document.getElementById("quotesList"),
  trkRefreshBtn: document.getElementById("trkRefreshBtn"),
  trkBudget: document.getElementById("trkBudget"),
  trkForm: document.getElementById("trkForm"),
  trkFormTitle: document.getElementById("trkFormTitle"),
  trkCancelEdit: document.getElementById("trkCancelEdit"),
  trkFrom: document.getElementById("trkFrom"),
  trkTo: document.getElementById("trkTo"),
  trkDate: document.getElementById("trkDate"),
  trkTrip: document.getElementById("trkTrip"),
  trkRet: document.getElementById("trkRet"),
  trkFlight: document.getElementById("trkFlight"),
  trkTarget: document.getElementById("trkTarget"),
  trkEvery: document.getElementById("trkEvery"),
  trkUntil: document.getElementById("trkUntil"),
  trkUntilDateWrap: document.getElementById("trkUntilDateWrap"),
  trkUntilDate: document.getElementById("trkUntilDate"),
  trkPlanHint: document.getElementById("trkPlanHint"),
  trkFormStatus: document.getElementById("trkFormStatus"),
  trkSaveBtn: document.getElementById("trkSaveBtn"),
  trkCount: document.getElementById("trkCount"),
  trkStatus: document.getElementById("trkStatus"),
  trkList: document.getElementById("trkList"),
  lkPorts: document.getElementById("lkPorts"),
  lkPortAdd: document.getElementById("lkPortAdd"),
  lkPortReset: document.getElementById("lkPortReset"),
  lkForm: document.getElementById("lkForm"),
  lkAir: document.getElementById("lkAir"),
  lkPnr: document.getElementById("lkPnr"),
  lkName: document.getElementById("lkName"),
  lkGo: document.getElementById("lkGo"),
  lkSt: document.getElementById("lkSt"),
  lkMsg: document.getElementById("lkMsg"),
  lkRecent: document.getElementById("lkRecent"),
  lkRecentCount: document.getElementById("lkRecentCount"),
  calMonthLabel: document.getElementById("calMonthLabel"),
  calPrev: document.getElementById("calPrev"),
  calNext: document.getElementById("calNext"),
  calGrid: document.getElementById("calGrid"),
  calDayTitle: document.getElementById("calDayTitle"),
  calDayCount: document.getElementById("calDayCount"),
  calList: document.getElementById("calList"),
  quoteDocModal: document.getElementById("quoteDocModal"),
  quoteDocTitle: document.getElementById("quoteDocTitle"),
  quoteDocBody: document.getElementById("quoteDocBody"),
  quoteDocClose: document.getElementById("quoteDocClose"),
  quoteDocPrintBtn: document.getElementById("quoteDocPrintBtn"),
  quoteDocPdfBtn: document.getElementById("quoteDocPdfBtn"),
  receiptDocModal: document.getElementById("receiptDocModal"),
  receiptDocTitle: document.getElementById("receiptDocTitle"),
  receiptDocBody: document.getElementById("receiptDocBody"),
  receiptDocClose: document.getElementById("receiptDocClose"),
  receiptDocPrintBtn: document.getElementById("receiptDocPrintBtn"),
  receiptDocPdfBtn: document.getElementById("receiptDocPdfBtn"),
  siDocModal: document.getElementById("siDocModal"),
  siDocTitle: document.getElementById("siDocTitle"),
  siDocBody: document.getElementById("siDocBody"),
  siDocClose: document.getElementById("siDocClose"),
  siDocPrintBtn: document.getElementById("siDocPrintBtn"),
  siDocPdfBtn: document.getElementById("siDocPdfBtn"),
  dashReportBtn: document.getElementById("dashReportBtn"),
  dashReportModal: document.getElementById("dashReportModal"),
  dashReportTitle: document.getElementById("dashReportTitle"),
  dashReportBody: document.getElementById("dashReportBody"),
  dashReportClose: document.getElementById("dashReportClose"),
  dashReportPrintBtn: document.getElementById("dashReportPrintBtn"),
  dashReportPdfBtn: document.getElementById("dashReportPdfBtn"),
  saleMethodField: document.getElementById("saleMethodField"),
  saleMethod: document.getElementById("saleMethod"),
  dashYear: document.getElementById("dashYear"),
  dashSales: document.getElementById("dashSales"),
  dashProfit: document.getElementById("dashProfit"),
  dashExpenses: document.getElementById("dashExpenses"),
  dashNet: document.getElementById("dashNet"),
  dashNetStat: document.getElementById("dashNetStat"),
  dashCash: document.getElementById("dashCash"),
  dashOnline: document.getElementById("dashOnline"),
  dashReceived: document.getElementById("dashReceived"),
  dashCashBar: document.getElementById("dashCashBar"),
  dashOnlineBar: document.getElementById("dashOnlineBar"),
  dashSplitText: document.getElementById("dashSplitText"),
  dashChart: document.getElementById("dashChart"),
  dashChartHint: document.getElementById("dashChartHint"),
  dashChartInfo: document.getElementById("dashChartInfo"),
  dashYearHint: document.getElementById("dashYearHint"),
  dashMonthHint: document.getElementById("dashMonthHint"),
  dashYears: document.getElementById("dashYears"),
  dashMonths: document.getElementById("dashMonths"),
  dashClients: document.getElementById("dashClients"),
  backupDownload: document.getElementById("backupDownload"),
  backupRestoreBtn: document.getElementById("backupRestoreBtn"),
  backupFile: document.getElementById("backupFile"),
  backupInfo: document.getElementById("backupInfo"),
  ghRepo: document.getElementById("ghRepo"),
  ghBranch: document.getElementById("ghBranch"),
  ghPath: document.getElementById("ghPath"),
  ghToken: document.getElementById("ghToken"),
  ghPushBtn: document.getElementById("ghPushBtn"),
  ghPullBtn: document.getElementById("ghPullBtn"),
  ghSyncStatus: document.getElementById("ghSyncStatus"),
  fileForm: document.getElementById("fileForm"),
  fileModeLink: document.getElementById("fileModeLink"),
  fileModeNote: document.getElementById("fileModeNote"),
  fileTitle: document.getElementById("fileTitle"),
  fileUrlField: document.getElementById("fileUrlField"),
  fileUrl: document.getElementById("fileUrl"),
  fileTextField: document.getElementById("fileTextField"),
  fileText: document.getElementById("fileText"),
  fileTextCount: document.getElementById("fileTextCount"),
  fileSaveBtn: document.getElementById("fileSaveBtn"),
  filesCount: document.getElementById("filesCount"),
  filesSearchWrap: document.getElementById("filesSearchWrap"),
  fileSearch: document.getElementById("fileSearch"),
  filesList: document.getElementById("filesList"),
  fileUploadNoSync: document.getElementById("fileUploadNoSync"),
  fileUploadForm: document.getElementById("fileUploadForm"),
  fileUploadTitleInput: document.getElementById("fileUploadTitleInput"),
  fileUploadClient: document.getElementById("fileUploadClient"),
  fileUploadPnr: document.getElementById("fileUploadPnr"),
  fileUploadInput: document.getElementById("fileUploadInput"),
  fileUploadPick: document.getElementById("fileUploadPick"),
  fileUploadBtn: document.getElementById("fileUploadBtn"),
  fileUploadPicked: document.getElementById("fileUploadPicked"),
  fileUploadStatus: document.getElementById("fileUploadStatus"),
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
let invoiceLegs = [];
let invoicePassengers = [];
let invoiceMode = "ticket";
let invoicePdfBusy = false;
let quotePdfBusy = false;
let quoteDocId = "";
let receiptPdfBusy = false;
let receiptDocId = "";
let savedInvPdfBusy = false;
let siDocId = "";
let dashReportPdfBusy = false;
let dashReportYear = "";
let stmtDocName = "";
let stmtPdfBusy = false;
let activeScreen = "dashboard";
let fareFares = [];
let fareInfo = null;
let fareSort = "price";
let fareBusy = false;
let fareAbort = null;
let fareTimer = null;
let fareStartAt = 0;
let fareShowLimit = FARE_PAGE_STEP;
let fareDetailIdx = -1;
let dashYear = "all";
let calMonth = today().slice(0, 7);
let calSelected = today();
let dashChartRows = [];
let saleRows = [];
let saleQuery = "";
let saleTypeFilter = "all";
let salePayFilter = "all";
let toastTimer = null;
let ghSyncBusy = false;
let fileKind = "link";
let fileQuery = "";
let ticketFilePicked = null;
let fileUploading = false;
const ticketFileMem = {};

const trk = {
  list: [],
  ready: false,
  busy: false,
  err: "",
  at: 0,
  budget: null,
  def: 5,
  min: 5,
  max: 12,
  saving: false,
  editId: "",
  checkId: "",
  formErr: "",
  prefill: null,
};

function defaultFixes() {
  return DEFAULT_FIXES.map((f) => ({ ...f }));
}

function blankState() {
  return { sales: [], expenses: [], fixes: defaultFixes(), draws: [], clients: [], payments: [], quotes: [], invoices: [], files: [] };
}

function normalizeFix(f, i) {
  if (!f || typeof f !== "object") return null;
  return {
    id: String(f.id || "fix-" + ((Number(i) || 0) + 1)),
    label: String(f.label || ""),
    amount: amountValue(f.amount),
    active: f.active === undefined ? true : !!f.active,
  };
}

function amountValue(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

function normalizeSale(s, i) {
  if (!s || typeof s !== "object") return null;
  return {
    id: String(s.id || "s" + (i + 1)),
    date: String(s.date || ""),
    client: String(s.client || ""),
    kind: String(s.kind || ""),
    detail: String(s.detail || ""),
    cost: amountValue(s.cost),
    sale: amountValue(s.sale),
  };
}

function normalizeExpense(e, i) {
  if (!e || typeof e !== "object") return null;
  return {
    id: String(e.id || "e" + (i + 1)),
    date: String(e.date || ""),
    desc: String(e.desc || ""),
    amount: amountValue(e.amount),
    fix: String(e.fix || ""),
  };
}

function normalizeDraw(d, i) {
  if (!d || typeof d !== "object") return null;
  return {
    id: String(d.id || "d" + (i + 1)),
    date: String(d.date || ""),
    partner: String(d.partner || ""),
    amount: amountValue(d.amount),
    note: String(d.note || ""),
  };
}

function normalizeClient(c, i) {
  if (!c || typeof c !== "object") return null;
  return {
    id: String(c.id || "c" + (i + 1)),
    name: String(c.name || ""),
    phone: String(c.phone || ""),
    nic: String(c.nic || ""),
    passport: String(c.passport || ""),
  };
}

function normalizePayment(p, i) {
  if (!p || typeof p !== "object") return null;
  return {
    id: String(p.id || "p" + (i + 1)),
    date: String(p.date || ""),
    client: String(p.client || ""),
    ref: String(p.ref || ""),
    amount: amountValue(p.amount),
    note: String(p.note || ""),
    method: p.method === "Online" ? "Online" : "Cash",
  };
}

function normalizeQuote(q, i) {
  if (!q || typeof q !== "object") return null;
  return {
    id: String(q.id || "q" + (i + 1)),
    origin: String(q.origin || ""),
    destination: String(q.destination || ""),
    trip: q.trip === "round" ? "round" : "oneway",
    date: String(q.date || ""),
    ret: String(q.ret || ""),
    airline: String(q.airline || ""),
    airline_code: String(q.airline_code || ""),
    flights: String(q.flights || ""),
    price: amountValue(q.price),
    note: String(q.note || ""),
    saved_at: String(q.saved_at || ""),
    fare_json: String(q.fare_json || ""),
  };
}

function normalizeSavedInvoice(v, i) {
  if (!v || typeof v !== "object") return null;
  return {
    id: String(v.id || "i" + (i + 1)),
    mode: v.mode === "umrah" ? "umrah" : "ticket",
    name: String(v.name || ""),
    date: String(v.date || ""),
    summary: String(v.summary || ""),
    total: amountValue(v.total),
    balance: amountValue(v.balance),
    saved_at: String(v.saved_at || ""),
    data_json: String(v.data_json || ""),
  };
}

function normalizeTicketFile(v, i) {
  if (!v || typeof v !== "object") return null;
  const kind = v.kind === "note" ? "note" : v.kind === "file" ? "file" : v.kind === "link" ? "link" : "";
  if (!kind) return null;
  return {
    id: String(v.id || "tf" + (i + 1)),
    kind,
    title: String(v.title || ""),
    url: kind === "link" ? String(v.url || "") : "",
    text: kind === "note" ? String(v.text || "") : "",
    client: kind === "file" ? String(v.client || "") : "",
    pnr: kind === "file" ? String(v.pnr || "") : "",
    file: kind === "file" ? String(v.file || "") : "",
    file_name: kind === "file" ? String(v.file_name || "") : "",
    size: kind === "file" ? Math.max(0, Math.round(Number(v.size) || 0)) : 0,
    saved_at: String(v.saved_at || ""),
  };
}

function normalizeState(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const keys = ["sales", "expenses", "fixes", "draws", "clients", "payments", "quotes", "invoices", "files"];
  if (!keys.some((k) => Array.isArray(raw[k]))) return null;
  const list = (v) => (Array.isArray(v) ? v : []);
  return {
    sales: list(raw.sales).map(normalizeSale).filter(Boolean),
    expenses: list(raw.expenses).map(normalizeExpense).filter(Boolean),
    fixes: Array.isArray(raw.fixes) ? raw.fixes.map(normalizeFix).filter((f) => f && f.id) : defaultFixes(),
    draws: list(raw.draws).map(normalizeDraw).filter(Boolean),
    clients: list(raw.clients).map(normalizeClient).filter(Boolean),
    payments: list(raw.payments).map(normalizePayment).filter(Boolean),
    quotes: list(raw.quotes).map(normalizeQuote).filter(Boolean),
    invoices: list(raw.invoices).map(normalizeSavedInvoice).filter(Boolean),
    files: list(raw.files).map(normalizeTicketFile).filter(Boolean),
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return blankState();
    const parsed = JSON.parse(raw);
    const st = normalizeState(parsed);
    return st || blankState();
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
    method: "",
    origin: "",
    destination: "",
    trip: "",
    ret: "",
    airline: "",
    airline_code: "",
    flights: "",
    price: 0,
    saved_at: "",
    fare_json: "",
    mode: "",
    summary: "",
    total: 0,
    balance: 0,
    data_json: "",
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
  const opts = [{ value: "all", label: "All months" }];
  (months || []).forEach((m) => {
    if (m && /^\d{4}-\d{2}$/.test(m.month)) opts.push({ value: m.month, label: monthLabel(m.month) });
  });
  if (!opts.some((o) => o.value === month)) opts.push({ value: month, label: monthLabel(month) });
  const html = opts.map((o) => `<option value="${escapeAttr(o.value)}">${escapeHtml(o.label)}</option>`).join("");
  [els.month, els.saleMonth, els.expMonth].forEach((el) => {
    if (!el) return;
    el.innerHTML = html;
    el.value = month;
  });
}

function setMonth(value) {
  month = String(value || "all") || "all";
  syncDatesToMonth();
  render(callCore(makeAction("list"), month));
}

function paidForSale(saleId) {
  return (state.payments || []).reduce((sum, p) => sum + (p && p.ref === saleId ? Number(p.amount) || 0 : 0), 0);
}

function saleMatches(s, q, type, pay) {
  if (q) {
    const hay = `${s.client || ""} ${s.detail || ""} ${String(s.kind || "Ticket")}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  if (type !== "all") {
    const kind = String(s.kind || "Ticket").trim().toLowerCase();
    if (kind !== type.toLowerCase()) return false;
  }
  if (pay !== "all") {
    const due = Math.max(0, (Number(s.sale) || 0) - paidForSale(s.id));
    if (pay === "due" && !(due > 0)) return false;
    if (pay === "paid" && due > 0) return false;
  }
  return true;
}

function saleFilterState() {
  const q = saleQuery.trim().toLowerCase();
  return { q, active: q !== "" || saleTypeFilter !== "all" || salePayFilter !== "all" };
}

function filteredSaleRows() {
  const f = saleFilterState();
  return saleRows
    .filter((s) => saleMatches(s, f.q, saleTypeFilter, salePayFilter))
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(a.id || "").localeCompare(String(b.id || "")));
}

function csvCell(v) {
  return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
}

function downloadSalesCsv() {
  const rows = filteredSaleRows();
  if (!rows.length) return toast("Is list mein koi sale nahi — CSV nahi bani.");
  const lines = [["Date", "Client", "Type", "Detail / PNR", "Cost", "Sale", "Profit", "Received", "Baqi"]];
  rows.forEach((s) => {
    const sale = Number(s.sale) || 0;
    const cost = Number(s.cost) || 0;
    const paid = paidForSale(s.id);
    lines.push([s.date || "", s.client || "", s.kind || "Ticket", s.detail || "", cost, sale, sale - cost, paid, Math.max(0, sale - paid)]);
  });
  const csv = lines.map((r) => r.map(csvCell).join(",")).join("\r\n");
  try {
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `blood-sales-${month === "all" ? "all" : month}-${today()}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 2000);
    toast(`CSV download ho gayi — ${rows.length} sale${rows.length === 1 ? "" : "s"}.`);
  } catch (e) {
    toast("CSV nahi ban saki.");
  }
}

function renderList() {
  if (!els.list) return;
  const total = saleRows.length;
  const hasFilter = saleFilterState().active;
  if (els.saleClearFilters) els.saleClearFilters.disabled = !hasFilter;
  const rows = filteredSaleRows();
  if (els.count) {
    els.count.textContent = total
      ? hasFilter
        ? `${rows.length} of ${total} sale${total === 1 ? "" : "s"}`
        : `${total} sale${total === 1 ? "" : "s"}`
      : "";
  }
  if (!rows.length) {
    els.list.innerHTML = total
      ? `<div class="empty"><strong>Is filter par koi sale nahi.</strong><br>Search ya filters badlein, ya Clear filters dabayein.</div>`
      : `<div class="empty"><strong>Koi sale nahi.</strong><br>Upar form se pehli sale add karein.</div>`;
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
                <label class="field"><span>Method</span><select data-pay-method><option>Cash</option><option>Online</option></select></label>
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

function statementData(name) {
  const cRecord = (state.clients || []).find((c) => c.name === name) || null;
  const sales = (state.sales || [])
    .filter((s) => s.client === name)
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
      desc: `Receipt #${p.id} — ${p.method || "Cash"} — ${p.note || "Payment"}${s ? ` (Sale #${s.id}${s.detail ? " · " + s.detail : ""})` : ""}`,
      debit: 0,
      credit: Number(p.amount) || 0,
    });
  });
  entries.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")) || a.order - b.order || a.seq - b.seq);
  let bal = 0;
  const rows = entries.map((e) => {
    bal += e.debit - e.credit;
    return { ...e, balance: bal };
  });
  return { name: String(name || ""), client: cRecord, sales, payments, saleById, totalSale, totalReceived, pending, rows, balance: bal };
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
    if (els.stmtPrintBtn) els.stmtPrintBtn.disabled = true;
    els.stmtBody.innerHTML = `<div class="empty">Client select karein — statement aur receipts yahan dikhenge.</div>`;
    return;
  }
  const st = statementData(statementClient);
  const cRecord = st.client;
  const saleById = st.saleById;
  const payments = st.payments;
  const totalSale = st.totalSale;
  const pending = st.pending;
  const totalReceived = st.totalReceived;
  if (els.stmtPrintBtn) els.stmtPrintBtn.disabled = !st.rows.length;
  const info = cRecord
    ? `<div class="stmt-client"><strong>${escapeHtml(cRecord.name)}</strong><br>Phone: ${escapeHtml(cRecord.phone || "—")} · NIC: ${escapeHtml(cRecord.nic || "—")} · Passport: ${escapeHtml(cRecord.passport || "—")}</div>`
    : `<div class="stmt-client"><strong>${escapeHtml(statementClient)}</strong><br>Client record nahi mila — ye naam sale se aaya he.</div>`;
  const ledgerRows = st.rows
    .map(
      (e) => `<tr>
        <td>${escapeHtml(dmy(e.date))}</td>
        <td>${escapeHtml(e.desc)}</td>
        <td class="num">${e.debit ? escapeHtml(money(e.debit)) : ""}</td>
        <td class="num">${e.credit ? escapeHtml(money(e.credit)) : ""}</td>
        <td class="num"><b>${escapeHtml(money(e.balance))}</b></td>
      </tr>`
    )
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
                <span class="pill">${escapeHtml(p.method || "Cash")}</span>
                <span class="date">${escapeHtml(dmy(p.date))}</span>
              </div>
              <div class="sale-sub">${escapeHtml(p.note || "Payment")}${s ? ` · Sale #${escapeHtml(s.id)} — ${escapeHtml(s.kind || "Sale")}${s.detail ? " · " + escapeHtml(s.detail) : ""}` : ""}</div>
              <div class="sale-figures">
                <span>Amount <b>${escapeHtml(money(p.amount))}</b></span>
                ${s ? `<span class="${remaining > 0 ? "due" : "profit"}">Sale baqi <b>${escapeHtml(money(remaining))}</b></span>` : ""}
              </div>
            </div>
            <div class="sale-actions">
              <button type="button" class="btn small" data-receipt-print="${escapeAttr(p.id)}">Print / PDF</button>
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
      <span class="hint">${st.rows.length} entr${st.rows.length === 1 ? "y" : "ies"}</span>
    </div>
    ${
      st.rows.length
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

const INVOICE_PDF_LIBS = [
  "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
];

function blankInvoiceLeg() {
  return { from: "", to: "", airline: "", flightNo: "", date: today(), time: "" };
}

function setInvoiceMode(mode) {
  invoiceMode = mode === "umrah" ? "umrah" : "ticket";
  const umrah = invoiceMode === "umrah";
  const tab = (btn, on) => {
    if (!btn) return;
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  };
  tab(els.invModeTicket, !umrah);
  tab(els.invModeUmrah, umrah);
  if (els.invTicketFields) els.invTicketFields.classList.toggle("inv-hide", umrah);
  if (els.invUmrahFields) els.invUmrahFields.classList.toggle("inv-hide", !umrah);
  if (els.invTicketBaggage) els.invTicketBaggage.classList.toggle("inv-hide", umrah);
  if (els.invUmrahNotesHead) els.invUmrahNotesHead.classList.toggle("inv-hide", !umrah);
  if (els.invAddPax) els.invAddPax.classList.toggle("inv-hide", umrah);
  if (els.invExtraPax) els.invExtraPax.classList.toggle("inv-hide", umrah);
  renderInvoicePreview();
}

function resetInvoiceForm() {
  if (!els.invoiceForm) return;
  els.invoiceForm.reset();
  if (els.invDate) els.invDate.value = today();
  if (els.invHand) els.invHand.value = "7";
  if (els.invBag) els.invBag.value = "0";
  if (els.invUPax) els.invUPax.value = "1";
  invoiceLegs = [blankInvoiceLeg()];
  invoicePassengers = [];
  renderInvoiceLegs();
  renderInvoicePassengers();
  setInvoiceMode("ticket");
}

function renderInvoiceLegs() {
  if (!els.invLegs) return;
  const canRemove = invoiceLegs.length > 1;
  els.invLegs.innerHTML = invoiceLegs
    .map(
      (leg, i) => `<div class="inv-leg" data-leg-index="${i}">
        <div class="inv-leg-head">
          <strong>Flight leg ${i + 1}</strong>
          ${canRemove ? `<button type="button" class="btn small danger" data-leg-remove="${i}">Remove</button>` : ""}
        </div>
        <div class="form-grid form-grid-3">
          <label class="field"><span>From</span><input type="text" class="upper" data-leg-field="from" value="${escapeAttr(leg.from)}" maxlength="80" placeholder="KHI / Karachi"></label>
          <label class="field"><span>To</span><input type="text" class="upper" data-leg-field="to" value="${escapeAttr(leg.to)}" maxlength="80" placeholder="DXB / Dubai"></label>
          <label class="field"><span>Airline</span><input type="text" class="upper" data-leg-field="airline" list="airlineNames" value="${escapeAttr(leg.airline)}" maxlength="60" placeholder="PIA / Emirates"></label>
          <label class="field"><span>Flight number</span><input type="text" class="upper" data-leg-field="flightNo" value="${escapeAttr(leg.flightNo)}" maxlength="20" placeholder="PK 308"></label>
          <label class="field"><span>Date</span><input type="date" data-leg-field="date" value="${escapeAttr(leg.date)}"></label>
          <label class="field"><span>Time</span><input type="time" data-leg-field="time" value="${escapeAttr(leg.time)}"></label>
        </div>
      </div>`
    )
    .join("");
}

function renderInvoicePassengers() {
  if (!els.invExtraPax) return;
  els.invExtraPax.innerHTML = invoicePassengers
    .map(
      (p, i) => `<div class="inv-leg" data-pax-index="${i}">
        <div class="inv-leg-head">
          <strong>Passenger ${i + 2}</strong>
          <button type="button" class="btn small danger" data-pax-remove="${i}">Remove</button>
        </div>
        <div class="form-grid">
          <label class="field"><span>Name</span><input type="text" data-pax-field="name" value="${escapeAttr(p.name)}" maxlength="80" placeholder="Passenger full name"></label>
          <label class="field"><span>NIC / Passport</span><input type="text" data-pax-field="nic" value="${escapeAttr(p.nic)}" maxlength="40" placeholder="42101-1234567-1 / AB1234567"></label>
        </div>
      </div>`
    )
    .join("");
}

function numVal(input) {
  const n = Number(input && input.value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function timeText(t) {
  const m = /^(\d{2}):(\d{2})$/.exec(String(t || ""));
  if (!m) return "";
  let h = Number(m[1]);
  const mins = m[2];
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${mins} ${ap}`;
}

function readInvoiceData() {
  const mode = invoiceMode === "umrah" ? "umrah" : "ticket";
  const base = numVal(els.invBase);
  const tax = numVal(els.invTax);
  const other = numVal(els.invOther);
  const discount = numVal(els.invDiscount);
  const ticketPaid = numVal(els.invPaid);
  const legs = invoiceLegs
    .map((l) => ({
      from: String(l.from || "").trim(),
      to: String(l.to || "").trim(),
      airline: String(l.airline || "").trim(),
      flightNo: String(l.flightNo || "").trim(),
      date: String(l.date || ""),
      time: String(l.time || ""),
    }))
    .filter((l) => l.from || l.to || l.airline || l.flightNo || l.time);
  const uPrice = numVal(els.invUPrice);
  const uChild = numVal(els.invUChild);
  const uPax = Math.max(1, Math.round(Number(els.invUPax && els.invUPax.value) || 1));
  const uPaid = numVal(els.invUPaid);
  const name = els.invName ? els.invName.value.trim() : "";
  const nic = els.invNic ? els.invNic.value.trim() : "";
  const passengers = [{ name, nic }];
  invoicePassengers.forEach((p) => {
    const pn = String((p && p.name) || "").trim();
    const pi = String((p && p.nic) || "").trim();
    if (pn || pi) passengers.push({ name: pn, nic: pi });
  });
  const total = mode === "umrah" ? uPrice * uPax + uChild : Math.max(0, base + tax + other - discount);
  const paid = mode === "umrah" ? uPaid : ticketPaid;
  const balance = Math.max(0, total - paid);
  return {
    mode,
    date: els.invDate ? els.invDate.value : today(),
    pnr: els.invPnr ? els.invPnr.value.trim() : "",
    name,
    phone: els.invPhone ? els.invPhone.value.trim() : "",
    nic,
    passengers,
    legs,
    base,
    tax,
    other,
    discount,
    total,
    paid,
    balance,
    hand: numVal(els.invHand),
    bag: numVal(els.invBag),
    notes: els.invNotes ? els.invNotes.value.trim() : "",
    uHotel: els.invUHotel ? els.invUHotel.value.trim() : "",
    uNights: numVal(els.invUNights),
    uBed: els.invUBed ? els.invUBed.value : "",
    uShuttle: !!(els.invUShuttle && els.invUShuttle.checked),
    uZiyarat: !!(els.invUZiyarat && els.invUZiyarat.checked),
    uPrice,
    uChild,
    uPax,
  };
}

function validateInvoice(d) {
  if (!d.name) return "Passenger ka naam likhein.";
  if (d.mode !== "umrah" && Array.isArray(d.passengers) && d.passengers.slice(1).some((p) => p && !p.name)) {
    return "Har passenger ka naam likhein.";
  }
  if (d.mode !== "umrah" && !d.legs.some((l) => l.from && l.to)) return "Flight leg ka From aur To bharein.";
  return "";
}

function renderInvoicePreview() {
  if (!els.invoicePreview) return;
  const d = readInvoiceData();
  if (els.invTotalBox) els.invTotalBox.textContent = money(d.total);
  if (els.invBalanceBox) els.invBalanceBox.textContent = `Baqi ${money(d.balance)}`;
  if (els.invUTotalBox) els.invUTotalBox.textContent = money(d.total);
  if (els.invUBalanceBox) els.invUBalanceBox.textContent = `Baqi ${money(d.balance)}`;
  els.invoicePreview.innerHTML = invoiceHtml(d);
}

function invoiceHtml(d) {
  if (d.mode === "umrah") return umrahInvoiceHtml(d);
  const ink = "#0f172a";
  const muted = "#64748b";
  const line = "#dbe2ea";
  const soft = "#f8fafc";
  const accent = "#1d4ed8";
  const name = String(d.name || "").trim().toUpperCase();
  const pnr = String(d.pnr || "").trim().toUpperCase();
  const phone = String(d.phone || "").trim();
  const nic = String(d.nic || "").trim().toUpperCase();
  const extraPax = Array.isArray(d.passengers)
    ? d.passengers
        .slice(1)
        .map((p) => ({
          name: String((p && p.name) || "").trim().toUpperCase(),
          nic: String((p && p.nic) || "").trim().toUpperCase(),
        }))
        .filter((p) => p.name || p.nic)
    : [];
  const multiPax = extraPax.length > 0;
  const infoRow = (label, value) =>
    value
      ? `<tr><td style="padding:5px 0;font-size:12px;color:${muted};">${escapeHtml(label)}</td><td style="padding:5px 0;text-align:right;font-size:12.5px;font-weight:700;color:${ink};word-break:break-word;">${escapeHtml(value)}</td></tr>`
      : "";
  const legsHtml =
    d.legs && d.legs.length
      ? d.legs
          .map((leg, i) => {
            const from = String(leg.from || "").trim().toUpperCase() || "—";
            const to = String(leg.to || "").trim().toUpperCase() || "—";
            const airline = String(leg.airline || "").trim().toUpperCase();
            const flightNo = String(leg.flightNo || "").trim().toUpperCase();
            const head = [`Flight ${i + 1}`, airline, flightNo].filter(Boolean).join(" · ");
            return `<div style="border:1px solid ${line};border-radius:10px;padding:10px 12px;margin-top:8px;">
              <div style="font-size:10.5px;font-weight:800;letter-spacing:1.2px;color:${accent};text-transform:uppercase;">${escapeHtml(head)}</div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:6px;">
                <div style="min-width:0;"><div style="font-size:16px;font-weight:800;color:${ink};word-break:break-word;text-align:left;">${escapeHtml(from)}</div><div style="font-size:10.5px;color:${muted};">From</div></div>
                <div style="font-size:18px;color:${muted};flex:0 0 auto;">&#9992;</div>
                <div style="min-width:0;text-align:right;"><div style="font-size:16px;font-weight:800;color:${ink};word-break:break-word;">${escapeHtml(to)}</div><div style="font-size:10.5px;color:${muted};">To</div></div>
              </div>
              <div style="margin-top:8px;padding-top:7px;border-top:1px solid #eef2f7;display:flex;gap:14px;flex-wrap:wrap;font-size:11.5px;color:${muted};">
                <span><b style="color:${ink};">Date:</b> ${escapeHtml(leg.date ? dmy(leg.date) : "—")}</span>
                <span><b style="color:${ink};">Time:</b> ${escapeHtml(timeText(leg.time) || "—")}</span>
              </div>
            </div>`;
          })
          .join("")
      : `<div style="border:1px dashed ${line};border-radius:10px;padding:12px;margin-top:8px;color:${muted};font-size:12px;text-align:center;">Flight details add karein.</div>`;
  const fareRow = (label, value, strong) => `<tr>
      <td style="padding:6px 0;border-bottom:1px solid #eef2f7;font-size:12px;color:${strong ? ink : muted};${strong ? "font-weight:800;" : ""}">${escapeHtml(label)}</td>
      <td style="padding:6px 0;border-bottom:1px solid #eef2f7;text-align:right;font-size:12.5px;color:${ink};${strong ? "font-weight:800;" : "font-weight:700;"}white-space:nowrap;">${escapeHtml(value)}</td>
    </tr>`;
  let fareHtml = "";
  if (d.base > 0) fareHtml += fareRow("Base fare", money(d.base), false);
  if (d.tax > 0) fareHtml += fareRow("Tax", money(d.tax), false);
  if (d.other > 0) fareHtml += fareRow("Other / service charges", money(d.other), false);
  if (d.discount > 0) fareHtml += fareRow("Discount", "- " + money(d.discount), false);
  fareHtml += fareRow("Total", money(d.total), true);
  if (d.paid > 0) fareHtml += fareRow("Advance paid", money(d.paid), false);
  if (d.total > 0 || d.paid > 0) fareHtml += fareRow("Balance due", money(d.balance), true);
  const notesHtml = d.notes
    ? `<div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:10px 12px;background:${soft};"><div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:5px;">Notes</div><div style="font-size:12px;line-height:1.55;color:${ink};white-space:pre-line;word-break:break-word;">${escapeHtml(d.notes)}</div></div>`
    : "";
  return `<div id="invoicePrint" style="width:100%;max-width:720px;margin:0 auto;background:#ffffff;color:${ink};border:1px solid ${line};border-radius:14px;overflow:hidden;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;box-sizing:border-box;">
    <div style="display:flex;align-items:center;gap:11px;padding:14px 18px;border-bottom:1px solid ${line};">
      <div style="width:44px;height:44px;border-radius:50%;background:${ink};color:#ffffff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;letter-spacing:.5px;flex:0 0 auto;">AB</div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:19px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;line-height:1.1;">AB Travels</div>
        <div style="font-size:11px;color:${muted};margin-top:2px;">Travel Office</div>
      </div>
      <div style="text-align:right;flex:0 0 auto;">
        <div style="font-size:15px;font-weight:800;letter-spacing:1.4px;color:${accent};">INVOICE</div>
        <div style="font-size:11.5px;color:${muted};margin-top:2px;">${escapeHtml(d.date ? dmy(d.date) : "")}</div>
      </div>
    </div>
    <div style="padding:14px 18px 18px;">
      <div style="text-align:center;">
        <span style="display:inline-block;background:#eff6ff;border:1.5px dashed ${accent};border-radius:9px;padding:5px 16px;font-weight:800;font-size:18px;letter-spacing:2.5px;color:${accent};">${escapeHtml(pnr || "—")}</span>
        <div style="font-size:9.5px;font-weight:800;letter-spacing:1.4px;color:${muted};margin-top:4px;">PNR / BOOKING REFERENCE</div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
        <div style="flex:1 1 220px;border:1px solid ${line};border-radius:10px;padding:10px 12px;">
          <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">${
            multiPax ? `Passengers (${extraPax.length + 1})` : "Passenger"
          }</div>
          <table style="width:100%;border-collapse:collapse;">
            ${
              multiPax
                ? `${[{ name, nic }, ...extraPax]
                    .map(
                      (p, i) =>
                        `<tr><td colspan="2" style="padding:${i ? "8px" : "2px"} 0 2px;font-size:10px;font-weight:800;letter-spacing:1.1px;color:${muted};text-transform:uppercase;">Passenger ${i + 1}</td></tr>${infoRow("Name", p.name || "—")}${infoRow("NIC / Passport", p.nic || "—")}`
                    )
                    .join("")}
                   ${infoRow("Phone", phone)}`
                : `${infoRow("Name", name || "—")}
            ${infoRow("Phone", phone)}
            ${infoRow("NIC / Passport", nic)}`
            }
          </table>
        </div>
        <div style="flex:1 1 220px;border:1px solid ${line};border-radius:10px;padding:10px 12px;">
          <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Baggage</div>
          <table style="width:100%;border-collapse:collapse;">
            ${infoRow("Hand carry", d.hand > 0 ? d.hand + " kg" : "0 kg")}
            ${infoRow("Checked-in", d.bag > 0 ? d.bag + " kg" : "NIL")}
          </table>
        </div>
      </div>
      <div style="margin-top:12px;">
        <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;">Flight itinerary</div>
        ${legsHtml}
      </div>
      <div style="margin-top:12px;">
        <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Fare breakdown</div>
        <div style="border:1px solid ${line};border-radius:10px;padding:6px 12px;">
          <table style="width:100%;border-collapse:collapse;">${fareHtml}</table>
        </div>
      </div>
      ${notesHtml}
      <div style="margin-top:12px;padding-top:8px;border-top:1px solid ${line};font-size:10.5px;color:${muted};text-align:center;">AB Travels — thank you for your business.</div>
    </div>
  </div>`;
}

function umrahInvoiceHtml(d) {
  const ink = "#0f172a";
  const muted = "#64748b";
  const line = "#dbe2ea";
  const soft = "#f8fafc";
  const accent = "#1d4ed8";
  const name = String(d.name || "").trim().toUpperCase();
  const phone = String(d.phone || "").trim();
  const nic = String(d.nic || "").trim().toUpperCase();
  const hotel = String(d.uHotel || "").trim();
  const bed = String(d.uBed || "").trim();
  const nights = Number(d.uNights) || 0;
  const pax = Math.max(1, Number(d.uPax) || 1);
  const infoRow = (label, value) =>
    value
      ? `<tr><td style="padding:5px 0;font-size:12px;color:${muted};">${escapeHtml(label)}</td><td style="padding:5px 0;text-align:right;font-size:12.5px;font-weight:700;color:${ink};word-break:break-word;">${escapeHtml(value)}</td></tr>`
      : "";
  const fareRow = (label, value, strong) => `<tr>
      <td style="padding:6px 0;border-bottom:1px solid #eef2f7;font-size:12px;color:${strong ? ink : muted};${strong ? "font-weight:800;" : ""}">${escapeHtml(label)}</td>
      <td style="padding:6px 0;border-bottom:1px solid #eef2f7;text-align:right;font-size:12.5px;color:${ink};${strong ? "font-weight:800;" : "font-weight:700;"}white-space:nowrap;">${escapeHtml(value)}</td>
    </tr>`;
  let pricingHtml = "";
  if (d.uPrice > 0) {
    pricingHtml += fareRow("Price per person", money(d.uPrice), false);
    pricingHtml += fareRow(`Total (${pax} person${pax > 1 ? "s" : ""})`, money(d.uPrice * pax), false);
  }
  if (d.uChild > 0) pricingHtml += fareRow("Child without bed", money(d.uChild), false);
  pricingHtml += fareRow("Total", money(d.total), true);
  if (d.paid > 0) pricingHtml += fareRow("Advance paid", money(d.paid), false);
  if (d.total > 0 || d.paid > 0) pricingHtml += fareRow("Balance due", money(d.balance), true);
  const notesHtml = d.notes
    ? `<div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:10px 12px;background:${soft};"><div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:5px;">Notes</div><div style="font-size:12px;line-height:1.55;color:${ink};white-space:pre-line;word-break:break-word;">${escapeHtml(d.notes)}</div></div>`
    : "";
  return `<div id="invoicePrint" style="width:100%;max-width:720px;margin:0 auto;background:#ffffff;color:${ink};border:1px solid ${line};border-radius:14px;overflow:hidden;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;box-sizing:border-box;">
    <div style="display:flex;align-items:center;gap:11px;padding:14px 18px;border-bottom:1px solid ${line};">
      <div style="width:44px;height:44px;border-radius:50%;background:${ink};color:#ffffff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;letter-spacing:.5px;flex:0 0 auto;">AB</div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:19px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;line-height:1.1;">AB Travels</div>
        <div style="font-size:11px;color:${muted};margin-top:2px;">Travel Office</div>
      </div>
      <div style="text-align:right;flex:0 0 auto;">
        <div style="font-size:15px;font-weight:800;letter-spacing:1.4px;color:${accent};">INVOICE</div>
        <div style="font-size:11.5px;color:${muted};margin-top:2px;">${escapeHtml(d.date ? dmy(d.date) : "")}</div>
      </div>
    </div>
    <div style="padding:14px 18px 18px;">
      <div style="text-align:center;">
        <span style="display:inline-block;background:#eff6ff;border:1.5px dashed ${accent};border-radius:9px;padding:5px 16px;font-weight:800;font-size:16px;letter-spacing:2px;color:${accent};">UMRAH PACKAGE</span>
        <div style="font-size:9.5px;font-weight:800;letter-spacing:1.4px;color:${muted};margin-top:4px;">BOOKING CONFIRMATION</div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
        <div style="flex:1 1 220px;border:1px solid ${line};border-radius:10px;padding:10px 12px;">
          <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Passenger</div>
          <table style="width:100%;border-collapse:collapse;">
            ${infoRow("Name", name || "—")}
            ${infoRow("Phone", phone)}
            ${infoRow("NIC / Passport", nic)}
          </table>
        </div>
        <div style="flex:1 1 220px;border:1px solid ${line};border-radius:10px;padding:10px 12px;">
          <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Package details</div>
          <table style="width:100%;border-collapse:collapse;">
            ${infoRow("Hotel", hotel)}
            ${infoRow("Nights", nights > 0 ? nights + " night" + (nights === 1 ? "" : "s") : "")}
            ${infoRow("Bed type", bed)}
            ${infoRow("Shuttle service", d.uShuttle ? "Included" : "Not included")}
            ${infoRow("Ziyarat", d.uZiyarat ? "Included" : "Not included")}
          </table>
        </div>
      </div>
      <div style="margin-top:12px;">
        <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Package pricing</div>
        <div style="border:1px solid ${line};border-radius:10px;padding:6px 12px;">
          <table style="width:100%;border-collapse:collapse;">${pricingHtml}</table>
        </div>
      </div>
      ${notesHtml}
      <div style="margin-top:12px;padding-top:8px;border-top:1px solid ${line};font-size:10.5px;color:${muted};text-align:center;">AB Travels — thank you for your business.</div>
    </div>
  </div>`;
}

function invoiceFileName(d) {
  const nm =
    String(d.name || "invoice")
      .toUpperCase()
      .replace(/[\\/:*?"<>|]+/g, "")
      .trim()
      .replace(/\s+/g, "-") || "INVOICE";
  const tag =
    d.mode === "umrah"
      ? "UMRAH"
      : String(d.pnr || "")
          .toUpperCase()
          .replace(/[\\/:*?"<>|]+/g, "")
          .trim();
  return nm + (tag ? "-" + tag : "");
}

function printDocument(html, fileName) {
  const oldTitle = document.title;
  const f = document.createElement("iframe");
  f.style.cssText = "position:fixed;left:-10000px;top:0;width:703px;height:1200px;border:0;";
  document.body.appendChild(f);
  const doc = f.contentWindow.document;
  doc.open();
  doc.write(
    `<!DOCTYPE html><html><head><title>${escapeHtml(fileName)}</title><style>@page{size:A4 portrait;margin:12mm;} html,body{margin:0;padding:0;background:#ffffff;} body{font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;} #invoicePrint{max-width:none !important;width:100% !important;border-radius:0 !important;border-color:#374151 !important;}</style></head><body>${html}</body></html>`
  );
  doc.close();
  try {
    const pg = doc.getElementById("invoicePrint");
    if (pg) {
      const avail = 1020;
      let z = 1;
      for (let k = 0; k < 5; k++) {
        const hh = pg.getBoundingClientRect().height;
        if (hh <= avail || z <= 0.55) break;
        z = Math.max(0.55, z * (avail / hh));
        pg.style.zoom = z.toFixed(3);
        pg.style.width = (100 / z).toFixed(2) + "%";
      }
    }
  } catch (e) {}
  document.title = fileName;
  const restore = () => {
    document.title = oldTitle;
  };
  setTimeout(() => {
    try {
      f.contentWindow.focus();
      f.contentWindow.print();
    } catch (e) {}
    setTimeout(() => {
      restore();
      if (f.parentNode) f.parentNode.removeChild(f);
    }, 1000);
  }, 200);
  setTimeout(restore, 8000);
}

function printInvoice() {
  const d = readInvoiceData();
  const err = validateInvoice(d);
  if (err) return toast(err);
  printDocument(invoiceHtml(d), invoiceFileName(d));
}

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    const old = document.querySelector(`script[data-src="${src}"]`);
    if (old) {
      if (old.getAttribute("data-done") === "1") return resolve();
      if (old.getAttribute("data-failed") !== "1") {
        old.addEventListener("load", () => resolve());
        old.addEventListener("error", () => reject(new Error("Could not load " + src)));
        return;
      }
      if (old.parentNode) old.parentNode.removeChild(old);
    }
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.setAttribute("data-src", src);
    s.onload = () => {
      s.setAttribute("data-done", "1");
      resolve();
    };
    s.onerror = () => {
      s.setAttribute("data-failed", "1");
      reject(new Error("Could not load " + src));
    };
    document.head.appendChild(s);
  });
}

function ensureInvoicePdfLibs() {
  if (window.html2canvas && window.jspdf) return Promise.resolve();
  return loadScriptOnce(INVOICE_PDF_LIBS[0]).then(() => loadScriptOnce(INVOICE_PDF_LIBS[1]));
}

function documentPdfBlob(html) {
  return ensureInvoicePdfLibs().then(() => {
    const holder = document.createElement("div");
    holder.style.cssText = "position:fixed;left:-20000px;top:0;width:640px;background:#ffffff;z-index:-1;";
    holder.innerHTML = html;
    const node = holder.firstElementChild;
    if (!node) throw new Error("Document render nahi hua.");
    const remove = () => {
      if (holder.parentNode) holder.parentNode.removeChild(holder);
    };
    node.style.margin = "0";
    node.style.width = "640px";
    node.style.maxWidth = "none";
    node.style.borderRadius = "0";
    document.body.appendChild(holder);
    return window
      .html2canvas(node, { scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false, windowWidth: 640 })
      .then(
        (canvas) => {
          remove();
          const JS = window.jspdf && window.jspdf.jsPDF;
          if (!JS) throw new Error("jsPDF load nahi hua");
          const pdf = new JS({ unit: "mm", format: "a4", orientation: "portrait" });
          const maxW = 194;
          const maxH = 281;
          let w = maxW;
          let h = canvas.height * (maxW / canvas.width);
          if (h > maxH) {
            w = canvas.width * (maxH / canvas.height);
            h = maxH;
          }
          pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", (210 - w) / 2, 8, w, h);
          return pdf.output("blob");
        },
        (e) => {
          remove();
          throw e;
        }
      );
  });
}

function savePdfBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    if (a.parentNode) a.parentNode.removeChild(a);
  }, 2000);
  return name;
}

function downloadInvoicePdf() {
  const d = readInvoiceData();
  const err = validateInvoice(d);
  if (err) return toast(err);
  if (invoicePdfBusy) return;
  invoicePdfBusy = true;
  const btn = els.invPdfBtn;
  const label = btn ? btn.textContent : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "PDF…";
  }
  const finish = () => {
    invoicePdfBusy = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = label || "Download PDF";
    }
  };
  const name = invoiceFileName(d) + ".pdf";
  documentPdfBlob(invoiceHtml(d)).then(
    (blob) => {
      savePdfBlob(blob, name);
      finish();
      toast("PDF download ho gayi" + (name ? " — " + name : "."));
    },
    () => {
      finish();
      toast("PDF nahi ban saki — internet check karein ya Print / Save as PDF dabayein.");
    }
  );
}

function fareDurText(mins) {
  const m = Number(mins);
  if (!Number.isFinite(m) || m <= 0) return "";
  const h = Math.floor(m / 60);
  const mi = m % 60;
  return (h ? h + "h " : "") + (mi ? mi + "m" : h ? "" : "0m");
}

function fareDate(s) {
  const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "";
  return `${Number(m[3])} ${MONTH_NAMES[Number(m[2]) - 1] || m[2]} ${m[1]}`;
}

function fareTime(s) {
  const m = String(s || "").match(/T(\d{2}):(\d{2})/);
  if (!m) return "";
  const hh = Number(m[1]);
  const ampm = hh >= 12 ? "pm" : "am";
  let h12 = hh % 12;
  if (h12 === 0) h12 = 12;
  return `${h12}:${m[2]} ${ampm}`;
}

function fareDayShift(from, to) {
  const a = String(from || "").slice(0, 10).split("-");
  const b = String(to || "").slice(0, 10).split("-");
  if (a.length !== 3 || b.length !== 3) return "";
  const d1 = Date.UTC(Number(a[0]), Number(a[1]) - 1, Number(a[2]));
  const d2 = Date.UTC(Number(b[0]), Number(b[1]) - 1, Number(b[2]));
  const n = Math.round((d2 - d1) / 86400000);
  return n > 0 ? " +" + n : "";
}

function fareStopsText(n) {
  const v = Number(n) || 0;
  return v ? `${v} stop${v > 1 ? "s" : ""}` : "Non-stop";
}

function fareAircraft(code) {
  const c = String(code || "").toUpperCase();
  const map = {
    "320": "Airbus A320",
    "32N": "Airbus A320neo",
    "321": "Airbus A321",
    "32Q": "Airbus A321neo",
    "319": "Airbus A319",
    "333": "Airbus A330-300",
    "332": "Airbus A330-200",
    "359": "Airbus A350-900",
    "351": "Airbus A350-1000",
    "388": "Airbus A380",
    "738": "Boeing 737-800",
    "73H": "Boeing 737-800",
    "7M8": "Boeing 737 MAX 8",
    "772": "Boeing 777-200",
    "773": "Boeing 777-300",
    "77W": "Boeing 777-300ER",
    "788": "Boeing 787-8",
    "789": "Boeing 787-9",
    "AT7": "ATR 72",
    "ATR": "ATR 72",
    "E90": "Embraer E190",
    "E95": "Embraer E195",
    "BUS": "Bus",
  };
  return map[c] || c;
}

function fareCity(name) {
  const s = String(name || "").trim();
  return /^unknown$/i.test(s) ? "" : s;
}

function fareCabinLabel(c) {
  const v = String(c || "Economy");
  return v === "PremiumEconomy" ? "Premium Economy" : v;
}

function fareGroups(f) {
  if (Array.isArray(f.legs) && f.legs.length) return f.legs;
  const segs = Array.isArray(f.segments) ? f.segments : [];
  const first = segs[0] || {};
  const last = segs[segs.length - 1] || {};
  return [
    {
      from: f.from || first.from,
      to: f.to || last.to,
      from_city: f.from_city || first.from_city,
      to_city: f.to_city || last.to_city,
      departure: f.departure || first.departure,
      arrival: f.arrival || last.arrival,
      duration_min: f.duration_min,
      stops: f.stops,
      stops_at: f.stops_at,
      segments: segs,
    },
  ];
}

function fareAllSegments(f) {
  const out = [];
  fareGroups(f).forEach((g) => {
    (Array.isArray(g.segments) ? g.segments : []).forEach((s) => out.push(s));
  });
  return out;
}

function fareOverallStops(f) {
  const groups = fareGroups(f);
  if (!groups.length) return Number(f.stops) || 0;
  return groups.reduce((m, g) => Math.max(m, Number(g.stops != null ? g.stops : f.stops) || 0), 0);
}

function fareLayover(f) {
  let total = 0;
  fareGroups(f).forEach((g) => {
    (Array.isArray(g.segments) ? g.segments : []).forEach((s, i) => {
      if (i) total += Number(s.layover_min) || 0;
    });
  });
  return total;
}

function fareBagTokens(b) {
  return String(b || "")
    .split("-")
    .map((raw) => {
      const m = /^(\d+)\s*([A-Za-z]+)?$/.exec(String(raw || "").trim());
      if (!m) return null;
      const n = Number(m[1]) || 0;
      if (!n) return null;
      const u = String(m[2] || "").toLowerCase();
      const unit = /pound|lb/.test(u) ? "lb" : /piece|pc/.test(u) ? "pc" : "kg";
      return { n, unit };
    });
}

function fareBagUnit(n, unit) {
  if (unit === "pc") return n + (n === 1 ? " piece" : " pieces");
  if (unit === "lb") return n + " lb";
  return n + " kg";
}

function fareBagSummary(b, legs) {
  const toks = fareBagTokens(b);
  if (!toks.some(Boolean)) return null;
  const counts =
    legs && legs.length
      ? legs.map((g) => Math.max(1, (g && g.segments && g.segments.length) || 1))
      : [1];
  let idx = 0;
  const perLeg = [];
  counts.forEach((c) => {
    let first = null;
    for (let i = 0; i < c && idx < toks.length; i++, idx++) {
      if (!first && toks[idx]) first = toks[idx];
    }
    perLeg.push(first);
  });
  if (!perLeg.some(Boolean)) return null;
  const used = perLeg.filter(Boolean);
  const unit = used[0].unit;
  const same = used.every((t) => t.unit === unit);
  const all = perLeg.every(Boolean);
  const total = same && all && used.length > 1 ? used.reduce((s, t) => s + t.n, 0) : 0;
  const parts = perLeg.map((t) => (t ? fareBagUnit(t.n, t.unit) : "no bag"));
  const text = parts.join(" + ") + (total ? " = " + fareBagUnit(total, unit) : "");
  const dirs = parts
    .map((p, i) => {
      return (
        (perLeg.length > 1
          ? (i === 0 ? "outbound" : i === 1 ? "return" : "leg " + (i + 1)) + " "
          : "") + p
      );
    })
    .join(" · ");
  return { text, dirs, total, unit, parts };
}

function fareBagLabel(b, legs) {
  const s = fareBagSummary(b, legs);
  if (s) return "Baggage " + s.text;
  const raw = String(b || "").trim();
  if (!raw) return "";
  return /(^|-)0|nil/i.test(raw) ? "No checked bag" : "";
}

function fareAirlineBadge(f) {
  const code = String((f && f.airline_code) || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 3);
  const txt = /^[A-Z0-9]{2,3}$/.test(code)
    ? code
    : String((f && f.airline) || "FL")
        .slice(0, 2)
        .toUpperCase();
  return `<span class="fare-logo" aria-hidden="true">${escapeHtml(txt)}</span>`;
}

function fareChipsHtml(f, detailed, tripOverride) {
  const groups = fareGroups(f);
  const tripRound =
    tripOverride != null ? !!tripOverride : f.trip_type === "round" || (fareInfo && fareInfo.trip === "round");
  const bag = fareBagLabel(f.baggage, groups);
  const parts = [];
  if (tripRound) parts.push('<span class="fare-chip info">Round trip</span>');
  parts.push(`<span class="fare-chip">${escapeHtml(fareStopsText(fareOverallStops(f)))}</span>`);
  if (bag) parts.push(`<span class="fare-chip">${escapeHtml(bag)}</span>`);
  parts.push(
    f.refundable ? '<span class="fare-chip ok">Refundable</span>' : '<span class="fare-chip">Non-refundable</span>'
  );
  if (f.changeable) parts.push('<span class="fare-chip ok">Changeable</span>');
  if (detailed && f.platform) parts.push(`<span class="fare-chip">${escapeHtml(f.platform)}</span>`);
  const seats = Number(f.seats) || 0;
  if (seats > 0 && (detailed || seats <= 5)) {
    parts.push(`<span class="fare-chip${seats <= 5 ? " warn" : ""}">${escapeHtml(String(seats))} seats left</span>`);
  }
  return `<div class="fare-chips">${parts.join("")}</div>`;
}

function fareLegSummaryHtml(g, i, f, tripRound) {
  const segs = Array.isArray(g.segments) ? g.segments : [];
  const first = segs[0] || {};
  const last = segs[segs.length - 1] || {};
  const from = String(g.from || first.from || f.from || "");
  const to = String(g.to || last.to || f.to || "");
  const dep = String(g.departure || first.departure || f.departure || "");
  const arr = String(g.arrival || last.arrival || f.arrival || "");
  const dur = g.duration_min != null ? g.duration_min : f.duration_min;
  const stops = Number(g.stops != null ? g.stops : f.stops) || 0;
  const via = String(g.stops_at || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean)
    .join(", ");
  const label = tripRound ? (i === 0 ? "Outbound" : i === 1 ? "Return" : "Leg " + (i + 1)) : "";
  const fromCity = fareCity(g.from_city || first.from_city || f.from_city || "");
  const toCity = fareCity(g.to_city || last.to_city || f.to_city || "");
  return `<div class="fare-leg">
    ${label ? `<div class="fare-leg-tag">${escapeHtml(label)}${from && to ? ` · ${escapeHtml(from)} → ${escapeHtml(to)}` : ""}</div>` : ""}
    <div class="fare-when">
      <div class="fare-end">
        <b>${escapeHtml(fareTime(dep) || "—")}</b>
        <span>${escapeHtml(fareDate(dep))}</span>
        <span>${escapeHtml(from)}</span>
        ${fromCity ? `<span>${escapeHtml(fromCity)}</span>` : ""}
      </div>
      <div class="fare-mid">
        <div class="fare-rail"></div>
        <div>${escapeHtml(fareDurText(dur) || "—")} · ${escapeHtml(fareStopsText(stops))}</div>
      </div>
      <div class="fare-end fare-end-r">
        <b>${escapeHtml(fareTime(arr) || "—")}<span class="fare-plus">${escapeHtml(fareDayShift(dep, arr))}</span></b>
        <span>${escapeHtml(fareDate(arr))}</span>
        <span>${escapeHtml(to)}</span>
        ${toCity ? `<span>${escapeHtml(toCity)}</span>` : ""}
      </div>
    </div>
    ${via ? `<div class="fare-via">Via ${escapeHtml(via)}</div>` : ""}
  </div>`;
}

function fareCardHtml(f, idx) {
  const groups = fareGroups(f);
  const segs = fareAllSegments(f);
  const flightTxt = segs
    .map((s) => s.flight)
    .filter(Boolean)
    .join(" · ");
  const tripRound = f.trip_type === "round" || (fareInfo && fareInfo.trip === "round");
  const code = String(f.airline_code || "").toUpperCase();
  const airline = f.airline || code || "Airline";
  return `<article class="fare-card">
    <div class="fare-top">
      ${fareAirlineBadge(f)}
      <div class="fare-main">
        <div class="fare-airline">${escapeHtml(airline)}${code ? `<span class="fare-code">${escapeHtml(code)}</span>` : ""}</div>
        <div class="fare-flights">${escapeHtml(flightTxt)}${f.overnight ? " · overnight" : ""}</div>
      </div>
      <div class="fare-price">
        <b>${escapeHtml(money(f.amount))}</b>
        <small>${tripRound ? "round trip · 1 adult" : "per adult"}</small>
      </div>
    </div>
    ${groups.map((g, gi) => fareLegSummaryHtml(g, gi, f, tripRound)).join("")}
    ${fareChipsHtml(f, false)}
    <div class="fare-card-act">
      <button type="button" class="btn small" data-fare-details="${idx}">Fare details</button>
      <button type="button" class="btn small primary" data-fare-save="${idx}">Save quote</button>
      <button type="button" class="btn small" data-fare-track="${idx}">Track price</button>
    </div>
  </article>`;
}

function fareView() {
  const list = fareFares.slice();
  const mode = fareSort;
  list.sort((a, b) => {
    const pa = Number(a.amount) || 0;
    const pb = Number(b.amount) || 0;
    if (mode === "layover") return fareLayover(a) - fareLayover(b) || pa - pb;
    if (mode === "duration") {
      return (Number(a.duration_min) || 1e9) - (Number(b.duration_min) || 1e9) || pa - pb;
    }
    return pa - pb || (Number(a.duration_min) || 0) - (Number(b.duration_min) || 0);
  });
  return list;
}

function renderFareResults() {
  if (!els.fareResults) return;
  if (!fareInfo) {
    els.fareResults.innerHTML = "";
    return;
  }
  const list = fareView();
  if (!list.length) {
    els.fareResults.innerHTML = `<div class="empty">${escapeHtml(
      fareInfo.total
        ? `Meezab ne ${fareInfo.total} option bataye magar koi fare wapas nahi aaya.`
        : "Is search mein koi fare nahi mila."
    )}<br>${escapeHtml(
      fareInfo.complete === false
        ? "Suppliers abhi load ho rahe thay — dobara try karein."
        : "Doosri date ya route try karein."
    )}</div>`;
    return;
  }
  const shown = list.slice(0, fareShowLimit);
  const remaining = list.length - shown.length;
  const route = `${fareInfo.origin} → ${fareInfo.destination}`;
  const dateText =
    fareInfo.trip === "round" && fareInfo.ret
      ? `${fareDate(fareInfo.date)} – ${fareDate(fareInfo.ret)}`
      : fareDate(fareInfo.date);
  const metaParts = [
    fareInfo.trip === "round" ? "Round trip" : "One-way",
    dateText,
    "1 adult",
    fareCabinLabel(fareInfo.cabin || "Economy"),
  ];
  if (fareInfo.total) metaParts.push(`${fareInfo.total} options`);
  if (fareInfo.capped) metaParts.push("sirf sab se saste dekhe gaye");
  if (fareInfo.complete === false) metaParts.push("partial — suppliers abhi load ho rahe thay");
  if (fareInfo.cached) metaParts.push("cached");
  if (fareInfo.stale) metaParts.push("purana data — live search fail hui");
  if (fareInfo.budget && fareInfo.budget.left != null) {
    metaParts.push(`budget ${fareInfo.budget.left}/${fareInfo.budget.cap || 0} bache`);
  }
  els.fareResults.innerHTML = `<div class="fare-summary">
      <div class="fare-summary-top">
        <h3>Meezab — ${escapeHtml(route)}</h3>
        <span class="hint">${list.length} fare${list.length === 1 ? "" : "s"}</span>
      </div>
      <div class="fare-meta">${escapeHtml(metaParts.join(" · "))}</div>
      <div class="form-grid fare-controls">
        <label class="field">
          <span>Sort</span>
          <select id="fareSort">
            <option value="price"${fareSort === "price" ? " selected" : ""}>Price (low → high)</option>
            <option value="duration"${fareSort === "duration" ? " selected" : ""}>Duration (shortest)</option>
            <option value="layover"${fareSort === "layover" ? " selected" : ""}>Layover (lowest first)</option>
          </select>
        </label>
      </div>
    </div>
    ${shown.map((f, i) => fareCardHtml(f, i)).join("")}
    ${
      remaining > 0
        ? `<button type="button" class="btn fare-more" id="fareMoreBtn" data-fare-more>Show more fares (${remaining} remaining)</button>`
        : ""
    }
    <div class="hint" style="margin-top:8px;">Prices Meezab Air (B2B) se live aaye hain, PKR mein — 10 minute tak cache rehti hain. Booking se pehle Meezab portal par fare confirm karein.</div>`;
}

function fareBagDetailHtml(f) {
  const groups = fareGroups(f);
  const rows = [];
  const add = (label, raw) => {
    const t = String(raw || "").trim();
    if (!t) return;
    const txt = label === "Adult" ? fareBagLabel(t, groups) || t : fareBagLabel(t, null) || t;
    rows.push(`<div class="fare-detail-row"><span>${escapeHtml(label)}</span><b>${escapeHtml(txt)}</b></div>`);
  };
  add("Adult", f.baggage);
  add("Child", f.baggage_child);
  add("Infant", f.baggage_infant);
  if (!rows.length) return `<div class="hint">Portal ne baggage nahi bataya.</div>`;
  const sum = fareBagSummary(f.baggage, groups);
  return rows.join("") + (sum && sum.dirs ? `<div class="hint" style="margin-top:6px;">${escapeHtml(sum.dirs)}</div>` : "");
}

function showFareDetails(f, info, canSave) {
  if (!f || !els.fareModal || !els.fareModalBody) return;
  info = info || {};
  const groups = fareGroups(f);
  const tripRound = f.trip_type === "round" || info.trip === "round";
  const route = `${info.origin || f.from || ""} → ${info.destination || f.to || ""}`;
  const flightTxt = fareAllSegments(f)
    .map((s) => s.flight)
    .filter(Boolean)
    .join(" · ");
  const legsHtml = groups
    .map((g, gi) => {
      const segs = Array.isArray(g.segments) ? g.segments : [];
      const first = segs[0] || {};
      const last = segs[segs.length - 1] || {};
      const from = String(g.from || first.from || f.from || "");
      const to = String(g.to || last.to || f.to || "");
      const label = tripRound ? (gi === 0 ? "Outbound" : gi === 1 ? "Return" : "Leg " + (gi + 1)) : "Flight";
      const stops = Number(g.stops != null ? g.stops : f.stops) || 0;
      const via = String(g.stops_at || "")
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
        .join(", ");
      const dur = g.duration_min != null ? g.duration_min : f.duration_min;
      const segHtml = segs.length
        ? segs
            .map((s, si) => {
              const lay =
                si && Number(s.layover_min) > 0
                  ? `<div class="fare-lay">Layover ${escapeHtml(fareDurText(s.layover_min))} in ${escapeHtml(s.from || "")}</div>`
                  : "";
              return `${lay}<div class="fare-seg">
                <div><b>${escapeHtml(s.flight || "Flight")}</b>${s.aircraft && !s.bus ? ` · ${escapeHtml(fareAircraft(s.aircraft))}` : ""}${s.cls ? ` · Class ${escapeHtml(s.cls)}` : ""}${s.bus ? ' <span class="fare-chip warn">Bus</span>' : ""}</div>
                <div>${escapeHtml(fareTime(s.departure) || "—")} ${escapeHtml(fareDate(s.departure))} · ${escapeHtml(s.from || "")}${s.from_city ? ` (${escapeHtml(fareCity(s.from_city))})` : ""}</div>
                <div>→ ${escapeHtml(fareTime(s.arrival) || "—")} ${escapeHtml(fareDate(s.arrival))} · ${escapeHtml(s.to || "")}${s.to_city ? ` (${escapeHtml(fareCity(s.to_city))})` : ""}${Number(s.minutes) > 0 ? ` · ${escapeHtml(fareDurText(s.minutes))}` : ""}</div>
              </div>`;
            })
            .join("")
        : `<div class="fare-seg">Segment details nahi he.</div>`;
      return `<div class="fare-leg">
        <div class="fare-leg-tag">${escapeHtml(label)}${from || to ? ` · ${escapeHtml(from)} → ${escapeHtml(to)}` : ""}</div>
        <div class="hint" style="margin:2px 0 6px;">${escapeHtml(fareDurText(dur) || "—")} · ${escapeHtml(fareStopsText(stops))}${via ? ` · via ${escapeHtml(via)}` : ""}</div>
        <div class="fare-segs">${segHtml}</div>
      </div>`;
    })
    .join("");
  els.fareModalTitle.textContent = `Fare details — ${route}`;
  els.fareModalBody.innerHTML = `<div class="fare-detail">
    <div class="fare-detail-head">
      ${fareAirlineBadge(f)}
      <div class="fare-main">
        <div class="fare-airline">${escapeHtml(f.airline || f.airline_code || "Airline")}${f.airline_code ? `<span class="fare-code">${escapeHtml(String(f.airline_code).toUpperCase())}</span>` : ""}</div>
        <div class="fare-flights">${escapeHtml(flightTxt)}${f.overnight ? " · overnight" : ""}</div>
      </div>
      <div class="fare-price">
        <b>${escapeHtml(money(f.amount))}</b>
        <small>${tripRound ? "round trip · 1 adult" : "per adult"}</small>
      </div>
    </div>
    ${fareChipsHtml(f, true, tripRound)}
    <div class="fare-detail-section">
      <h4>Itinerary</h4>
      ${legsHtml}
    </div>
    <div class="fare-detail-section">
      <h4>Baggage</h4>
      ${fareBagDetailHtml(f)}
    </div>
    <div class="fare-detail-section">
      <h4>Fare conditions</h4>
      <div class="fare-detail-row"><span>Refundable</span><b>${f.refundable ? "Yes" : "No"}</b></div>
      <div class="fare-detail-row"><span>Changeable</span><b>${f.changeable ? "Yes" : "No"}</b></div>
      ${f.platform ? `<div class="fare-detail-row"><span>Platform</span><b>${escapeHtml(f.platform)}</b></div>` : ""}
      ${Number(f.seats) > 0 ? `<div class="fare-detail-row"><span>Seats left</span><b>${escapeHtml(String(f.seats))}</b></div>` : ""}
      <div class="fare-detail-row"><span>Cabin</span><b>${escapeHtml(fareCabinLabel(f.cabin || info.cabin || "Economy"))}</b></div>
    </div>
    ${canSave ? `<div class="form-foot"><button type="button" class="btn primary small" data-fare-detail-save>Save quote</button><button type="button" class="btn small" data-fare-detail-track>Track price</button></div>` : ""}
    <div class="fare-detail-note">Prices Meezab Air (B2B) se live aaye hain, PKR mein — 10 minute tak cache rehti hain. Booking se pehle Meezab portal par fare confirm karein.</div>
  </div>`;
  els.fareModal.hidden = false;
  if (els.fareModalClose) els.fareModalClose.focus();
}

function openFareDetails(idx) {
  const list = fareView();
  const f = list[Number(idx)];
  if (!f) return;
  fareDetailIdx = Number(idx);
  showFareDetails(f, fareInfo || {}, true);
}

function openQuoteDetails(id) {
  const q = (state.quotes || []).find((x) => x.id === id);
  if (!q) return;
  const parsed = quoteFareData(q);
  if (!parsed.fare) return toast("Quote ki details nahi mil rahin.");
  fareDetailIdx = -1;
  showFareDetails(
    parsed.fare,
    {
      ...(parsed.info || {}),
      origin: q.origin,
      destination: q.destination,
      trip: q.trip,
      date: q.date,
      ret: q.ret,
      cabin: (parsed.info && parsed.info.cabin) || "Economy",
    },
    false
  );
}

function closeFareModal() {
  fareDetailIdx = -1;
  if (els.fareModal) els.fareModal.hidden = true;
  if (els.fareModalBody) els.fareModalBody.innerHTML = "";
}

function quoteFareData(q) {
  const raw = String((q && q.fare_json) || "");
  if (!raw) return { fare: null, info: {} };
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.fare && typeof parsed.fare === "object") {
      return {
        fare: parsed.fare,
        info: parsed.info && typeof parsed.info === "object" ? parsed.info : {},
      };
    }
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return { fare: parsed, info: {} };
  } catch (e) {}
  return { fare: null, info: {} };
}

function quoteSavedText(iso) {
  const s = String(iso || "");
  const d = new Date(s);
  if (!s || isNaN(d.getTime())) return s || "—";
  let h = d.getHours();
  const ap = h >= 12 ? "pm" : "am";
  h = h % 12 || 12;
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${d.getDate()} ${MONTH_NAMES[d.getMonth()] || ""} ${d.getFullYear()}, ${h}:${mm} ${ap}`;
}

function quoteDateText(q) {
  const d1 = fareDate(q.date) || q.date || "—";
  if (q.trip === "round") return q.ret ? `${d1} – ${fareDate(q.ret) || q.ret}` : d1;
  return d1;
}

function quoteChipsHtml(q) {
  const parsed = quoteFareData(q);
  if (parsed.fare) return fareChipsHtml(parsed.fare, false, q.trip === "round");
  const parts = [];
  if (q.trip === "round") parts.push('<span class="fare-chip info">Round trip</span>');
  return parts.length ? `<div class="fare-chips">${parts.join("")}</div>` : "";
}

function quoteCardHtml(q) {
  const flights = String(q.flights || "").trim();
  return `<article class="quote-card">
    <div class="quote-top">
      <div class="quote-main">
        <div class="quote-route">${escapeHtml(q.origin || "—")} → ${escapeHtml(q.destination || "—")}</div>
        <div class="quote-trip">${escapeHtml(q.trip === "round" ? "Round trip" : "One-way")} · ${escapeHtml(quoteDateText(q))}</div>
        <div class="quote-airline">${escapeHtml(q.airline || "Airline")}${q.airline_code ? ` <span class="fare-code">${escapeHtml(q.airline_code)}</span>` : ""}${flights ? ` · ${escapeHtml(flights)}` : ""}</div>
        ${quoteChipsHtml(q)}
      </div>
      <div class="quote-price">
        <b>${escapeHtml(money(q.price))}</b>
        <small>${q.trip === "round" ? "round trip · 1 adult" : "per adult"}</small>
      </div>
    </div>
    ${q.note ? `<div class="quote-note"><b>Note:</b> ${escapeHtml(q.note)}</div>` : ""}
    <div class="quote-saved">Saved ${escapeHtml(quoteSavedText(q.saved_at))}</div>
    <div class="quote-actions">
      <button type="button" class="btn small" data-quote-details="${escapeAttr(q.id)}">Fare details</button>
      <button type="button" class="btn small" data-quote-invoice="${escapeAttr(q.id)}">Invoice form mein bhejein</button>
      <button type="button" class="btn small" data-quote-print="${escapeAttr(q.id)}">Print / PDF</button>
      <button type="button" class="btn small danger" data-quote-delete="${escapeAttr(q.id)}">Delete</button>
    </div>
  </article>`;
}

function renderQuotes() {
  if (!els.quotesList) return;
  const rows = (Array.isArray(state.quotes) ? state.quotes.slice() : []).sort(
    (a, b) =>
      String(b.saved_at || "").localeCompare(String(a.saved_at || "")) ||
      String(b.id || "").localeCompare(String(a.id || ""))
  );
  if (els.quotesCount) {
    els.quotesCount.textContent = rows.length ? `${rows.length} quote${rows.length === 1 ? "" : "s"}` : "";
  }
  if (!rows.length) {
    els.quotesList.innerHTML = `<div class="empty"><strong>Koi saved quote nahi.</strong><br>Price Lookup se fare ka <b>Save quote</b> dabayein.<br><a class="quote-empty-link" href="#fareCard">Price Lookup kholen</a></div>`;
    return;
  }
  els.quotesList.innerHTML = rows.map(quoteCardHtml).join("");
}

function calMonthInfo(ym) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || ""));
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  if (month < 0 || month > 11) return null;
  const firstDow = new Date(year, month, 1).getDay();
  const offset = (firstDow + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  return { year, month, offset, days };
}

function calBookingMap(sales, quotes) {
  const map = {};
  const add = (date, item) => {
    const d = String(date || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
    (map[d] || (map[d] = [])).push(item);
  };
  (Array.isArray(sales) ? sales : []).forEach((s) => {
    if (!s) return;
    add(s.date, {
      kind: "sale",
      id: String(s.id || ""),
      date: String(s.date || "").slice(0, 10),
      client: String(s.client || ""),
      type: String(s.kind || "Ticket"),
      amount: Number(s.sale) || 0,
    });
  });
  (Array.isArray(quotes) ? quotes : []).forEach((q) => {
    if (!q) return;
    const seen = {};
    const addQuoteDate = (d) => {
      const key = String(d || "").slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || seen[key]) return;
      seen[key] = 1;
      add(key, {
        kind: "quote",
        id: String(q.id || ""),
        date: key,
        origin: String(q.origin || ""),
        destination: String(q.destination || ""),
        airline: String(q.airline || q.airline_code || ""),
        trip: q.trip === "round" ? "round" : "oneway",
        amount: Number(q.price) || 0,
      });
    };
    addQuoteDate(q.date);
    if (q.trip === "round" && q.ret) addQuoteDate(q.ret);
  });
  return map;
}

function calMonthDates(ym, map) {
  return Object.keys(map || {})
    .filter((d) => d.slice(0, 7) === ym)
    .sort();
}

function calCardHtml(item) {
  if (!item) return "";
  if (item.kind === "quote") {
    return `<article class="cal-card">
      <div class="cal-main">
        <div class="cal-top"><strong>${escapeHtml(item.origin || "—")} → ${escapeHtml(item.destination || "—")}</strong></div>
        <div class="cal-sub">${escapeHtml(item.airline || "Airline")}</div>
      </div>
      <div class="cal-amt quote"><b>${escapeHtml(money(item.amount))}</b><small>Quote</small></div>
    </article>`;
  }
  return `<article class="cal-card">
    <div class="cal-main">
      <div class="cal-top"><strong>${escapeHtml(item.client || "—")}</strong><span class="pill">${escapeHtml(item.type || "Ticket")}</span></div>
    </div>
    <div class="cal-amt"><b>${escapeHtml(money(item.amount))}</b><small>Sale</small></div>
  </article>`;
}

function shiftCalendarMonth(delta) {
  const info = calMonthInfo(calMonth);
  if (!info) return;
  const d = new Date(info.year, info.month + Number(delta || 0), 1);
  calMonth = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  const map = calBookingMap(state.sales, state.quotes);
  const dates = calMonthDates(calMonth, map);
  calSelected = dates.length ? dates[0] : "";
  renderCalendar();
}

function renderCalendar() {
  if (!els.calGrid) return;
  let info = calMonthInfo(calMonth);
  if (!info) {
    calMonth = today().slice(0, 7);
    info = calMonthInfo(calMonth);
  }
  if (!info) return;
  const map = calBookingMap(state.sales, state.quotes);
  const monthDates = calMonthDates(calMonth, map);
  if (calSelected && calSelected.slice(0, 7) !== calMonth) calSelected = "";
  if (!calSelected && monthDates.length) calSelected = monthDates[0];
  if (els.calMonthLabel) els.calMonthLabel.textContent = monthLabel(calMonth);
  const cells = [];
  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach((d) => {
    cells.push(`<div class="cal-dow">${d}</div>`);
  });
  for (let i = 0; i < info.offset; i++) cells.push('<div class="cal-cell blank" aria-hidden="true"></div>');
  const todayIso = today();
  for (let day = 1; day <= info.days; day++) {
    const iso = `${calMonth}-${pad2(day)}`;
    const items = map[iso] || [];
    const isToday = iso === todayIso;
    const isSel = iso === calSelected;
    const cls = ["cal-cell"];
    if (isToday) cls.push("today");
    if (isSel) cls.push("selected");
    const label = `${fareDate(iso) || iso}${items.length ? ` — ${items.length} booking${items.length === 1 ? "" : "s"}` : ""}${isToday ? " (today)" : ""}`;
    cells.push(
      `<button type="button" class="${cls.join(" ")}" data-cal-date="${iso}" aria-label="${escapeAttr(label)}"${isToday ? ' aria-current="date"' : ""} aria-pressed="${isSel ? "true" : "false"}"><span>${day}</span>${items.length ? '<span class="cal-dot" aria-hidden="true"></span>' : ""}</button>`
    );
  }
  const tail = (7 - ((info.offset + info.days) % 7)) % 7;
  for (let i = 0; i < tail; i++) cells.push('<div class="cal-cell blank" aria-hidden="true"></div>');
  els.calGrid.innerHTML = cells.join("");
  if (calSelected) {
    const items = map[calSelected] || [];
    if (els.calDayTitle) els.calDayTitle.textContent = fareDate(calSelected) || calSelected;
    if (els.calDayCount) {
      els.calDayCount.textContent = items.length ? `${items.length} booking${items.length === 1 ? "" : "s"}` : "";
    }
    if (els.calList) {
      els.calList.innerHTML = items.length ? items.map(calCardHtml).join("") : `<div class="empty">Is din koi booking nahi.</div>`;
    }
  } else {
    if (els.calDayTitle) els.calDayTitle.textContent = "Selected day";
    if (els.calDayCount) els.calDayCount.textContent = "";
    if (els.calList) els.calList.innerHTML = `<div class="empty">Is month mein koi booking nahi.</div>`;
  }
}

function buildQuoteFields(f, info, note) {
  info = info || {};
  const segs = fareAllSegments(f);
  const groups = fareGroups(f);
  const firstSeg = segs[0] || {};
  const lastSeg = segs[segs.length - 1] || {};
  const firstGroup = groups[0] || {};
  const secondGroup = groups[1] || {};
  const origin = String(info.origin || f.from || firstSeg.from || firstGroup.from || "")
    .trim()
    .toUpperCase();
  const destination = String(info.destination || f.to || lastSeg.to || firstGroup.to || firstSeg.to || "")
    .trim()
    .toUpperCase();
  const trip = f.trip_type === "round" || info.trip === "round" ? "round" : "oneway";
  let date = String(info.date || f.departure || firstGroup.departure || firstSeg.departure || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) date = today();
  let retSeed = "";
  if (trip === "round") {
    const secondSeg = (secondGroup.segments && secondGroup.segments[0]) || {};
    retSeed = String(info.ret || f.ret || secondGroup.departure || secondSeg.departure || "").slice(0, 10);
  }
  const ret = /^\d{4}-\d{2}-\d{2}$/.test(retSeed) ? retSeed : "";
  const airline = String(f.airline || f.airline_code || "Airline").trim();
  const airlineCode = String(f.airline_code || "")
    .trim()
    .toUpperCase();
  const flights = segs
    .map((s) => s.flight)
    .filter(Boolean)
    .join(" · ");
  const price = Math.max(0, Math.round(Number(f.amount) || 0));
  const fare_json = JSON.stringify({
    fare: f,
    info: { origin, destination, trip, date, ret, cabin: info.cabin || f.cabin || "Economy" },
  });
  return {
    origin,
    destination,
    trip,
    date,
    ret,
    airline,
    airline_code: airlineCode,
    flights,
    price,
    note: String(note || "").trim().slice(0, 300),
    saved_at: new Date().toISOString(),
    fare_json,
  };
}

function saveFareQuoteByIndex(idx) {
  const list = fareView();
  const f = list[Number(idx)];
  if (!f) return;
  if (!core) return toast("Blood core load nahi hua — page reload karein.");
  const typed = window.prompt("Quote ka note (optional):", "");
  if (typed == null) return;
  const note = String(typed);
  const fields = buildQuoteFields(f, fareInfo || {}, note);
  const res = callCore(makeAction("add_quote", fields), month);
  if (!res.ok) return toast(res.error || "Quote save nahi hua.");
  render(res);
  save();
  toast("Quote save ho gaya.");
}

function deleteQuote(id) {
  const q = (state.quotes || []).find((x) => x.id === id);
  if (!q) return;
  if (!window.confirm(`Delete this saved quote?\n\n${q.origin} → ${q.destination} — ${money(q.price)}`)) return;
  if (!core) return toast("Blood core load nahi hua — page reload karein.");
  const res = callCore(makeAction("delete_quote", { id }), month);
  if (!res.ok) return toast(res.error || "Quote delete nahi hua.");
  render(res);
  save();
  toast("Quote delete ho gaya.");
}

function quoteInvoiceLegs(q, fare) {
  const legs = [];
  const segs = fare ? fareAllSegments(fare) : [];
  segs.forEach((s) => {
    const from = String(s.from || "").trim().toUpperCase();
    const to = String(s.to || "").trim().toUpperCase();
    const flightNo = String(s.flight || "").trim().toUpperCase();
    if (!from && !to && !flightNo) return;
    const dep = String(s.departure || "");
    const dm = /^(\d{4}-\d{2}-\d{2})/.exec(dep);
    const tm = /T(\d{2}:\d{2})/.exec(dep);
    legs.push({
      from,
      to,
      airline: String(q.airline || s.airline || "").trim().toUpperCase(),
      flightNo,
      date: dm ? dm[1] : q.date || today(),
      time: tm ? tm[1] : "",
    });
  });
  if (!legs.length) {
    legs.push({
      from: String(q.origin || "").trim().toUpperCase(),
      to: String(q.destination || "").trim().toUpperCase(),
      airline: String(q.airline || "").trim().toUpperCase(),
      flightNo: String(q.flights || "").trim().toUpperCase(),
      date: q.date || today(),
      time: "",
    });
  }
  return legs;
}

function sendQuoteToInvoice(id) {
  const q = (state.quotes || []).find((x) => x.id === id);
  if (!q) return;
  const parsed = quoteFareData(q);
  const legs = quoteInvoiceLegs(q, parsed.fare);
  if (els.invPnr) els.invPnr.value = "";
  if (els.invDate) els.invDate.value = today();
  if (els.invBase) els.invBase.value = String(Number(q.price) || 0);
  if (els.invTax) els.invTax.value = "";
  if (els.invOther) els.invOther.value = "";
  if (els.invDiscount) els.invDiscount.value = "";
  if (els.invPaid) els.invPaid.value = "";
  invoiceLegs = legs;
  invoicePassengers = [];
  renderInvoiceLegs();
  renderInvoicePassengers();
  setInvoiceMode("ticket");
  setScreen("invoices");
  const card = document.getElementById("invoiceCard");
  if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "start" });
  toast("Quote invoice form mein bhej diya — passenger details bhar dein.");
}

function quoteById(id) {
  return (state.quotes || []).find((x) => x.id === id) || null;
}

function quoteSavedDateIso(iso) {
  const s = String(iso || "");
  const d = new Date(s);
  if (!s || isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function quoteValidUntilIso(iso) {
  const s = String(iso || "");
  const d = new Date(s);
  if (!s || isNaN(d.getTime())) return "";
  d.setDate(d.getDate() + 7);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function quoteFileName(q) {
  const route = `${q.origin || ""}-${q.destination || ""}`
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .replace(/^-+|-+$/g, "");
  const date = String(q.date || "").replace(/[^0-9]/g, "");
  return ["QUOTE", route, date].filter(Boolean).join("-") || "QUOTE";
}

function quoteDocumentHtml(q) {
  const ink = "#0f172a";
  const muted = "#64748b";
  const line = "#dbe2ea";
  const soft = "#f8fafc";
  const accent = "#1d4ed8";
  const parsed = quoteFareData(q);
  const fare = parsed.fare;
  const origin = String(q.origin || "—").trim().toUpperCase();
  const destination = String(q.destination || "—").trim().toUpperCase();
  const tripRound = q.trip === "round";
  const tripLabel = tripRound ? "Round trip" : "One-way";
  const dateTxt = fareDate(q.date) || String(q.date || "—");
  const retTxt = tripRound && q.ret ? fareDate(q.ret) || String(q.ret) : "";
  const datesLine = retTxt ? `${dateTxt} – ${retTxt}` : dateTxt;
  const fareAirline = fare ? String(fare.airline || fare.airline_code || "").trim() : "";
  const airline = String(q.airline || fareAirline || "Airline").trim();
  const code = String(q.airline_code || (fare && fare.airline_code) || "").trim().toUpperCase();
  const fareFlights = fare
    ? fareAllSegments(fare)
        .map((s) => s.flight)
        .filter(Boolean)
        .join(" · ")
    : "";
  const flights = String(q.flights || fareFlights || "—").trim();
  const stops = fare ? fareStopsText(fareOverallStops(fare)) : "—";
  const bagLabel = fare ? fareBagLabel(fare.baggage, fareGroups(fare)) : "";
  const baggage = bagLabel ? bagLabel.replace(/^Baggage\s+/i, "") : "—";
  const refundable = fare ? (fare.refundable ? "Yes" : "No") : "—";
  const savedIso = quoteSavedDateIso(q.saved_at);
  const validIso = quoteValidUntilIso(q.saved_at);
  const validityLine = `This quotation is valid for 7 days from the quote date${validIso ? " — until " + dmy(validIso) : ""}.`;
  const detailRow = (label, value) => `<tr>
      <td style="padding:6px 0;border-bottom:1px solid #eef2f7;font-size:12px;color:${muted};">${escapeHtml(label)}</td>
      <td style="padding:6px 0;border-bottom:1px solid #eef2f7;text-align:right;font-size:12.5px;font-weight:700;color:${ink};word-break:break-word;">${escapeHtml(value)}</td>
    </tr>`;
  const noteHtml = q.note
    ? `<div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:10px 12px;background:${soft};"><div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:5px;">Note</div><div style="font-size:12px;line-height:1.55;color:${ink};white-space:pre-line;word-break:break-word;">${escapeHtml(q.note)}</div></div>`
    : "";
  return `<div id="invoicePrint" style="width:100%;max-width:720px;margin:0 auto;background:#ffffff;color:${ink};border:1px solid ${line};border-radius:14px;overflow:hidden;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;box-sizing:border-box;">
    <div style="display:flex;align-items:center;gap:11px;padding:14px 18px;border-bottom:1px solid ${line};">
      <div style="width:44px;height:44px;border-radius:50%;background:${ink};color:#ffffff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;letter-spacing:.5px;flex:0 0 auto;">AB</div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:19px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;line-height:1.1;">AB Travels</div>
        <div style="font-size:11px;color:${muted};margin-top:2px;">Travel Office</div>
      </div>
      <div style="text-align:right;flex:0 0 auto;">
        <div style="font-size:15px;font-weight:800;letter-spacing:1.4px;color:${accent};">QUOTE</div>
        <div style="font-size:11.5px;color:${muted};margin-top:2px;">${escapeHtml(savedIso ? dmy(savedIso) : "")}</div>
      </div>
    </div>
    <div style="padding:14px 18px 18px;">
      <div style="text-align:center;">
        <span style="display:inline-block;background:#eff6ff;border:1.5px dashed ${accent};border-radius:9px;padding:5px 16px;font-weight:800;font-size:18px;letter-spacing:1.6px;color:${accent};">${escapeHtml(origin)} → ${escapeHtml(destination)}</span>
        <div style="font-size:9.5px;font-weight:800;letter-spacing:1.4px;color:${muted};margin-top:4px;">ROUTE</div>
      </div>
      <div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:10px 12px;background:${soft};text-align:center;font-size:13px;font-weight:800;color:${ink};">
        ${escapeHtml(tripLabel)} · ${escapeHtml(datesLine)}
      </div>
      <div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:10px 12px;">
        <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Flight details</div>
        <table style="width:100%;border-collapse:collapse;">
          ${detailRow("Airline", code && code !== airline.toUpperCase() ? `${airline} (${code})` : airline)}
          ${detailRow("Flight numbers", flights)}
          ${detailRow("Trip", tripLabel)}
          ${detailRow("Travel dates", datesLine)}
        </table>
      </div>
      <div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:10px 12px;">
        <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Fare details</div>
        <table style="width:100%;border-collapse:collapse;">
          ${detailRow("Stops", stops)}
          ${detailRow("Baggage", baggage)}
          ${detailRow("Refundable", refundable)}
        </table>
      </div>
      <div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:12px;background:${soft};display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <div style="font-size:10.5px;font-weight:800;letter-spacing:1.4px;color:${muted};text-transform:uppercase;">Price per adult</div>
          <div style="font-size:11px;color:${muted};margin-top:2px;">${escapeHtml(tripLabel)} · 1 adult · PKR</div>
        </div>
        <div style="font-size:22px;font-weight:800;color:${ink};white-space:nowrap;">${escapeHtml(money(q.price))}</div>
      </div>
      ${noteHtml}
      <div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:9px 12px;font-size:11.5px;line-height:1.5;color:${muted};">${escapeHtml(validityLine)}</div>
      <div style="margin-top:12px;padding-top:8px;border-top:1px solid ${line};font-size:10.5px;color:${muted};text-align:center;">AB Travels — thank you for your enquiry.</div>
    </div>
  </div>`;
}

function printQuote(id) {
  const q = quoteById(id);
  if (!q) return;
  printDocument(quoteDocumentHtml(q), quoteFileName(q));
}

function downloadQuotePdf(id) {
  const q = quoteById(id);
  if (!q || quotePdfBusy) return;
  quotePdfBusy = true;
  const btn = els.quoteDocPdfBtn;
  const label = btn ? btn.textContent : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "PDF…";
  }
  const finish = () => {
    quotePdfBusy = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = label || "Download PDF";
    }
  };
  const name = quoteFileName(q) + ".pdf";
  documentPdfBlob(quoteDocumentHtml(q)).then(
    (blob) => {
      savePdfBlob(blob, name);
      finish();
      toast("Quote PDF download ho gayi — " + name);
    },
    () => {
      finish();
      toast("PDF nahi ban saki — internet check karein ya Print / Save as PDF dabayein.");
    }
  );
}

function openQuoteDoc(id) {
  const q = quoteById(id);
  if (!q || !els.quoteDocModal || !els.quoteDocBody) return;
  quoteDocId = q.id;
  if (els.quoteDocTitle) {
    els.quoteDocTitle.textContent = `Quote preview — ${q.origin || ""} → ${q.destination || ""}`;
  }
  els.quoteDocBody.innerHTML = quoteDocumentHtml(q);
  els.quoteDocModal.hidden = false;
  if (els.quoteDocClose) els.quoteDocClose.focus();
}

function closeQuoteDoc() {
  quoteDocId = "";
  if (els.quoteDocModal) els.quoteDocModal.hidden = true;
  if (els.quoteDocBody) els.quoteDocBody.innerHTML = "";
}

/* ================= PRICE TRACKER =================
   Tracker records worker ke /track API par save hote hain (wahi tracker store
   jo Classic app use karti he). Worker ka cron price check karta he aur
   Telegram alert bhejta he — Blood sirf form, list aur actions dikhata he. */
async function trkApi(body, timeoutMs) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(() => {
        try {
          controller.abort();
        } catch (e) {}
      }, timeoutMs || 180000)
    : null;
  try {
    const r = await fetch(MEZAB_WORKER + "/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller ? controller.signal : undefined,
    });
    let j = null;
    try {
      j = await r.json();
    } catch (e) {
      j = null;
    }
    if (!r.ok || (j && j.error)) {
      const err = new Error(j && typeof j.error === "string" ? j.error : "Tracker request fail (HTTP " + r.status + ")");
      if (r.status === 409 && j && j.id) err.dupeId = j.id;
      throw err;
    }
    return j || {};
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function trkEveryLabel(mins) {
  const m = Math.max(1, Math.floor(Number(mins) || trk.def));
  if (m % 60 === 0) return m / 60 + (m === 60 ? " ghanta" : " ghante");
  return m + " min";
}

function trkAgoText(ms) {
  if (!ms) return "kabhi nahi";
  const m = Math.floor((Date.now() - Number(ms)) / 60000);
  if (m < 1) return "abhi";
  if (m < 60) return m + " min pehle";
  const h = Math.floor(m / 60);
  if (h < 24) return h + " ghante pehle";
  return Math.floor(h / 24) + " din pehle";
}

function trkNextText(t) {
  if (t && t.paused) return "paused";
  const every = Math.max(trk.min, Number(t && t.every) || trk.def);
  const last = Number(t && t.lastCheckAt) || 0;
  if (!last) return "abhi";
  const left = Math.round((last + every * 60000 - Date.now()) / 60000);
  if (left <= 0) return "abhi";
  if (left === 1) return "1 min baad";
  if (left < 60) return left + " min baad";
  const hrs = Math.round(left / 60);
  return hrs + (hrs === 1 ? " ghanta baad" : " ghante baad");
}

function trkLocalInput(ms) {
  const d = new Date(Number(ms));
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function trkUntilText(ms) {
  const d = new Date(Number(ms));
  if (!Number.isFinite(d.getTime())) return "";
  const t0 = new Date();
  t0.setHours(0, 0, 0, 0);
  const u0 = new Date(d);
  u0.setHours(0, 0, 0, 0);
  const diff = Math.round((u0.getTime() - t0.getTime()) / 86400000);
  const tm = d.getHours();
  const ap = tm >= 12 ? "pm" : "am";
  let h12 = tm % 12;
  if (h12 === 0) h12 = 12;
  const tstr = h12 + ":" + String(d.getMinutes()).padStart(2, "0") + " " + ap;
  if (diff === 0) return "aaj " + tstr;
  if (diff === 1) return "kal " + tstr;
  return dmy(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`) + " " + tstr;
}

function trkSparkSvg(t) {
  const hist = (Array.isArray(t.history) ? t.history : []).filter((x) => x && Number(x.amount) > 0);
  if (hist.length < 2) return "";
  const vals = hist.slice(-30).map((x) => Number(x.amount));
  const lo = Math.min.apply(null, vals);
  const hi = Math.max.apply(null, vals);
  const span = hi - lo || 1;
  const w = 120;
  const ht = 30;
  const pts = vals
    .map((v, i) => ((i / (vals.length - 1)) * w).toFixed(1) + "," + (ht - ((v - lo) / span) * (ht - 4) - 2).toFixed(1))
    .join(" ");
  const falling = vals[vals.length - 1] <= vals[0];
  const col = falling ? "var(--good)" : "var(--danger)";
  return `<svg class="trk-spark" viewBox="0 0 ${w} ${ht}" width="${w}" height="${ht}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"></polyline></svg>`;
}

function trkCardHtml(t) {
  const id = escapeAttr(t.id || "");
  const last = t.last || null;
  const amt = last ? Number(last.amount) || 0 : 0;
  const hist = (Array.isArray(t.history) ? t.history : []).filter((x) => x && Number(x.amount) > 0);
  const first = hist.length ? Number(hist[0].amount) || 0 : 0;
  const delta = first && amt ? amt - first : 0;
  const pct = first && delta ? Math.abs((delta / first) * 100).toFixed(1) + "%" : "";
  const low = hist.length ? Math.min.apply(null, hist.map((x) => Number(x.amount) || 0)) : 0;
  const target = Number(t.target) || 0;
  const hit = target > 0 && amt > 0 && amt <= target;
  const untilMs = Number(t.until) || 0;
  const endingSoon = untilMs > Date.now() && untilMs - Date.now() < 6 * 3600000;
  const chips = [];
  if (t.flight) chips.push(`<span class="fare-chip">${escapeHtml(String(t.flight).toUpperCase())}</span>`);
  else if (last && last.flight) chips.push(`<span class="fare-chip">${escapeHtml(String(last.flight).toUpperCase())}</span>`);
  chips.push(`<span class="fare-chip">har ${escapeHtml(trkEveryLabel(Math.max(trk.min, Number(t.every) || trk.def)))}</span>`);
  if (target > 0) chips.push(`<span class="fare-chip${hit ? " ok" : ""}">Target ${escapeHtml(money(target))}${hit ? " ✓" : ""}</span>`);
  if (untilMs > Date.now()) chips.push(`<span class="fare-chip${endingSoon ? " warn" : ""}">${escapeHtml(trkUntilText(untilMs))} tak</span>`);
  if (low > 0 && low < amt) chips.push(`<span class="fare-chip">low ${escapeHtml(money(low))}</span>`);
  if (t.paused) chips.push('<span class="fare-chip warn">paused</span>');
  const dates = dmy(t.departure) + (t.trip_type === "round" && t.return_date ? " ↔ " + dmy(t.return_date) : "");
  const checkBusy = trk.checkId === t.id;
  return `<article class="trk-card${t.paused ? " paused" : ""}${endingSoon ? " expiring" : ""}">
    <div class="trk-head">
      <div class="trk-main">
        <div class="trk-route"><strong>${escapeHtml(t.origin || "—")}</strong> → <strong>${escapeHtml(t.destination || "—")}</strong></div>
        <div class="trk-date">${escapeHtml(t.trip_type === "round" ? "Round trip" : "One-way")} · ${escapeHtml(dates)}</div>
        <div class="trk-chips">${chips.join("")}</div>
      </div>
      <div class="trk-price">
        <b>${amt > 0 ? escapeHtml(money(amt)) : "—"}</b>
        ${delta ? `<span class="trk-delta ${delta < 0 ? "down" : "up"}">${delta < 0 ? "▼" : "▲"} ${escapeHtml(pct)}</span>` : ""}
      </div>
    </div>
    ${t.lastError ? `<div class="trk-err">⚠ ${escapeHtml(String(t.lastError).slice(0, 140))}</div>` : ""}
    <div class="trk-foot">
      <span>Check: <span data-trk-ago="${id}">${escapeHtml(trkAgoText(t.lastCheckDoneAt || t.lastCheckAt))}</span> · agla check: <span data-trk-next="${id}">${escapeHtml(trkNextText(t))}</span></span>
      ${trkSparkSvg(t)}
    </div>
    <div class="trk-actions">
      <button type="button" class="btn small" data-trk-check="${id}"${checkBusy ? " disabled" : ""}>${checkBusy ? "Checking…" : "↻ Check now"}</button>
      <button type="button" class="btn small" data-trk-edit="${id}">Edit</button>
      <button type="button" class="btn small" data-trk-pause="${id}">${t.paused ? "Resume" : "Pause"}</button>
      <button type="button" class="btn small danger" data-trk-del="${id}">Stop</button>
    </div>
  </article>`;
}

function renderTrackerFormStatus() {
  if (!els.trkFormStatus) return;
  let text = "";
  let bad = false;
  let busy = false;
  if (trk.formErr) {
    text = trk.formErr;
    bad = true;
  } else if (trk.saving) {
    text = "Meezab se pehla price check ho raha he… (30–60 second lag sakte hain)";
    busy = true;
  }
  els.trkFormStatus.textContent = text;
  els.trkFormStatus.classList.toggle("bad", bad);
  els.trkFormStatus.classList.toggle("busy", busy);
}

function renderTrackerStatus() {
  if (!els.trkStatus) return;
  let text = "";
  let bad = false;
  let busy = false;
  if (trk.err) {
    text = "⚠ " + trk.err;
    bad = true;
  } else if (trk.checkId) {
    text = "Price check chal raha he… (30–60 second lag sakte hain)";
    busy = true;
  } else if (trk.busy && !trk.list.length) {
    text = "Tracked routes load ho rahe hain…";
    busy = true;
  }
  els.trkStatus.textContent = text;
  els.trkStatus.classList.toggle("bad", bad);
  els.trkStatus.classList.toggle("busy", busy);
}

function renderTrackerList() {
  if (!els.trkList) return;
  if (els.trkCount) els.trkCount.textContent = trk.list.length ? `${trk.list.length}${trk.max ? " / " + trk.max : ""}` : "";
  if (!trk.list.length) {
    els.trkList.innerHTML = trk.busy
      ? `<div class="empty">Tracked routes load ho rahe hain…</div>`
      : `<div class="empty"><strong>Abhi koi route track nahi ho raha.</strong><br>Upar form se route add karein — ya Fares tab mein kisi fare par <b>Track price</b> dabayein.</div>`;
    return;
  }
  els.trkList.innerHTML = trk.list.map(trkCardHtml).join("");
}

function renderTrackerForm() {
  if (els.trkFormTitle) els.trkFormTitle.textContent = trk.editId ? "Tracker edit" : "New tracker";
  if (els.trkSaveBtn) {
    els.trkSaveBtn.textContent = trk.saving ? "Save ho raha he…" : trk.editId ? "Save changes" : "Start tracking";
    els.trkSaveBtn.disabled = trk.saving;
  }
  if (els.trkCancelEdit) els.trkCancelEdit.hidden = !trk.editId || trk.saving;
  updateTrackerUntilWrap();
  updateTrackerPlan();
  renderTrackerFormStatus();
}

function renderTracker() {
  if (els.trkBudget) {
    els.trkBudget.textContent =
      trk.budget && trk.budget.left != null
        ? `Aaj ki Meezab searches: ${trk.budget.used} / ${trk.budget.cap} — bache ${trk.budget.left}.`
        : "";
  }
  renderTrackerForm();
  renderTrackerList();
  renderTrackerStatus();
}

function updateTrackerUntilWrap() {
  if (els.trkUntilDateWrap) els.trkUntilDateWrap.hidden = !els.trkUntil || els.trkUntil.value !== "date";
}

function updateTrackerPlan() {
  if (!els.trkPlanHint) return;
  const every = Math.max(trk.min || 5, Number(els.trkEvery && els.trkEvery.value) || trk.def || 5);
  const perDay = Math.round(1440 / every);
  let s = `Har ${trkEveryLabel(every)} = din mein ~${perDay} checks`;
  const untilSel = els.trkUntil ? els.trkUntil.value : "";
  let end = 0;
  if (untilSel === "1") end = Date.now() + 86400000;
  else if (untilSel === "date") {
    const raw = (els.trkUntilDate && els.trkUntilDate.value) || "";
    const ms = raw ? Date.parse(raw) : NaN;
    if (Number.isFinite(ms)) end = ms;
  }
  if (end > Date.now()) {
    const total = Math.max(1, Math.round((end - Date.now()) / (every * 60000)));
    s += ` · ${trkUntilText(end)} tak (~${total} checks)`;
  } else {
    s += " · jab tak aap band na karein";
  }
  els.trkPlanHint.textContent = s + ".";
}

function syncTrackerTrip() {
  const round = !!(els.trkTrip && els.trkTrip.value === "round");
  if (!els.trkRet) return;
  els.trkRet.disabled = !round;
  if (!round) els.trkRet.value = "";
  if (round && els.trkDate && els.trkDate.value) els.trkRet.min = els.trkDate.value;
}

function resetTrackerForm() {
  if (!els.trkForm) return;
  trk.editId = "";
  trk.prefill = null;
  trk.formErr = "";
  els.trkForm.reset();
  if (els.trkDate) {
    els.trkDate.value = today();
    els.trkDate.min = today();
  }
  if (els.trkRet) {
    els.trkRet.disabled = true;
    els.trkRet.min = today();
  }
  if (els.trkEvery) els.trkEvery.value = String(trk.def || 5);
  syncTrackerTrip();
  updateTrackerUntilWrap();
  renderTrackerForm();
}

function fillTrackerForm(t) {
  if (!t || !els.trkForm) return;
  trk.editId = t.id || "";
  trk.formErr = "";
  trk.prefill = { flight: String(t.flight || "").toUpperCase(), dep: String(t.flight_departure || ""), arr: String(t.flight_arrival || "") };
  if (els.trkFrom) els.trkFrom.value = t.origin || "";
  if (els.trkTo) els.trkTo.value = t.destination || "";
  if (els.trkDate) {
    els.trkDate.value = t.departure || today();
    els.trkDate.min = today();
  }
  if (els.trkTrip) els.trkTrip.value = t.trip_type === "round" ? "round" : "oneway";
  syncTrackerTrip();
  if (els.trkRet && t.trip_type === "round") els.trkRet.value = t.return_date || "";
  if (els.trkFlight) els.trkFlight.value = String(t.flight || "").toUpperCase();
  if (els.trkTarget) els.trkTarget.value = Number(t.target) > 0 ? String(t.target) : "";
  if (els.trkEvery) {
    const every = Math.max(trk.min || 5, Number(t.every) || trk.def || 5);
    els.trkEvery.value = String(every);
    if (els.trkEvery.value !== String(every)) els.trkEvery.value = String(trk.def || 5);
  }
  if (els.trkUntil) {
    const untilMs = Number(t.until) || 0;
    if (untilMs > Date.now()) {
      els.trkUntil.value = "date";
      if (els.trkUntilDate) els.trkUntilDate.value = trkLocalInput(untilMs);
    } else {
      els.trkUntil.value = "";
      if (els.trkUntilDate) els.trkUntilDate.value = "";
    }
  }
  updateTrackerUntilWrap();
  renderTrackerForm();
  const card = document.getElementById("trackerCard");
  if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "start" });
}

function trackerFormRead() {
  const origin = String((els.trkFrom && els.trkFrom.value) || "").trim().toUpperCase();
  const destination = String((els.trkTo && els.trkTo.value) || "").trim().toUpperCase();
  const departure = (els.trkDate && els.trkDate.value) || "";
  const trip = els.trkTrip && els.trkTrip.value === "round" ? "round" : "oneway";
  const return_date = trip === "round" ? (els.trkRet && els.trkRet.value) || "" : "";
  const flight = String((els.trkFlight && els.trkFlight.value) || "").toUpperCase().replace(/\s+/g, "");
  const target = Math.max(0, Math.round(Number(els.trkTarget && els.trkTarget.value) || 0));
  const every = Math.max(trk.min || 5, Number(els.trkEvery && els.trkEvery.value) || trk.def || 5);
  const untilSel = (els.trkUntil && els.trkUntil.value) || "";
  let until = 0;
  if (untilSel === "1") until = Date.now() + 86400000;
  else if (untilSel === "date") {
    const raw = (els.trkUntilDate && els.trkUntilDate.value) || "";
    const ms = raw ? Date.parse(raw) : NaN;
    if (Number.isFinite(ms)) until = ms;
  }
  const pf = trk.prefill && trk.prefill.flight && trk.prefill.flight === flight ? trk.prefill : null;
  return {
    id: trk.editId || "",
    origin,
    destination,
    departure,
    trip_type: trip,
    return_date,
    flight,
    flight_departure: pf ? pf.dep : "",
    flight_arrival: pf ? pf.arr : "",
    target,
    every,
    until,
    adults: 1,
    children: 0,
    infants_on_lap: 0,
    infants_in_seat: 0,
    cabin_class: "economy",
    tax_per_person: 0,
  };
}

function trackerFormError(body) {
  if (!/^[A-Z]{3}$/.test(body.origin) || !/^[A-Z]{3}$/.test(body.destination)) {
    return "From aur To ke 3-letter IATA codes likhein (misal KHI aur DXB).";
  }
  if (body.origin === body.destination) return "From aur To alag hone chahiye.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.departure)) return "Departure date chunein.";
  if (body.departure < today()) return "Departure date aaj ya us ke baad ki chunein.";
  if (body.trip_type === "round") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.return_date)) return "Round trip ke liye return date chunein.";
    if (body.return_date < body.departure) return "Return date departure se pehle nahi ho sakti.";
  }
  if (body.until && body.until <= Date.now()) return "Tracking ka waqt guzar chuka he — naya waqt chunein.";
  return "";
}

function loadTrackers(force) {
  if (trk.busy) return;
  if (!force && trk.ready && Date.now() - trk.at < 15000) return;
  trk.busy = true;
  trk.err = "";
  renderTrackerList();
  renderTrackerStatus();
  trkApi({ action: "list" }, 25000)
    .then((j) => {
      trk.busy = false;
      if (Array.isArray(j.trackers)) trk.list = j.trackers.slice();
      if (j.budget) trk.budget = j.budget;
      if (j.every_default) trk.def = Number(j.every_default) || 5;
      if (j.every_min) trk.min = Number(j.every_min) || 5;
      if (j.max) trk.max = Number(j.max) || 12;
      trk.ready = true;
      trk.at = Date.now();
      if (trk.editId && !trk.list.some((t) => t && t.id === trk.editId)) {
        trk.editId = "";
        trk.prefill = null;
        renderTrackerForm();
      }
      renderTracker();
    })
    .catch((e) => {
      trk.busy = false;
      trk.ready = true;
      trk.at = Date.now();
      trk.err = e && e.name === "AbortError" ? "Tracker load hone mein waqt zyada laga — dobara try karein." : String((e && e.message) || e);
      renderTrackerList();
      renderTrackerStatus();
    });
}

function submitTracker(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  if (trk.saving) return;
  trk.formErr = "";
  const body = trackerFormRead();
  if (els.trkUntil && els.trkUntil.value === "date" && !body.until) {
    trk.formErr = "Kab tak ke liye date aur time chunein.";
    renderTrackerFormStatus();
    return;
  }
  const err = trackerFormError(body);
  if (err) {
    trk.formErr = err;
    renderTrackerFormStatus();
    return;
  }
  trk.saving = true;
  trk.err = "";
  renderTrackerForm();
  trkApi({ action: "save", tracker: body, check: true }, 200000)
    .then((j) => {
      trk.saving = false;
      const t = j && j.tracker;
      if (t && t.id) {
        const idx = trk.list.findIndex((x) => x && x.id === t.id);
        if (idx >= 0) trk.list[idx] = t;
        else trk.list.push(t);
      }
      trk.ready = true;
      resetTrackerForm();
      renderTracker();
      toast(t && j.checked ? "Tracker start ho gaya — pehla price aa gaya." : "Tracker save ho gaya.");
      loadTrackers(true);
    })
    .catch((e) => {
      trk.saving = false;
      const msg =
        e && e.name === "AbortError"
          ? "Meezab ne waqt par jawab nahi diya — Tracker tab se Refresh dabayein."
          : String((e && e.message) || e);
      trk.formErr = msg;
      renderTrackerForm();
      toast("Tracker save nahi hua — " + msg);
      if (e && e.dupeId) loadTrackers(true);
    });
}

function trackerCheck(id) {
  if (trk.checkId) return;
  trk.checkId = id;
  trk.err = "";
  trk.formErr = "";
  renderTrackerFormStatus();
  renderTrackerList();
  renderTrackerStatus();
  trkApi({ action: "check", id, tax_per_person: 0 }, 200000)
    .then((j) => {
      trk.checkId = "";
      const t = j && j.tracker;
      if (t && t.id) {
        const idx = trk.list.findIndex((x) => x && x.id === t.id);
        if (idx >= 0) trk.list[idx] = t;
      }
      trk.at = Date.now();
      renderTracker();
      const n = j && j.notify;
      let msg = "Price check ho gaya.";
      if (n && Number(n.failed) > 0) msg += ` Telegram: ${Number(n.sent) || 0} chat ko gaya, ${n.failed} tak nahi pohncha.`;
      else if (n && Number(n.sent) > 0) msg += " Price Telegram par bhi bhej diya.";
      toast(msg);
    })
    .catch((e) => {
      trk.checkId = "";
      const msg =
        e && e.name === "AbortError"
          ? "Meezab ne waqt par jawab nahi diya — dobara try karein."
          : String((e && e.message) || e);
      renderTrackerList();
      renderTrackerStatus();
      toast("Check fail: " + msg);
      trk.at = 0;
      loadTrackers(true);
    });
}

function trackerTogglePause(id) {
  const t = trk.list.find((x) => x && x.id === id);
  if (!t) return;
  const next = !t.paused;
  trkApi({ action: "pause", id, paused: next }, 25000)
    .then((j) => {
      const nt = j && j.tracker;
      if (nt && nt.id) {
        const idx = trk.list.findIndex((x) => x && x.id === nt.id);
        if (idx >= 0) trk.list[idx] = nt;
      } else {
        t.paused = next;
      }
      renderTracker();
      toast(next ? "Tracker pause ho gaya." : "Tracker resume ho gaya.");
    })
    .catch((e) => toast("Pause apply nahi hua: " + String((e && e.message) || e)));
}

function trackerRemove(id) {
  const t = trk.list.find((x) => x && x.id === id);
  if (!t) return;
  if (
    !window.confirm(
      `Stop tracking?\n\n${t.origin} → ${t.destination} — ${dmy(t.departure)}${t.trip_type === "round" && t.return_date ? " ↔ " + dmy(t.return_date) : ""}`
    )
  ) {
    return;
  }
  trkApi({ action: "remove", id }, 25000)
    .then(() => {
      trk.list = trk.list.filter((x) => !(x && x.id === id));
      if (trk.editId === id) resetTrackerForm();
      renderTracker();
      toast("Tracker band ho gaya.");
    })
    .catch((e) => toast("Tracker band nahi hua: " + String((e && e.message) || e)));
}

function onTrackerListClick(ev) {
  const check = ev.target.closest("[data-trk-check]");
  if (check) return trackerCheck(check.getAttribute("data-trk-check"));
  const edit = ev.target.closest("[data-trk-edit]");
  if (edit) {
    const t = trk.list.find((x) => x && x.id === edit.getAttribute("data-trk-edit"));
    if (t) fillTrackerForm(t);
    return;
  }
  const pause = ev.target.closest("[data-trk-pause]");
  if (pause) return trackerTogglePause(pause.getAttribute("data-trk-pause"));
  const del = ev.target.closest("[data-trk-del]");
  if (del) return trackerRemove(del.getAttribute("data-trk-del"));
}

function trackerLiveTick() {
  if (activeScreen !== "tracker") return;
  trk.list.forEach((t) => {
    if (!t || !t.id) return;
    const a = document.querySelector(`[data-trk-ago="${t.id}"]`);
    if (a) a.textContent = trkAgoText(t.lastCheckDoneAt || t.lastCheckAt);
    const n = document.querySelector(`[data-trk-next="${t.id}"]`);
    if (n) n.textContent = trkNextText(t);
  });
  loadTrackers(false);
}

function startTrackFromFare(idx) {
  const list = fareView();
  const f = list[Number(idx)];
  if (!f) return;
  const info = fareInfo || {};
  const segs = fareAllSegments(f);
  const first = segs[0] || {};
  const lastSeg = segs[segs.length - 1] || {};
  const origin = String(info.origin || f.from || first.from || "").toUpperCase();
  const destination = String(info.destination || f.to || lastSeg.to || "").toUpperCase();
  const trip = f.trip_type === "round" || info.trip === "round" ? "round" : "oneway";
  resetTrackerForm();
  if (els.trkFrom) els.trkFrom.value = origin;
  if (els.trkTo) els.trkTo.value = destination;
  if (els.trkDate) {
    const dep = /^\d{4}-\d{2}-\d{2}$/.test(String(info.date || "")) ? info.date : today();
    els.trkDate.value = dep < today() ? today() : dep;
    els.trkDate.min = today();
  }
  if (els.trkTrip) els.trkTrip.value = trip;
  syncTrackerTrip();
  if (els.trkRet && trip === "round" && info.ret) els.trkRet.value = info.ret;
  if (els.trkFlight) els.trkFlight.value = String(first.flight || "").toUpperCase();
  if (els.trkTarget) els.trkTarget.value = "";
  trk.prefill = { flight: String(first.flight || "").toUpperCase(), dep: String(first.departure || ""), arr: String(lastSeg.arrival || "") };
  setScreen("tracker");
  renderTrackerForm();
  renderTrackerStatus();
  const card = document.getElementById("trackerCard");
  if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "start" });
  toast("Fare tracker form mein bhar diya — Start tracking dabayein.");
}

function receiptById(id) {
  return (state.payments || []).find((x) => x.id === id) || null;
}

function receiptFileName(p) {
  const id = String((p && p.id) || "receipt")
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");
  return "RECEIPT-" + (id || "RECEIPT");
}

function receiptDocumentHtml(p, saleOverride, paidOverride) {
  const ink = "#0f172a";
  const muted = "#64748b";
  const line = "#dbe2ea";
  const soft = "#f8fafc";
  const accent = "#1d4ed8";
  const sale = saleOverride !== undefined ? saleOverride : (state.sales || []).find((s) => s.id === p.ref) || null;
  const paid = paidOverride !== undefined ? paidOverride : sale ? paidForSale(sale.id) : 0;
  const remaining = sale ? Math.max(0, (Number(sale.sale) || 0) - paid) : null;
  const rid = String(p.id || "—").trim().toUpperCase();
  const client = String(p.client || (sale && sale.client) || "").trim();
  const dateTxt = p.date ? dmy(p.date) : "";
  const method = String(p.method || "Cash").trim();
  const note = String(p.note || "").trim();
  const saleRef = sale ? `Sale #${sale.id}${sale.detail ? " — " + sale.detail : ""}` : p.ref ? `Sale #${p.ref}` : "—";
  const detailRow = (label, value) => `<tr>
      <td style="padding:6px 0;border-bottom:1px solid #eef2f7;font-size:12px;color:${muted};">${escapeHtml(label)}</td>
      <td style="padding:6px 0;border-bottom:1px solid #eef2f7;text-align:right;font-size:12.5px;font-weight:700;color:${ink};word-break:break-word;">${escapeHtml(value)}</td>
    </tr>`;
  return `<div id="invoicePrint" style="width:100%;max-width:720px;margin:0 auto;background:#ffffff;color:${ink};border:1px solid ${line};border-radius:14px;overflow:hidden;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;box-sizing:border-box;">
    <div style="display:flex;align-items:center;gap:11px;padding:14px 18px;border-bottom:1px solid ${line};">
      <div style="width:44px;height:44px;border-radius:50%;background:${ink};color:#ffffff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;letter-spacing:.5px;flex:0 0 auto;">AB</div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:19px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;line-height:1.1;">AB Travels</div>
        <div style="font-size:11px;color:${muted};margin-top:2px;">Travel Office</div>
      </div>
      <div style="text-align:right;flex:0 0 auto;">
        <div style="font-size:15px;font-weight:800;letter-spacing:1.4px;color:${accent};">RECEIPT</div>
        <div style="font-size:11.5px;color:${muted};margin-top:2px;">${escapeHtml(dateTxt)}</div>
      </div>
    </div>
    <div style="padding:14px 18px 18px;">
      <div style="text-align:center;">
        <span style="display:inline-block;background:#eff6ff;border:1.5px dashed ${accent};border-radius:9px;padding:5px 16px;font-weight:800;font-size:18px;letter-spacing:1.6px;color:${accent};">#${escapeHtml(rid)}</span>
        <div style="font-size:9.5px;font-weight:800;letter-spacing:1.4px;color:${muted};margin-top:4px;">RECEIPT NUMBER</div>
      </div>
      <div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:10px 12px;">
        <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Payment details</div>
        <table style="width:100%;border-collapse:collapse;">
          ${detailRow("Receipt number", "#" + rid)}
          ${detailRow("Date", dateTxt || "—")}
          ${detailRow("Client", client || "—")}
          ${detailRow("Sale reference", saleRef)}
          ${detailRow("Payment method", method)}
          ${detailRow("Note", note || "—")}
        </table>
      </div>
      <div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:12px;background:${soft};display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <div style="font-size:10.5px;font-weight:800;letter-spacing:1.4px;color:${muted};text-transform:uppercase;">Amount received</div>
          <div style="font-size:11px;color:${muted};margin-top:2px;">${escapeHtml(method)} · PKR</div>
        </div>
        <div style="font-size:22px;font-weight:800;color:${ink};white-space:nowrap;">${escapeHtml(money(p.amount))}</div>
      </div>
      <div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:10px 12px;background:${soft};display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <div style="font-size:10.5px;font-weight:800;letter-spacing:1.4px;color:${muted};text-transform:uppercase;">Remaining sale balance</div>
          <div style="font-size:11px;color:${muted};margin-top:2px;">${sale ? `Sale #${escapeHtml(sale.id)} — total ${escapeHtml(money(sale.sale))}` : "Sale record nahi mila"}</div>
        </div>
        <div style="font-size:18px;font-weight:800;color:${ink};white-space:nowrap;">${remaining == null ? "—" : escapeHtml(money(remaining))}</div>
      </div>
      <div style="margin-top:12px;padding-top:8px;border-top:1px solid ${line};font-size:10.5px;color:${muted};text-align:center;">AB Travels — thank you for your payment.</div>
    </div>
  </div>`;
}

function printReceipt(id) {
  const p = receiptById(id);
  if (!p) return;
  printDocument(receiptDocumentHtml(p), receiptFileName(p));
}

function downloadReceiptPdf(id) {
  const p = receiptById(id);
  if (!p || receiptPdfBusy) return;
  receiptPdfBusy = true;
  const btn = els.receiptDocPdfBtn;
  const label = btn ? btn.textContent : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "PDF…";
  }
  const finish = () => {
    receiptPdfBusy = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = label || "Download PDF";
    }
  };
  const name = receiptFileName(p) + ".pdf";
  documentPdfBlob(receiptDocumentHtml(p)).then(
    (blob) => {
      savePdfBlob(blob, name);
      finish();
      toast("Receipt PDF download ho gayi — " + name);
    },
    () => {
      finish();
      toast("PDF nahi ban saki — internet check karein ya Print / Save as PDF dabayein.");
    }
  );
}

function openReceiptDoc(id) {
  const p = receiptById(id);
  if (!p || !els.receiptDocModal || !els.receiptDocBody) return;
  receiptDocId = p.id;
  if (els.receiptDocTitle) {
    els.receiptDocTitle.textContent = `Receipt #${p.id}${p.client ? " — " + p.client : ""}`;
  }
  els.receiptDocBody.innerHTML = receiptDocumentHtml(p);
  els.receiptDocModal.hidden = false;
  if (els.receiptDocClose) els.receiptDocClose.focus();
}

function closeReceiptDoc() {
  receiptDocId = "";
  if (els.receiptDocModal) els.receiptDocModal.hidden = true;
  if (els.receiptDocBody) els.receiptDocBody.innerHTML = "";
}

function statementFileName(name) {
  const nm =
    String(name || "client")
      .toUpperCase()
      .replace(/[\\/:*?"<>|]+/g, "")
      .trim()
      .replace(/\s+/g, "-") || "CLIENT";
  return "STATEMENT-" + nm;
}

function statementDocumentHtml(name) {
  const st = statementData(name);
  const ink = "#0f172a";
  const muted = "#64748b";
  const line = "#dbe2ea";
  const soft = "#f8fafc";
  const accent = "#1d4ed8";
  const c = st.client || {};
  const clientName = String(c.name || st.name || "Client").trim().toUpperCase();
  const infoRow = (label, value) =>
    value
      ? `<tr><td style="padding:5px 0;font-size:12px;color:${muted};">${escapeHtml(label)}</td><td style="padding:5px 0;text-align:right;font-size:12.5px;font-weight:700;color:${ink};word-break:break-word;">${escapeHtml(value)}</td></tr>`
      : "";
  const td = (value, align, strong) =>
    `<td style="padding:6px;border-bottom:1px solid #eef2f7;text-align:${align};font-size:11.5px;color:${ink};${strong ? "font-weight:800;" : ""}${align === "right" ? "white-space:nowrap;" : "word-break:break-word;"}">${escapeHtml(value)}</td>`;
  const ledgerRows = st.rows.length
    ? st.rows
        .map(
          (e) =>
            `<tr>${td(dmy(e.date) || "—", "left")}${td(e.desc, "left")}${td(e.debit ? money(e.debit) : "", "right")}${td(e.credit ? money(e.credit) : "", "right")}${td(money(e.balance), "right", true)}</tr>`
        )
        .join("")
    : `<tr><td colspan="5" style="padding:12px;text-align:center;font-size:11.5px;color:${muted};">No sales or receipts for this client yet.</td></tr>`;
  const summaryRow = (label, value, strong) => `<tr>
      <td style="padding:6px 0;border-bottom:1px solid #eef2f7;font-size:12px;color:${strong ? ink : muted};${strong ? "font-weight:800;" : ""}">${escapeHtml(label)}</td>
      <td style="padding:6px 0;border-bottom:1px solid #eef2f7;text-align:right;font-size:12.5px;color:${ink};${strong ? "font-weight:800;" : "font-weight:700;"}white-space:nowrap;">${escapeHtml(money(value))}</td>
    </tr>`;
  return `<div id="invoicePrint" style="width:100%;max-width:720px;margin:0 auto;background:#ffffff;color:${ink};border:1px solid ${line};border-radius:14px;overflow:hidden;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;box-sizing:border-box;">
    <div style="display:flex;align-items:center;gap:11px;padding:14px 18px;border-bottom:1px solid ${line};">
      <div style="width:44px;height:44px;border-radius:50%;background:${ink};color:#ffffff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;letter-spacing:.5px;flex:0 0 auto;">AB</div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:19px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;line-height:1.1;">AB Travels</div>
        <div style="font-size:11px;color:${muted};margin-top:2px;">Travel Office</div>
      </div>
      <div style="text-align:right;flex:0 0 auto;">
        <div style="font-size:14px;font-weight:800;letter-spacing:1.2px;color:${accent};">ACCOUNT STATEMENT</div>
        <div style="font-size:11.5px;color:${muted};margin-top:2px;">${escapeHtml(dmy(today()))}</div>
      </div>
    </div>
    <div style="padding:14px 18px 18px;">
      <div style="text-align:center;">
        <span style="display:inline-block;background:#eff6ff;border:1.5px dashed ${accent};border-radius:9px;padding:5px 16px;font-weight:800;font-size:18px;letter-spacing:1.6px;color:${accent};word-break:break-word;">${escapeHtml(clientName)}</span>
        <div style="font-size:9.5px;font-weight:800;letter-spacing:1.4px;color:${muted};margin-top:4px;">CLIENT</div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
        <div style="flex:1 1 220px;border:1px solid ${line};border-radius:10px;padding:10px 12px;">
          <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Client details</div>
          <table style="width:100%;border-collapse:collapse;">
            ${infoRow("Name", clientName)}
            ${infoRow("Phone", c.phone || "")}
            ${infoRow("NIC", c.nic || "")}
            ${infoRow("Passport", c.passport || "")}
          </table>
        </div>
        <div style="flex:1 1 220px;border:1px solid ${line};border-radius:10px;padding:10px 12px;">
          <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Account summary</div>
          <table style="width:100%;border-collapse:collapse;">
            ${summaryRow("Total sale", st.totalSale, false)}
            ${summaryRow("Received", st.totalReceived, false)}
            ${summaryRow("Pending", st.pending, true)}
          </table>
        </div>
      </div>
      <div style="margin-top:12px;">
        <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Ledger</div>
        <div style="border:1px solid ${line};border-radius:10px;padding:6px 10px;overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;">
            <thead><tr>
              <th style="text-align:left;padding:5px 6px;font-size:9.5px;font-weight:800;letter-spacing:.6px;color:${muted};text-transform:uppercase;">Date</th>
              <th style="text-align:left;padding:5px 6px;font-size:9.5px;font-weight:800;letter-spacing:.6px;color:${muted};text-transform:uppercase;">Detail</th>
              <th style="text-align:right;padding:5px 6px;font-size:9.5px;font-weight:800;letter-spacing:.6px;color:${muted};text-transform:uppercase;">Debit</th>
              <th style="text-align:right;padding:5px 6px;font-size:9.5px;font-weight:800;letter-spacing:.6px;color:${muted};text-transform:uppercase;">Credit</th>
              <th style="text-align:right;padding:5px 6px;font-size:9.5px;font-weight:800;letter-spacing:.6px;color:${muted};text-transform:uppercase;">Balance</th>
            </tr></thead>
            <tbody>${ledgerRows}</tbody>
          </table>
        </div>
      </div>
      <div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:10px 12px;background:${soft};display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <div style="font-size:10.5px;font-weight:800;letter-spacing:1.4px;color:${muted};text-transform:uppercase;">${st.pending > 0 ? "Balance due" : "Account balanced"}</div>
          <div style="font-size:11px;color:${muted};margin-top:2px;">Debit = sale · Credit = receipt · Balance = remaining</div>
        </div>
        <div style="font-size:20px;font-weight:800;color:${ink};white-space:nowrap;">${escapeHtml(money(st.pending))}</div>
      </div>
      <div style="margin-top:12px;padding-top:8px;border-top:1px solid ${line};font-size:10.5px;color:${muted};text-align:center;">AB Travels — account statement.</div>
    </div>
  </div>`;
}

function printStatement(name) {
  if (!name) return;
  printDocument(statementDocumentHtml(name), statementFileName(name));
}

function openStmtDoc(name) {
  if (!name || !els.stmtDocModal || !els.stmtDocBody) return;
  const st = statementData(name);
  if (!st.rows.length) return toast("Is client ka koi sale ya receipt nahi — statement khali he.");
  stmtDocName = name;
  if (els.stmtDocTitle) els.stmtDocTitle.textContent = `Statement preview — ${name}`;
  els.stmtDocBody.innerHTML = statementDocumentHtml(name);
  els.stmtDocModal.hidden = false;
  if (els.stmtDocClose) els.stmtDocClose.focus();
}

function closeStmtDoc() {
  stmtDocName = "";
  if (els.stmtDocModal) els.stmtDocModal.hidden = true;
  if (els.stmtDocBody) els.stmtDocBody.innerHTML = "";
}

function downloadStatementPdf(name) {
  if (!name || stmtPdfBusy) return;
  stmtPdfBusy = true;
  const btn = els.stmtDocPdfBtn;
  const label = btn ? btn.textContent : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "PDF…";
  }
  const finish = () => {
    stmtPdfBusy = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = label || "Download PDF";
    }
  };
  const fileName = statementFileName(name) + ".pdf";
  documentPdfBlob(statementDocumentHtml(name)).then(
    (blob) => {
      savePdfBlob(blob, fileName);
      finish();
      toast("Statement PDF download ho gayi — " + fileName);
    },
    () => {
      finish();
      toast("PDF nahi ban saki — internet check karein ya Print / Save as PDF dabayein.");
    }
  );
}

function invoiceSummary(d) {
  if (d.mode === "umrah") {
    const parts = [];
    const hotel = String(d.uHotel || "").trim();
    if (hotel) parts.push(hotel);
    const nights = Number(d.uNights) || 0;
    if (nights > 0) parts.push(`${nights} night${nights === 1 ? "" : "s"}`);
    const bed = String(d.uBed || "").trim();
    if (bed) parts.push(bed);
    parts.push(`${Math.max(1, Number(d.uPax) || 1)} pax`);
    return parts.join(" · ");
  }
  const pnr = String(d.pnr || "").trim().toUpperCase();
  const leg = (Array.isArray(d.legs) ? d.legs : []).find((l) => l && (l.from || l.to)) || {};
  const route = [String(leg.from || "").trim().toUpperCase(), String(leg.to || "").trim().toUpperCase()]
    .filter(Boolean)
    .join(" → ");
  return [pnr ? `PNR ${pnr}` : "", route].filter(Boolean).join(" · ");
}

function savedInvoiceById(id) {
  return (state.invoices || []).find((x) => x.id === id) || null;
}

function savedInvoiceData(inv) {
  let d = null;
  try {
    d = JSON.parse(String((inv && inv.data_json) || ""));
  } catch (e) {
    d = null;
  }
  if (!d || typeof d !== "object" || Array.isArray(d)) d = {};
  const mode = d.mode === "umrah" || (inv && inv.mode === "umrah") ? "umrah" : "ticket";
  const name = String(d.name || (inv && inv.name) || "");
  const nic = String(d.nic || "");
  const passengers =
    Array.isArray(d.passengers) && d.passengers.length
      ? d.passengers.map((p) => ({ name: String((p && p.name) || ""), nic: String((p && p.nic) || "") }))
      : [{ name, nic }];
  const legs = (Array.isArray(d.legs) ? d.legs : []).map((l) => ({
    from: String((l && l.from) || ""),
    to: String((l && l.to) || ""),
    airline: String((l && l.airline) || ""),
    flightNo: String((l && l.flightNo) || ""),
    date: String((l && l.date) || ""),
    time: String((l && l.time) || ""),
  }));
  return {
    mode,
    date: String(d.date || (inv && inv.date) || ""),
    pnr: String(d.pnr || ""),
    name,
    phone: String(d.phone || ""),
    nic,
    passengers,
    legs,
    base: Number(d.base) || 0,
    tax: Number(d.tax) || 0,
    other: Number(d.other) || 0,
    discount: Number(d.discount) || 0,
    total: Number(d.total != null ? d.total : inv && inv.total) || 0,
    paid: Number(d.paid) || 0,
    balance: Number(d.balance != null ? d.balance : inv && inv.balance) || 0,
    hand: Number(d.hand) || 0,
    bag: Number(d.bag) || 0,
    notes: String(d.notes || ""),
    uHotel: String(d.uHotel || ""),
    uNights: Number(d.uNights) || 0,
    uBed: String(d.uBed || ""),
    uShuttle: !!d.uShuttle,
    uZiyarat: !!d.uZiyarat,
    uPrice: Number(d.uPrice) || 0,
    uChild: Number(d.uChild) || 0,
    uPax: Math.max(1, Number(d.uPax) || 1),
  };
}

function savedInvoiceCardHtml(inv) {
  const isUmrah = inv.mode === "umrah";
  const total = Number(inv.total) || 0;
  const balance = Number(inv.balance) || 0;
  const savedTxt = inv.saved_at ? ` · Saved ${quoteSavedText(inv.saved_at)}` : "";
  return `<article class="si-card">
    <div class="si-top">
      <div class="si-main">
        <div class="si-head"><strong>${escapeHtml(inv.name || "—")}</strong><span class="pill">${isUmrah ? "Umrah" : "Ticket"}</span></div>
        <div class="si-meta">${escapeHtml(dmy(inv.date) || "—")}${escapeHtml(savedTxt)}</div>
        <div class="si-summary">${escapeHtml(inv.summary || "—")}</div>
      </div>
      <div class="si-amounts">
        <b>${escapeHtml(money(total))}</b>
        <small>Total</small>
        <span class="si-due ${balance > 0 ? "due" : "paid"}">Baqi ${escapeHtml(money(balance))}</span>
      </div>
    </div>
    <div class="si-actions">
      <button type="button" class="btn small" data-si-open="${escapeAttr(inv.id)}">Open in invoice form</button>
      <button type="button" class="btn small" data-si-print="${escapeAttr(inv.id)}">Print / PDF</button>
      <button type="button" class="btn small danger" data-si-delete="${escapeAttr(inv.id)}">Delete</button>
    </div>
  </article>`;
}

function renderSavedInvoices() {
  if (!els.savedInvoicesList) return;
  const rows = (Array.isArray(state.invoices) ? state.invoices.slice() : []).sort(
    (a, b) =>
      String(b.saved_at || "").localeCompare(String(a.saved_at || "")) ||
      String(b.id || "").localeCompare(String(a.id || ""))
  );
  if (els.savedInvoicesCount) {
    els.savedInvoicesCount.textContent = rows.length ? `${rows.length} invoice${rows.length === 1 ? "" : "s"}` : "";
  }
  if (!rows.length) {
    els.savedInvoicesList.innerHTML = `<div class="empty"><strong>Koi saved invoice nahi.</strong><br>Invoice preview se <b>Save invoice</b> dabayein.<br><a class="quote-empty-link" href="#invoiceCard">Invoice form kholen</a></div>`;
    return;
  }
  els.savedInvoicesList.innerHTML = rows.map(savedInvoiceCardHtml).join("");
}

function saveCurrentInvoice() {
  if (!core) return toast("Blood core load nahi hua — page reload karein.");
  const d = readInvoiceData();
  const err = validateInvoice(d);
  if (err) return toast(err);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.date || ""))) return toast("Invoice date chunein.");
  const action = makeAction("add_invoice", {
    mode: d.mode,
    client: d.name,
    date: d.date,
    summary: invoiceSummary(d),
    total: Number(d.total) || 0,
    balance: Number(d.balance) || 0,
    saved_at: new Date().toISOString(),
    data_json: JSON.stringify(d),
  });
  const res = callCore(action, month);
  if (!res.ok) return toast(res.error || "Invoice save nahi hua.");
  render(res);
  save();
  toast("Invoice save ho gaya.");
}

function openSavedInvoiceInForm(id) {
  const inv = savedInvoiceById(id);
  if (!inv) return;
  const d = savedInvoiceData(inv);
  if (els.invName) els.invName.value = d.name || "";
  if (els.invPhone) els.invPhone.value = d.phone || "";
  if (els.invNic) els.invNic.value = d.nic || "";
  if (els.invDate) els.invDate.value = /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : today();
  if (els.invPnr) els.invPnr.value = d.pnr || "";
  if (els.invBase) els.invBase.value = d.base > 0 ? String(d.base) : "";
  if (els.invTax) els.invTax.value = d.tax > 0 ? String(d.tax) : "";
  if (els.invOther) els.invOther.value = d.other > 0 ? String(d.other) : "";
  if (els.invDiscount) els.invDiscount.value = d.discount > 0 ? String(d.discount) : "";
  if (els.invPaid) els.invPaid.value = d.mode === "ticket" && d.paid > 0 ? String(d.paid) : "";
  if (els.invHand) els.invHand.value = String(Number(d.hand) || 0);
  if (els.invBag) els.invBag.value = String(Number(d.bag) || 0);
  if (els.invNotes) els.invNotes.value = d.notes || "";
  if (els.invUHotel) els.invUHotel.value = d.uHotel || "";
  if (els.invUNights) els.invUNights.value = d.uNights > 0 ? String(d.uNights) : "";
  if (els.invUBed) els.invUBed.value = d.uBed || "";
  if (els.invUShuttle) els.invUShuttle.checked = !!d.uShuttle;
  if (els.invUZiyarat) els.invUZiyarat.checked = !!d.uZiyarat;
  if (els.invUPrice) els.invUPrice.value = d.uPrice > 0 ? String(d.uPrice) : "";
  if (els.invUChild) els.invUChild.value = d.uChild > 0 ? String(d.uChild) : "";
  if (els.invUPax) els.invUPax.value = String(Math.max(1, Number(d.uPax) || 1));
  if (els.invUPaid) els.invUPaid.value = d.mode === "umrah" && d.paid > 0 ? String(d.paid) : "";
  invoiceLegs = d.legs.length ? d.legs.map((l) => ({ ...blankInvoiceLeg(), ...l })) : [blankInvoiceLeg()];
  invoicePassengers = d.passengers.slice(1).map((p) => ({ name: String(p.name || ""), nic: String(p.nic || "") }));
  renderInvoiceLegs();
  renderInvoicePassengers();
  setInvoiceMode(d.mode);
  setScreen("invoices");
  const card = document.getElementById("invoiceCard");
  if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "start" });
  toast("Saved invoice invoice form mein khul gaya.");
}

function openSiDoc(id) {
  const inv = savedInvoiceById(id);
  if (!inv || !els.siDocModal || !els.siDocBody) return;
  const d = savedInvoiceData(inv);
  siDocId = inv.id;
  if (els.siDocTitle) els.siDocTitle.textContent = `Invoice preview — ${inv.name || "Invoice"}`;
  els.siDocBody.innerHTML = invoiceHtml(d);
  els.siDocModal.hidden = false;
  if (els.siDocClose) els.siDocClose.focus();
}

function closeSiDoc() {
  siDocId = "";
  if (els.siDocModal) els.siDocModal.hidden = true;
  if (els.siDocBody) els.siDocBody.innerHTML = "";
}

function printSavedInvoice(id) {
  const inv = savedInvoiceById(id);
  if (!inv) return;
  const d = savedInvoiceData(inv);
  printDocument(invoiceHtml(d), invoiceFileName(d));
}

function downloadSavedInvoicePdf(id) {
  const inv = savedInvoiceById(id);
  if (!inv || savedInvPdfBusy) return;
  savedInvPdfBusy = true;
  const btn = els.siDocPdfBtn;
  const label = btn ? btn.textContent : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "PDF…";
  }
  const finish = () => {
    savedInvPdfBusy = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = label || "Download PDF";
    }
  };
  const d = savedInvoiceData(inv);
  const name = invoiceFileName(d) + ".pdf";
  documentPdfBlob(invoiceHtml(d)).then(
    (blob) => {
      savePdfBlob(blob, name);
      finish();
      toast("PDF download ho gayi — " + name);
    },
    () => {
      finish();
      toast("PDF nahi ban saki — internet check karein ya Print / Save as PDF dabayein.");
    }
  );
}

function deleteSavedInvoice(id) {
  const inv = savedInvoiceById(id);
  if (!inv) return;
  if (!window.confirm(`Delete this saved invoice?\n\n${inv.name || "Invoice"} — ${money(inv.total)} (${dmy(inv.date)})`)) return;
  if (!core) return toast("Blood core load nahi hua — page reload karein.");
  const res = callCore(makeAction("delete_invoice", { id }), month);
  if (!res.ok) return toast(res.error || "Invoice delete nahi hua.");
  render(res);
  save();
  toast("Saved invoice delete ho gaya.");
}

function setFareStatus(text, bad, busy) {
  if (!els.fareStatus) return;
  els.fareStatus.textContent = text || "";
  els.fareStatus.classList.toggle("bad", !!bad);
  els.fareStatus.classList.toggle("busy", !!busy);
}

function setFareBusyUI(busy) {
  if (els.fareSearchBtn) els.fareSearchBtn.disabled = !!busy;
  if (els.fareStopBtn) els.fareStopBtn.hidden = !busy;
}

function stopFareTimer() {
  if (fareTimer) {
    clearInterval(fareTimer);
    fareTimer = null;
  }
}

function startFareTimer() {
  stopFareTimer();
  fareStartAt = Date.now();
  fareTimer = setInterval(() => {
    if (!fareBusy) {
      stopFareTimer();
      return;
    }
    const sec = Math.max(0, Math.round((Date.now() - fareStartAt) / 1000));
    const round = els.fareTrip && els.fareTrip.value === "round";
    setFareStatus(
      `Meezab se fares aa rahe hain… ${sec}s${round ? " — round trip mein thora zyada waqt lagta hai" : ""}`,
      false,
      true
    );
  }, 1000);
}

function fareWait(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) {
      const e = new Error("aborted");
      e.name = "AbortError";
      reject(e);
      return;
    }
    const t = setTimeout(resolve, ms);
    if (signal) {
      signal.addEventListener(
        "abort",
        () => {
          clearTimeout(t);
          const e = new Error("aborted");
          e.name = "AbortError";
          reject(e);
        },
        { once: true }
      );
    }
  });
}

async function meezabPost(body, signal) {
  const r = await fetch(MEZAB_WORKER + "/meezab/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  let j = null;
  try {
    j = await r.json();
  } catch (e) {
    j = null;
  }
  return { r, j };
}

async function meezabFetch(payload, signal) {
  let out;
  try {
    out = await meezabPost(payload, signal);
  } catch (e) {
    if (e && e.name === "AbortError") throw e;
    await fareWait(1200, signal);
    try {
      out = await meezabPost({ ...payload, pages: 1, light: true }, signal);
    } catch (e2) {
      if (e2 && e2.name === "AbortError") throw e2;
      throw new Error("Meezab/Worker se connection nahi bana — internet ya worker ka masla he. Dobara try karein.");
    }
  }
  let { r, j } = out;
  if (!r.ok && (r.status === 502 || r.status === 503 || r.status === 504)) {
    await fareWait(1200, signal);
    out = await meezabPost({ ...payload, pages: 1, light: true }, signal);
    r = out.r;
    j = out.j;
  }
  if (!r.ok) {
    let msg = j && typeof j.error === "string" ? j.error : "";
    if (!msg) {
      msg =
        r.status === 502 || r.status === 503 || r.status === 504
          ? "Meezab ka jawab worker ki limit par ruk gaya — thori der baad dobara try karein."
          : "Meezab request failed (HTTP " + r.status + ")";
    }
    const err = new Error(msg);
    err.code = (j && j.code) || (r.status === 429 ? "budget" : "");
    err.resetAt = (j && j.reset_at) || "";
    throw err;
  }
  if (j && j.error && !((j.fares || []).length)) throw new Error(String(j.error));
  if (!j || !Array.isArray(j.fares)) throw new Error("Fare response adhoora he — dobara try karein.");
  return j;
}

async function fareLookup(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  if (fareBusy) return;
  const origin = String((els.fareFrom && els.fareFrom.value) || "")
    .trim()
    .toUpperCase();
  const dest = String((els.fareTo && els.fareTo.value) || "")
    .trim()
    .toUpperCase();
  const trip = els.fareTrip && els.fareTrip.value === "round" ? "round" : "oneway";
  const date = (els.fareDate && els.fareDate.value) || "";
  const ret = (els.fareRet && els.fareRet.value) || "";
  if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(dest)) {
    return setFareStatus("From aur To ke 3-letter IATA codes likhein (misal KHI aur DXB).", true);
  }
  if (origin === dest) return setFareStatus("From aur To alag hone chahiye.", true);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setFareStatus("Departure date chunein.", true);
  if (date < today()) return setFareStatus("Departure date aaj ya us ke baad ki chunein.", true);
  if (trip === "round") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ret)) return setFareStatus("Round trip ke liye return date chunein.", true);
    if (ret < date) return setFareStatus("Return date departure se pehle nahi ho sakti.", true);
  }
  const payload = {
    origin,
    destination: dest,
    departure_date: date,
    adults: 1,
    children: 0,
    infants_on_lap: 0,
    infants_in_seat: 0,
    cabin_class: "economy",
    trip_type: trip,
  };
  if (trip === "round") payload.return_date = ret;
  fareBusy = true;
  fareFares = [];
  fareInfo = null;
  fareShowLimit = FARE_PAGE_STEP;
  renderFareResults();
  setFareBusyUI(true);
  startFareTimer();
  setFareStatus("Meezab search chal rahi he…", false, true);
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  fareAbort = controller;
  let timedOut = false;
  let timeoutId = null;
  if (controller) {
    timeoutId = setTimeout(() => {
      timedOut = true;
      try {
        controller.abort();
      } catch (e) {}
    }, 300000);
  }
  try {
    const data = await meezabFetch(payload, controller ? controller.signal : undefined);
    fareFares = Array.isArray(data.fares) ? data.fares.slice() : [];
    fareInfo = {
      origin,
      destination: dest,
      trip,
      date,
      ret: trip === "round" ? ret : "",
      total: Number(data.total) || 0,
      complete: !!data.complete,
      capped: !!data.capped,
      cached: !!data.cached,
      stale: !!data.stale,
      staleReason: data.stale_reason || "",
      observedAt: data.observed_at || "",
      cabin: data.trip && data.trip.cabin ? data.trip.cabin : "Economy",
      pax: data.pax || { adults: 1, children: 0, infants: 0 },
      budget: data.budget || null,
    };
    stopFareTimer();
    setFareStatus("", false, false);
    renderFareResults();
  } catch (e) {
    stopFareTimer();
    if (e && e.name === "AbortError") {
      if (timedOut) {
        setFareStatus("Meezab ne 5 minute mein jawab nahi diya — portal slow he. Thori der baad dobara try karein.", true, false);
      } else {
        setFareStatus("Search rok di gayi.", false, false);
      }
    } else {
      let msg = (e && e.message) || "Search fail";
      if (msg === "origin") msg = "Worker ne ye origin accept nahi kiya.";
      if (e && e.code === "budget" && e.resetAt) {
        msg += ` (reset: ${String(e.resetAt).slice(0, 16).replace("T", " ")} UTC)`;
      }
      setFareStatus("Meezab: " + msg, true, false);
    }
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    stopFareTimer();
    fareAbort = null;
    fareBusy = false;
    setFareBusyUI(false);
  }
}

function dashYearOf(date) {
  const m = /^(\d{4})-\d{2}/.exec(String(date || ""));
  return m ? m[1] : "";
}

function dashMonthOf(date) {
  const m = /^(\d{4}-\d{2})/.exec(String(date || ""));
  return m ? m[1] : "";
}

function dashShortMoney(v) {
  const n = Number(v) || 0;
  const a = Math.abs(n);
  const s = n < 0 ? "-" : "";
  if (a >= 10000000) return s + (a / 10000000).toFixed(a % 10000000 ? 1 : 0) + "cr";
  if (a >= 100000) return s + (a / 100000).toFixed(a % 100000 ? 1 : 0) + "L";
  if (a >= 1000) return s + Math.round(a / 1000) + "k";
  return s + Math.round(a);
}

function chartMonthShort(ym) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || ""));
  if (!m) return String(ym || "");
  return `${MONTH_NAMES[Number(m[2]) - 1] || m[2]} ${m[1].slice(-2)}`;
}

function profitChartSvg(rows) {
  if (!Array.isArray(rows) || !rows.length) return "";
  const pts = rows.map((r) => ({ month: String(r.month || ""), net: Number(r.net) || 0 }));
  const vals = pts.map((p) => p.net);
  let hi = Math.max(Math.max.apply(null, vals.concat([0])), 0);
  let lo = Math.min(Math.min.apply(null, vals.concat([0])), 0);
  if (hi === lo) {
    hi += 1;
    lo -= 1;
  }
  const span = hi - lo;
  let step = Math.pow(10, Math.floor(Math.log(span) / Math.LN10));
  if (span / step < 2) step /= 5;
  else if (span / step < 5) step /= 2;
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  if (hi === lo) hi = lo + step;
  const W = 640;
  const H = 230;
  const L = 58;
  const R = 18;
  const T = 18;
  const B = 36;
  const iw = W - L - R;
  const ih = H - T - B;
  const X = (i) => (pts.length === 1 ? L + iw / 2 : L + (iw * i) / (pts.length - 1));
  const Y = (v) => T + (ih * (hi - v)) / (hi - lo);
  const zeroY = Y(0);
  const grid = [];
  let lines = 0;
  for (let t = lo; t <= hi + step / 2 && lines < 30; t += step, lines++) {
    if (Math.abs(t) < step / 1000000) continue;
    const gy = Y(t);
    grid.push(`<line class="grid-line" x1="${L}" y1="${gy.toFixed(1)}" x2="${W - R}" y2="${gy.toFixed(1)}"></line>`);
    grid.push(
      `<text class="axis-text" x="${L - 8}" y="${(gy + 3.5).toFixed(1)}" text-anchor="end">${escapeHtml(dashShortMoney(t))}</text>`
    );
  }
  grid.push(`<line class="grid-line" x1="${L}" y1="${T}" x2="${L}" y2="${H - B}"></line>`);
  const zeroLine = `<line class="zero-line" x1="${L}" y1="${zeroY.toFixed(1)}" x2="${W - R}" y2="${zeroY.toFixed(1)}"></line><text class="axis-text" x="${L - 8}" y="${(zeroY + 3.5).toFixed(1)}" text-anchor="end" style="font-weight:700;">0</text>`;
  const lineD = pts.map((p, i) => `${i ? "L" : "M"} ${X(i).toFixed(1)} ${Y(p.net).toFixed(1)}`).join(" ");
  const areaD =
    pts.length > 1
      ? `M ${X(0).toFixed(1)} ${zeroY.toFixed(1)} ` +
        pts.map((p, i) => `L ${X(i).toFixed(1)} ${Y(p.net).toFixed(1)}`).join(" ") +
        ` L ${X(pts.length - 1).toFixed(1)} ${zeroY.toFixed(1)} Z`
      : "";
  const points = pts
    .map((p, i) => {
      const cx = X(i).toFixed(1);
      const cy = Y(p.net).toFixed(1);
      const label = `${monthLabel(p.month)}: net profit ${money(p.net)}`;
      return `<g class="chart-point" data-chart-point="${i}" tabindex="0" role="img" aria-label="${escapeAttr(label)}"><title>${escapeHtml(label)}</title><circle cx="${cx}" cy="${cy}" r="13" fill="transparent" pointer-events="all"></circle><circle class="pt-dot ${p.net < 0 ? "pt-neg" : "pt-pos"}" cx="${cx}" cy="${cy}" r="4.5"></circle></g>`;
    })
    .join("");
  const every = Math.max(1, Math.ceil(pts.length / 8));
  let xLabels = "";
  pts.forEach((p, i) => {
    if (i % every !== 0 && i !== pts.length - 1) return;
    const anchor = pts.length === 1 ? "middle" : i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle";
    xLabels += `<text class="axis-text" x="${X(i).toFixed(1)}" y="${H - 10}" text-anchor="${anchor}">${escapeHtml(chartMonthShort(p.month))}</text>`;
  });
  const maxVal = Math.max.apply(null, vals);
  const minVal = Math.min.apply(null, vals);
  const desc = `Monthly net profit ${pts.length} month(s): ${money(minVal)} se ${money(maxVal)} tak.`;
  return `<svg class="profit-chart-svg" viewBox="0 0 ${W} ${H}" role="img" preserveAspectRatio="xMidYMid meet" aria-label="Monthly net profit chart"><title>Monthly net profit</title><desc>${escapeHtml(desc)}</desc>${grid.join("")}${zeroLine}${areaD ? `<path class="area-path" d="${areaD}"></path>` : ""}${pts.length > 1 ? `<path class="line-path" d="${lineD}"></path>` : ""}${xLabels}${points}</svg>`;
}

function showDashChartPoint(idx) {
  const row = dashChartRows[Number(idx)];
  if (!row || !els.dashChartInfo) return;
  els.dashChartInfo.textContent = `${monthLabel(row.month)}: Net profit ${money(row.net)}`;
  if (els.dashChart) {
    const pts = els.dashChart.querySelectorAll(".chart-point");
    for (let i = 0; i < pts.length; i++) {
      pts[i].classList.toggle("on", pts[i].getAttribute("data-chart-point") === String(idx));
    }
  }
}

function renderDashboard() {
  if (!els.dashYears) return;
  const sales = Array.isArray(state.sales) ? state.sales : [];
  const expenses = Array.isArray(state.expenses) ? state.expenses : [];
  const payments = Array.isArray(state.payments) ? state.payments : [];
  const yearsSet = {};
  sales.forEach((s) => {
    const y = dashYearOf(s.date);
    if (y) yearsSet[y] = 1;
  });
  expenses.forEach((e) => {
    const y = dashYearOf(e.date);
    if (y) yearsSet[y] = 1;
  });
  payments.forEach((p) => {
    const y = dashYearOf(p.date);
    if (y) yearsSet[y] = 1;
  });
  const years = Object.keys(yearsSet).sort().reverse();
  if (dashYear !== "all" && !yearsSet[dashYear]) dashYear = "all";
  if (els.dashReportBtn) {
    const canReport = dashYear !== "all";
    els.dashReportBtn.disabled = !canReport;
    els.dashReportBtn.title = canReport ? `Yearly profit & loss — ${dashYear}` : "Year select karein";
  }
  if (els.dashYear) {
    els.dashYear.innerHTML =
      `<option value="all"${dashYear === "all" ? " selected" : ""}>All years</option>` +
      years
        .map((y) => `<option value="${escapeAttr(y)}"${y === dashYear ? " selected" : ""}>${escapeHtml(y)}</option>`)
        .join("");
    els.dashYear.value = dashYear;
  }
  const inScope = (d) => dashYear === "all" || dashYearOf(d) === dashYear;
  let totalSales = 0;
  let totalCost = 0;
  let totalExpenses = 0;
  sales.forEach((s) => {
    if (!inScope(s.date)) return;
    totalSales += Number(s.sale) || 0;
    totalCost += Number(s.cost) || 0;
  });
  expenses.forEach((e) => {
    if (!inScope(e.date)) return;
    totalExpenses += Number(e.amount) || 0;
  });
  const saleProfitValue = totalSales - totalCost;
  const net = saleProfitValue - totalExpenses;
  if (els.dashSales) els.dashSales.textContent = money(totalSales);
  if (els.dashProfit) els.dashProfit.textContent = money(saleProfitValue);
  if (els.dashExpenses) els.dashExpenses.textContent = money(totalExpenses);
  if (els.dashNet) els.dashNet.textContent = money(net);
  if (els.dashNetStat) els.dashNetStat.classList.toggle("loss", net < 0);

  let cash = 0;
  let online = 0;
  payments.forEach((p) => {
    if (!inScope(p.date)) return;
    const amt = Number(p.amount) || 0;
    if (p.method === "Online") online += amt;
    else cash += amt;
  });
  const received = cash + online;
  if (els.dashCash) els.dashCash.textContent = money(cash);
  if (els.dashOnline) els.dashOnline.textContent = money(online);
  if (els.dashReceived) els.dashReceived.textContent = money(received);
  const cashPct = received > 0 ? Math.round((cash / received) * 100) : 0;
  const onlinePct = received > 0 ? 100 - cashPct : 0;
  if (els.dashCashBar) els.dashCashBar.style.width = received > 0 ? ((cash / received) * 100).toFixed(1) + "%" : "0%";
  if (els.dashOnlineBar) els.dashOnlineBar.style.width = received > 0 ? ((online / received) * 100).toFixed(1) + "%" : "0%";
  if (els.dashSplitText) {
    els.dashSplitText.textContent =
      received > 0
        ? `Cash ${cashPct}% (${money(cash)}) · Online ${onlinePct}% (${money(online)})`
        : "Abhi koi payment receipt nahi — Cash/Online split receipt method se banta he.";
  }

  const yearMap = {};
  const ensureYear = (y) => yearMap[y] || (yearMap[y] = { year: y, sales: 0, cost: 0, expenses: 0 });
  sales.forEach((s) => {
    const y = dashYearOf(s.date);
    if (!y) return;
    const r = ensureYear(y);
    r.sales += Number(s.sale) || 0;
    r.cost += Number(s.cost) || 0;
  });
  expenses.forEach((e) => {
    const y = dashYearOf(e.date);
    if (!y) return;
    const r = ensureYear(y);
    r.expenses += Number(e.amount) || 0;
  });
  const yearRows = Object.values(yearMap).sort((a, b) => String(b.year).localeCompare(String(a.year)));
  if (els.dashYearHint) {
    els.dashYearHint.textContent = yearRows.length ? `${yearRows.length} year${yearRows.length === 1 ? "" : "s"}` : "";
  }
  els.dashYears.innerHTML = yearRows.length
    ? `<table><tr><th>Year</th><th class="num">Sales</th><th class="num">Profit</th><th class="num">Expenses</th><th class="num">Net</th></tr>${yearRows
        .map((r) => {
          const p = r.sales - r.cost;
          const n = p - r.expenses;
          return `<tr><td><b>${escapeHtml(r.year)}</b></td><td class="num">${escapeHtml(money(r.sales))}</td><td class="num${p < 0 ? " neg" : ""}">${escapeHtml(money(p))}</td><td class="num">${escapeHtml(money(r.expenses))}</td><td class="num${n < 0 ? " neg" : ""}"><b>${escapeHtml(money(n))}</b></td></tr>`;
        })
        .join("")}</table>`
    : `<div class="empty">Abhi koi year data nahi.</div>`;

  const monthMap = {};
  const ensureMonth = (m) => monthMap[m] || (monthMap[m] = { month: m, sales: 0, cost: 0, expenses: 0 });
  sales.forEach((s) => {
    if (!inScope(s.date)) return;
    const m = dashMonthOf(s.date);
    if (!m) return;
    const r = ensureMonth(m);
    r.sales += Number(s.sale) || 0;
    r.cost += Number(s.cost) || 0;
  });
  expenses.forEach((e) => {
    if (!inScope(e.date)) return;
    const m = dashMonthOf(e.date);
    if (!m) return;
    const r = ensureMonth(m);
    r.expenses += Number(e.amount) || 0;
  });
  const monthRows = Object.values(monthMap).sort((a, b) => String(b.month).localeCompare(String(a.month)));
  if (els.dashMonthHint) {
    els.dashMonthHint.textContent = monthRows.length ? `${monthRows.length} month${monthRows.length === 1 ? "" : "s"}` : "";
  }
  const chartRows = monthRows
    .slice()
    .reverse()
    .map((r) => ({ month: r.month, net: (Number(r.sales) || 0) - (Number(r.cost) || 0) - (Number(r.expenses) || 0) }));
  dashChartRows = chartRows;
  if (els.dashChartHint) {
    els.dashChartHint.textContent = chartRows.length ? `${chartRows.length} month${chartRows.length === 1 ? "" : "s"}` : "";
  }
  if (els.dashChart) {
    els.dashChart.innerHTML = chartRows.length
      ? profitChartSvg(chartRows)
      : `<div class="empty">${
          dashYear === "all" ? "Chart ke liye koi month data nahi." : escapeHtml(dashYear) + " mein chart ke liye koi data nahi."
        }</div>`;
  }
  if (els.dashChartInfo) {
    els.dashChartInfo.textContent = chartRows.length
      ? "Point par tap ya hover karein — month ka net profit yahan dikhega."
      : "";
  }
  els.dashMonths.innerHTML = monthRows.length
    ? `<table><tr><th>Month</th><th class="num">Sales</th><th class="num">Profit</th><th class="num">Expenses</th><th class="num">Net</th></tr>${monthRows
        .map((r) => {
          const p = r.sales - r.cost;
          const n = p - r.expenses;
          return `<tr><td><b>${escapeHtml(monthLabel(r.month))}</b></td><td class="num">${escapeHtml(money(r.sales))}</td><td class="num${p < 0 ? " neg" : ""}">${escapeHtml(money(p))}</td><td class="num">${escapeHtml(money(r.expenses))}</td><td class="num${n < 0 ? " neg" : ""}"><b>${escapeHtml(money(n))}</b></td></tr>`;
        })
        .join("")}</table>`
    : `<div class="empty">${
        dashYear === "all" ? "Abhi koi month data nahi." : escapeHtml(dashYear) + " mein koi data nahi."
      }</div>`;

  const clientMap = {};
  sales.forEach((s) => {
    if (!inScope(s.date)) return;
    const name = String(s.client || "").trim();
    if (!name) return;
    const key = name.toLowerCase();
    const r = clientMap[key] || (clientMap[key] = { name, count: 0, sale: 0, profit: 0 });
    r.count += 1;
    r.sale += Number(s.sale) || 0;
    r.profit += (Number(s.sale) || 0) - (Number(s.cost) || 0);
  });
  const top = Object.values(clientMap)
    .sort((a, b) => b.sale - a.sale || b.profit - a.profit)
    .slice(0, 5);
  els.dashClients.innerHTML = top.length
    ? `<table><tr><th>#</th><th>Client</th><th class="num">Sales</th><th class="num">Total sale</th><th class="num">Profit</th></tr>${top
        .map(
          (c, i) =>
            `<tr><td>${i + 1}</td><td><b>${escapeHtml(c.name)}</b></td><td class="num">${c.count}</td><td class="num">${escapeHtml(money(c.sale))}</td><td class="num${c.profit < 0 ? " neg" : ""}">${escapeHtml(money(c.profit))}</td></tr>`
        )
        .join("")}</table>`
    : `<div class="empty">Abhi koi client sale nahi.</div>`;
}

function yearlyReportData(year, sales, expenses) {
  const y = String(year || "");
  const yearOk = /^\d{4}$/.test(y);
  const inYear = (d) => yearOk && String(d || "").slice(0, 4) === y;
  const monthMap = {};
  let totalSales = 0;
  let totalCost = 0;
  let totalExpenses = 0;
  (Array.isArray(sales) ? sales : []).forEach((s) => {
    if (!s || !inYear(s.date)) return;
    const amt = Number(s.sale) || 0;
    const cost = Number(s.cost) || 0;
    totalSales += amt;
    totalCost += cost;
    const m = dashMonthOf(s.date);
    if (!m) return;
    const r = monthMap[m] || (monthMap[m] = { month: m, sales: 0, cost: 0, expenses: 0 });
    r.sales += amt;
    r.cost += cost;
  });
  (Array.isArray(expenses) ? expenses : []).forEach((e) => {
    if (!e || !inYear(e.date)) return;
    const amt = Number(e.amount) || 0;
    totalExpenses += amt;
    const m = dashMonthOf(e.date);
    if (!m) return;
    const r = monthMap[m] || (monthMap[m] = { month: m, sales: 0, cost: 0, expenses: 0 });
    r.expenses += amt;
  });
  const months = Object.values(monthMap)
    .sort((a, b) => String(a.month).localeCompare(String(b.month)))
    .map((r) => ({
      month: r.month,
      sales: r.sales,
      cost: r.cost,
      profit: r.sales - r.cost,
      expenses: r.expenses,
      net: r.sales - r.cost - r.expenses,
    }));
  return {
    year: y,
    sales: totalSales,
    cost: totalCost,
    profit: totalSales - totalCost,
    expenses: totalExpenses,
    net: totalSales - totalCost - totalExpenses,
    months,
  };
}

function yearlyReportFileName(year) {
  const y = String(year || "").replace(/[^0-9]/g, "");
  return y ? `PROFIT-LOSS-${y}` : "PROFIT-LOSS";
}

function yearlyReportHtml(r) {
  const ink = "#0f172a";
  const muted = "#64748b";
  const line = "#dbe2ea";
  const soft = "#f8fafc";
  const accent = "#1d4ed8";
  const yearTxt = String(r.year || "—");
  const moneyRow = (label, value, strong) => `<tr>
      <td style="padding:7px 0;border-bottom:1px solid #eef2f7;font-size:12.5px;color:${strong ? ink : muted};${strong ? "font-weight:800;" : ""}">${escapeHtml(label)}</td>
      <td style="padding:7px 0;border-bottom:1px solid #eef2f7;text-align:right;font-size:13px;color:${ink};${strong ? "font-weight:800;" : "font-weight:700;"}white-space:nowrap;">${escapeHtml(money(value))}</td>
    </tr>`;
  const th = (label) =>
    `<th style="text-align:${label === "Month" ? "left" : "right"};padding:5px 6px;font-size:9.5px;font-weight:800;letter-spacing:.6px;color:${muted};text-transform:uppercase;white-space:nowrap;">${escapeHtml(label)}</th>`;
  const td = (value, strong) =>
    `<td style="padding:5px 6px;border-bottom:1px solid #eef2f7;text-align:right;font-size:11px;color:${ink};${strong ? "font-weight:800;" : ""}white-space:nowrap;">${escapeHtml(value)}</td>`;
  const monthRows =
    r.months && r.months.length
      ? r.months
          .map(
            (m) =>
              `<tr><td style="padding:5px 6px;border-bottom:1px solid #eef2f7;font-size:11px;font-weight:700;color:${ink};white-space:nowrap;">${escapeHtml(monthLabel(m.month))}</td>${td(money(m.sales))}${td(money(m.cost))}${td(money(m.profit))}${td(money(m.expenses))}${td(money(m.net), true)}</tr>`
          )
          .join("")
      : `<tr><td colspan="6" style="padding:12px;text-align:center;font-size:11.5px;color:${muted};">Is year mein koi sale ya expense nahi.</td></tr>`;
  return `<div id="invoicePrint" style="width:100%;max-width:720px;margin:0 auto;background:#ffffff;color:${ink};border:1px solid ${line};border-radius:14px;overflow:hidden;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;box-sizing:border-box;">
    <div style="display:flex;align-items:center;gap:11px;padding:14px 18px;border-bottom:1px solid ${line};">
      <div style="width:44px;height:44px;border-radius:50%;background:${ink};color:#ffffff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;letter-spacing:.5px;flex:0 0 auto;">AB</div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:19px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;line-height:1.1;">AB Travels</div>
        <div style="font-size:11px;color:${muted};margin-top:2px;">Travel Office</div>
      </div>
      <div style="text-align:right;flex:0 0 auto;">
        <div style="font-size:14px;font-weight:800;letter-spacing:1.2px;color:${accent};">PROFIT &amp; LOSS</div>
        <div style="font-size:11.5px;color:${muted};margin-top:2px;">${escapeHtml(dmy(today()))}</div>
      </div>
    </div>
    <div style="padding:14px 18px 18px;">
      <div style="text-align:center;">
        <span style="display:inline-block;background:#eff6ff;border:1.5px dashed ${accent};border-radius:9px;padding:5px 16px;font-weight:800;font-size:18px;letter-spacing:1.6px;color:${accent};">YEAR ${escapeHtml(yearTxt)}</span>
        <div style="font-size:9.5px;font-weight:800;letter-spacing:1.4px;color:${muted};margin-top:4px;">ANNUAL PROFIT &amp; LOSS</div>
      </div>
      <div style="margin-top:12px;border:1px solid ${line};border-radius:10px;padding:10px 12px;">
        <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Yearly summary</div>
        <table style="width:100%;border-collapse:collapse;">
          ${moneyRow("Sales", r.sales, false)}
          ${moneyRow("Cost", r.cost, false)}
          ${moneyRow("Sale profit", r.profit, false)}
          ${moneyRow("Expenses", r.expenses, false)}
          ${moneyRow("Net profit", r.net, true)}
        </table>
      </div>
      <div style="margin-top:12px;">
        <div style="font-size:10.5px;font-weight:800;letter-spacing:1.6px;color:${muted};text-transform:uppercase;margin-bottom:4px;">Month-wise breakdown</div>
        <div style="border:1px solid ${line};border-radius:10px;padding:6px 10px;overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;">
            <thead><tr>${th("Month")}${th("Sales")}${th("Cost")}${th("Profit")}${th("Expenses")}${th("Net")}</tr></thead>
            <tbody>${monthRows}</tbody>
          </table>
        </div>
      </div>
      <div style="margin-top:12px;padding-top:8px;border-top:1px solid ${line};font-size:10.5px;color:${muted};text-align:center;">AB Travels — profit &amp; loss report.</div>
    </div>
  </div>`;
}

function openDashReport(year) {
  const y = String(year || "");
  if (!/^\d{4}$/.test(y) || !els.dashReportModal || !els.dashReportBody) return;
  const report = yearlyReportData(y, state.sales, state.expenses);
  dashReportYear = y;
  if (els.dashReportTitle) els.dashReportTitle.textContent = `Profit & loss report — ${y}`;
  els.dashReportBody.innerHTML = yearlyReportHtml(report);
  els.dashReportModal.hidden = false;
  if (els.dashReportClose) els.dashReportClose.focus();
}

function closeDashReport() {
  dashReportYear = "";
  if (els.dashReportModal) els.dashReportModal.hidden = true;
  if (els.dashReportBody) els.dashReportBody.innerHTML = "";
}

function printYearlyReport(year) {
  const y = String(year || "");
  if (!/^\d{4}$/.test(y)) return;
  const report = yearlyReportData(y, state.sales, state.expenses);
  printDocument(yearlyReportHtml(report), yearlyReportFileName(y));
}

function downloadYearlyReportPdf(year) {
  const y = String(year || "");
  if (!/^\d{4}$/.test(y) || dashReportPdfBusy) return;
  dashReportPdfBusy = true;
  const btn = els.dashReportPdfBtn;
  const label = btn ? btn.textContent : "";
  if (btn) {
    btn.disabled = true;
    btn.textContent = "PDF…";
  }
  const finish = () => {
    dashReportPdfBusy = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = label || "Download PDF";
    }
  };
  const report = yearlyReportData(y, state.sales, state.expenses);
  const name = yearlyReportFileName(y) + ".pdf";
  documentPdfBlob(yearlyReportHtml(report)).then(
    (blob) => {
      savePdfBlob(blob, name);
      finish();
      toast("Report PDF download ho gayi — " + name);
    },
    () => {
      finish();
      toast("PDF nahi ban saki — internet check karein ya Print / Save as PDF dabayein.");
    }
  );
}

function renderBackupInfo() {
  if (!els.backupInfo) return;
  const s = state || blankState();
  els.backupInfo.textContent = `Is browser mein: ${(s.sales || []).length} sales · ${(s.expenses || []).length} expenses · ${
    (s.clients || []).length
  } clients · ${(s.payments || []).length} receipts · ${(s.quotes || []).length} quotes · ${(s.invoices || []).length} invoices.`;
}

function buildBloodBackup() {
  return {
    app: "AB Travels Blood",
    format: 1,
    exported_at: new Date().toISOString(),
    note: "Blood edition data — Classic app ka data alag he",
    state,
  };
}

function downloadBackup() {
  try {
    const payload = buildBloodBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `blood-backup-${today()}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 2000);
    toast("Blood backup download ho gaya.");
  } catch (e) {
    toast("Backup nahi ban saka.");
  }
}

function readBackupFile(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(new Error("file padhi nahi ja saki"));
    r.readAsText(file);
  });
}

async function restoreBackupFile(file) {
  if (!file) return;
  try {
    const text = await readBackupFile(file);
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      return toast("Backup JSON ghalat he.");
    }
    const raw =
      parsed && typeof parsed === "object" && parsed.state && typeof parsed.state === "object" ? parsed.state : parsed;
    const imported = normalizeState(raw);
    if (!imported) return toast("Is file mein Blood backup data nahi mila.");
    const counts = `${imported.sales.length} sales, ${imported.expenses.length} expenses, ${imported.clients.length} clients, ${imported.payments.length} receipts`;
    if (
      !window.confirm(
        `Restore Blood backup?\n\nIs browser ka current Blood data replace ho jayega (${counts}).\n\nClassic app ka data alag rehta he — us par koi asar nahi.`
      )
    ) {
      return;
    }
    const oldState = state;
    const oldMonth = month;
    state = imported;
    month = monthFrom(imported);
    const res = callCore(makeAction("list"), month);
    if (!res.ok) {
      state = oldState;
      month = oldMonth;
      return toast("Restore fail: " + (res.error || "data ghalat he."));
    }
    state = res.state;
    editingId = "";
    paySaleId = "";
    editingClientId = "";
    statementClient = "";
    save();
    render(res);
    resetForm();
    resetExpenseForm();
    resetDrawForm();
    resetFixedForm();
    resetClientForm();
    toast("Backup restore ho gaya.");
  } catch (e) {
    toast("Restore nahi hua: " + ((e && e.message) || e));
  } finally {
    if (els.backupFile) els.backupFile.value = "";
  }
}

function ticketFileUrl(raw) {
  let u = String(raw || "").trim();
  if (!u) return "";
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(u)) u = "https://" + u;
  try {
    const x = new URL(u);
    return /^https?:$/i.test(x.protocol) ? x.href : "";
  } catch (e) {
    return "";
  }
}

function copyTicketText(text) {
  const t = String(text || "");
  const fallback = () => {
    const ta = document.createElement("textarea");
    ta.value = t;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(t).then(
      () => true,
      () => fallback()
    );
  }
  return Promise.resolve(fallback());
}

function ticketFilePreview(f) {
  if (!f) return "";
  if (f.kind === "link") return String(f.url || "");
  const flat = String(f.text || "").replace(/\s+/g, " ").trim();
  return flat.length > 140 ? flat.slice(0, 140) + "…" : flat;
}

function findTicketFile(id) {
  return (Array.isArray(state.files) ? state.files : []).find((x) => x && x.id === id) || null;
}

function setFileMode(kind) {
  fileKind = kind === "note" ? "note" : "link";
  const mark = (btn, on) => {
    if (!btn) return;
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  };
  mark(els.fileModeLink, fileKind === "link");
  mark(els.fileModeNote, fileKind === "note");
  if (els.fileUrlField) els.fileUrlField.hidden = fileKind !== "link";
  if (els.fileTextField) els.fileTextField.hidden = fileKind !== "note";
  if (els.fileSaveBtn) els.fileSaveBtn.textContent = fileKind === "link" ? "Add link" : "Add note / document";
}

function updateFileTextCount() {
  if (!els.fileTextCount) return;
  els.fileTextCount.textContent = `${String(els.fileText ? els.fileText.value : "").length} / 4000`;
}

function resetFileForm(keepKind) {
  if (els.fileTitle) els.fileTitle.value = "";
  if (els.fileUrl) els.fileUrl.value = "";
  if (els.fileText) els.fileText.value = "";
  updateFileTextCount();
  if (!keepKind) setFileMode("link");
}

function submitTicketFile(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  if (!core) return toast("Blood core load nahi hua — page reload karein.");
  const title = els.fileTitle ? els.fileTitle.value.trim() : "";
  if (!title) return toast("Title zaroori he.");
  let url = "";
  let text = "";
  if (fileKind === "link") {
    url = ticketFileUrl(els.fileUrl ? els.fileUrl.value : "");
    if (!url) return toast("Sahi link likhein (http ya https).");
  } else {
    text = els.fileText ? els.fileText.value.trim() : "";
    if (!text) return toast("Note ka text zaroori he.");
    if (text.length > 4000) return toast("Note 4000 characters se zyada he.");
  }
  const action = makeAction("add_file", {
    kind: fileKind,
    label: title,
    detail: url,
    note: text,
    saved_at: new Date().toISOString(),
  });
  const res = callCore(action, month);
  if (!res.ok) return toast(res.error || "Save nahi hua.");
  render(res);
  save();
  const wasKind = fileKind;
  resetFileForm(true);
  toast(wasKind === "link" ? "Link add ho gaya." : "Note add ho gaya.");
}

function ticketFileTypeInfo(file) {
  const name = String((file && file.name) || "").toLowerCase();
  const mime = String((file && file.type) || "").toLowerCase();
  if (mime === "application/pdf" || /\.pdf$/.test(name)) return { mime: "application/pdf", label: "PDF" };
  if (mime === "image/jpeg" || mime === "image/jpg" || /\.jpe?g$/.test(name)) return { mime: "image/jpeg", label: "JPG" };
  if (mime === "image/png" || /\.png$/.test(name)) return { mime: "image/png", label: "PNG" };
  return null;
}

function ticketFileMime(f) {
  const info = ticketFileTypeInfo({ name: (f && (f.file_name || f.file)) || "", type: "" });
  return info ? info.mime : "application/octet-stream";
}

function ticketFileExtLabel(f) {
  const info = ticketFileTypeInfo({ name: (f && (f.file_name || f.file)) || "", type: "" });
  return info ? info.label : "FILE";
}

function ticketFileSizeText(n) {
  const v = Math.max(0, Number(n) || 0);
  if (v >= 1024 * 1024) return (v / (1024 * 1024)).toFixed(v >= 10 * 1024 * 1024 ? 0 : 1) + " MB";
  if (v >= 1024) return Math.round(v / 1024) + " KB";
  return Math.round(v) + " B";
}

function ticketFileSafeName(name) {
  const s = String(name || "ticket");
  const m = s.match(/\.([A-Za-z0-9]{1,8})$/);
  const ext = m ? "." + m[1].toLowerCase() : "";
  let base = ext ? s.slice(0, -ext.length) : s;
  base = base
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 60);
  if (!base) base = "ticket";
  return base + ext;
}

function ticketFilePath(name) {
  const d = new Date();
  const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
  return "tickets/" + stamp + "-" + Math.random().toString(36).slice(2, 8) + "-" + ticketFileSafeName(name);
}

function ghFilesConfigured() {
  const s = loadGhSyncSettings();
  return !!s.repo && !!s.token;
}

function ghFilesConfig() {
  const s = loadGhSyncSettings();
  if (!s.repo) throw new Error("Repo nahi — Backup tab mein GitHub sync repo (owner/name) save karein.");
  if (!/^[^/\s]+\/[^/\s]+$/.test(s.repo)) throw new Error("Repo owner/name format mein likhein (Backup tab).");
  if (!s.token) throw new Error("Token nahi — Backup tab mein personal access token save karein.");
  return { repo: s.repo, branch: s.branch || GH_SYNC_DEFAULTS.branch, token: s.token };
}

function updateFileUploadConfig() {
  if (!els.fileUploadForm && !els.fileUploadNoSync) return;
  const s = loadGhSyncSettings();
  const ok = !!s.repo && !!s.token;
  if (els.fileUploadNoSync) els.fileUploadNoSync.hidden = ok;
  if (els.fileUploadForm) els.fileUploadForm.hidden = !ok;
}

function setFileUploadStatus(text, tone) {
  if (!els.fileUploadStatus) return;
  els.fileUploadStatus.textContent = text;
  els.fileUploadStatus.classList.toggle("bad", tone === "bad");
  els.fileUploadStatus.classList.toggle("good", tone === "good");
}

function clearTicketUploadFields() {
  ticketFilePicked = null;
  if (els.fileUploadInput) els.fileUploadInput.value = "";
  if (els.fileUploadTitleInput) els.fileUploadTitleInput.value = "";
  if (els.fileUploadClient) els.fileUploadClient.value = "";
  if (els.fileUploadPnr) els.fileUploadPnr.value = "";
  if (els.fileUploadPicked) els.fileUploadPicked.textContent = "Koi file nahi chuni.";
  if (els.fileUploadBtn) {
    els.fileUploadBtn.textContent = "Upload file";
    els.fileUploadBtn.disabled = true;
  }
}

function onTicketFilePick() {
  const f = els.fileUploadInput && els.fileUploadInput.files && els.fileUploadInput.files[0];
  ticketFilePicked = f || null;
  setFileUploadStatus("", "");
  if (els.fileUploadPicked) {
    els.fileUploadPicked.textContent = f ? `${f.name} (${ticketFileSizeText(f.size)})` : "Koi file nahi chuni.";
  }
  if (els.fileUploadBtn) {
    els.fileUploadBtn.disabled = !f || fileUploading;
    els.fileUploadBtn.textContent = "Upload file";
  }
}

function ticketFileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result || "");
      const i = s.indexOf(",");
      resolve(i >= 0 ? s.slice(i + 1) : s);
    };
    r.onerror = () => reject(new Error("File padhi nahi ja saki."));
    r.readAsDataURL(file);
  });
}

async function uploadTicketFileToGitHub(file, cfg) {
  const b64 = await ticketFileToBase64(file);
  const path = ticketFilePath(file.name);
  const res = await ghFetchJson(ghContentsUrl({ repo: cfg.repo, path }), {
    method: "PUT",
    headers: ghHeaders(cfg.token, "application/vnd.github+json", true),
    body: JSON.stringify({
      message: "Ticket file: " + file.name,
      content: b64,
      branch: cfg.branch,
    }),
  });
  if (!res || typeof res !== "object" || !res.content) throw new Error("GitHub upload confirm nahi hua — dobara Retry upload dabayein.");
  return String((res.content && res.content.path) || path);
}

async function submitTicketFileUpload(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  if (fileUploading) return;
  const file = ticketFilePicked || (els.fileUploadInput && els.fileUploadInput.files && els.fileUploadInput.files[0]);
  if (!file) {
    setFileUploadStatus("Pehle PDF ya image choose karein.", "bad");
    return toast("Pehle PDF ya image choose karein.");
  }
  if (!ticketFileTypeInfo(file)) {
    setFileUploadStatus("Sirf PDF / JPG / PNG file chalegi.", "bad");
    return toast("Sirf PDF / JPG / PNG file chalegi.");
  }
  if (!file.size) {
    setFileUploadStatus("File khali he.", "bad");
    return toast("File khali he.");
  }
  if (file.size > TICKET_FILE_MAX) {
    const msg = `File 20 MB se bari he (${ticketFileSizeText(file.size)}).`;
    setFileUploadStatus(msg, "bad");
    return toast(msg);
  }
  if (!core) {
    setFileUploadStatus("Blood core load nahi hua — page reload karein.", "bad");
    return toast("Blood core load nahi hua — page reload karein.");
  }
  let cfg;
  try {
    cfg = ghFilesConfig();
  } catch (e) {
    const msg = (e && e.message) || "GitHub sync settings adhoori hain.";
    setFileUploadStatus(msg, "bad");
    return toast(msg);
  }
  const title = els.fileUploadTitleInput ? els.fileUploadTitleInput.value.trim() : "";
  const client = els.fileUploadClient ? els.fileUploadClient.value.trim() : "";
  const pnr = lookupClean(els.fileUploadPnr ? els.fileUploadPnr.value : "");
  fileUploading = true;
  if (els.fileUploadPick) els.fileUploadPick.disabled = true;
  if (els.fileUploadInput) els.fileUploadInput.disabled = true;
  if (els.fileUploadBtn) {
    els.fileUploadBtn.disabled = true;
    els.fileUploadBtn.textContent = "Uploading…";
  }
  setFileUploadStatus("File GitHub par upload ho rahi he…", "");
  try {
    const path = await uploadTicketFileToGitHub(file, cfg);
    const res = callCore(
      makeAction("add_file", {
        kind: "file",
        label: title || file.name,
        client,
        ref: pnr,
        detail: path,
        note: file.name,
        amount: file.size,
        saved_at: new Date().toISOString(),
      }),
      month
    );
    if (!res.ok) throw new Error(res.error || "Metadata save nahi hua.");
    render(res);
    save();
    const savedTitle = title || file.name;
    clearTicketUploadFields();
    setFileUploadStatus(`Upload ho gaya — ${savedTitle}`, "good");
    toast("File upload ho gayi.");
  } catch (e) {
    const msg = (e && e.message) || String(e);
    setFileUploadStatus("Upload fail — " + msg + " Dobara Retry upload dabayein.", "bad");
    if (els.fileUploadBtn) els.fileUploadBtn.textContent = "Retry upload";
    toast("Upload fail hua.");
  } finally {
    fileUploading = false;
    if (els.fileUploadPick) els.fileUploadPick.disabled = false;
    if (els.fileUploadInput) els.fileUploadInput.disabled = false;
    if (els.fileUploadBtn) els.fileUploadBtn.disabled = !ticketFilePicked;
  }
}

function ticketFileCacheKey(f) {
  return location.origin + "/__blood_ticket_file__/" + encodeURIComponent(f.id) + "/" + encodeURIComponent(f.file || "");
}

function ticketFileCacheRemove(f) {
  if (ticketFileMem[f.id]) delete ticketFileMem[f.id];
  if (window.caches && typeof window.caches.open === "function") {
    try {
      window.caches
        .open(TICKET_FILE_CACHE)
        .then((cache) => cache.delete(ticketFileCacheKey(f)))
        .catch(() => {});
    } catch (e) {}
  }
}

async function ticketFileGetBlob(f) {
  if (ticketFileMem[f.id]) return ticketFileMem[f.id];
  const key = ticketFileCacheKey(f);
  if (window.caches && typeof window.caches.open === "function") {
    try {
      const cache = await window.caches.open(TICKET_FILE_CACHE);
      const hit = await cache.match(key);
      if (hit) {
        const b = await hit.blob();
        ticketFileMem[f.id] = b;
        return b;
      }
    } catch (e) {}
  }
  const cfg = ghFilesConfig();
  const path = String(f.file || "").trim();
  if (!path) throw new Error("File ka path nahi mila.");
  let r;
  try {
    r = await fetch(ghContentsUrl({ repo: cfg.repo, path }) + "?ref=" + encodeURIComponent(cfg.branch), {
      method: "GET",
      headers: ghHeaders(cfg.token, "application/vnd.github.raw+json", false),
      cache: "no-store",
    });
  } catch (e) {
    throw new Error("Network error — GitHub se rabta nahi hua (" + ((e && e.message) || e) + ")");
  }
  if (!r.ok) {
    let msg = "";
    try {
      const j = JSON.parse(await r.text());
      if (j && j.message) msg = String(j.message);
    } catch (e) {}
    throw new Error(ghErrorText(r.status, msg));
  }
  const buf = await r.arrayBuffer();
  const blob = new Blob([buf], { type: ticketFileMime(f) });
  ticketFileMem[f.id] = blob;
  if (window.caches && typeof window.caches.open === "function") {
    try {
      const cache = await window.caches.open(TICKET_FILE_CACHE);
      await cache.put(key, new Response(blob, { headers: { "Content-Type": blob.type || "application/octet-stream" } }));
    } catch (e) {}
  }
  return blob;
}

function openTicketFileEntry(f) {
  if (!f || f.kind !== "file") return;
  const cached = ticketFileMem[f.id];
  if (cached) {
    const url = URL.createObjectURL(cached);
    openExternalUrl(url);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return;
  }
  let win = null;
  try {
    win = window.open("", "_blank");
  } catch (e) {
    win = null;
  }
  toast("File load ho rahi he…");
  ticketFileGetBlob(f).then(
    (blob) => {
      const url = URL.createObjectURL(blob);
      if (win && !win.closed) {
        try {
          win.opener = null;
        } catch (e) {}
        win.location.href = url;
      } else {
        location.href = url;
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast("File khul gayi.");
    },
    (e) => {
      if (win && !win.closed) {
        try {
          win.close();
        } catch (x) {}
      }
      toast("File nahi khuli — " + ((e && e.message) || e));
    }
  );
}

function downloadTicketBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name || "ticket.pdf";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    if (a.parentNode) a.parentNode.removeChild(a);
  }, 2000);
}

function ticketFileShareText(f) {
  const parts = [f.title || f.file_name || "Ticket file"];
  if (f.client) parts.push(f.client);
  if (f.pnr) parts.push("PNR " + f.pnr);
  if (f.file_name) parts.push(f.file_name);
  return parts.join(" · ");
}

async function shareTicketFileEntry(f) {
  if (!f || f.kind !== "file") return;
  toast("File tayyar ho rahi he…");
  let blob;
  try {
    blob = await ticketFileGetBlob(f);
  } catch (e) {
    return toast("File share nahi hui — " + ((e && e.message) || e));
  }
  const name = f.file_name || "ticket.pdf";
  let file = null;
  try {
    file = new File([blob], name, { type: ticketFileMime(f) });
  } catch (e) {
    file = null;
  }
  let canShareFile = false;
  try {
    canShareFile = !!(navigator.share && file && navigator.canShare && navigator.canShare({ files: [file] }));
  } catch (e) {
    canShareFile = false;
  }
  if (canShareFile) {
    try {
      await navigator.share({ files: [file] });
      toast("Share ho gaya.");
      return;
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
  }
  downloadTicketBlob(blob, name);
  const text = ticketFileShareText(f);
  copyTicketText(text);
  openExternalUrl("https://wa.me/?text=" + encodeURIComponent(text));
  toast("File download ho gayi — WhatsApp mein attach kar dein.");
}

async function deleteGitHubTicketFile(f, cfg) {
  const url = ghContentsUrl({ repo: cfg.repo, path: f.file });
  let sha = "";
  try {
    const meta = await ghFetchJson(url + "?ref=" + encodeURIComponent(cfg.branch), {
      method: "GET",
      headers: ghHeaders(cfg.token, "application/vnd.github+json", false),
      cache: "no-store",
    });
    sha = meta && meta.sha ? String(meta.sha) : "";
  } catch (e) {
    if (e.status === 404) return;
    throw e;
  }
  if (!sha) throw new Error("GitHub file ka sha nahi mila.");
  await ghFetchJson(url, {
    method: "DELETE",
    headers: ghHeaders(cfg.token, "application/vnd.github+json", true),
    body: JSON.stringify({
      message: "Delete ticket file: " + (f.file_name || f.title || f.file),
      sha,
      branch: cfg.branch,
    }),
  });
}

async function deleteTicketFileEntry(f) {
  if (!f) return;
  if (f.kind === "file") {
    const title = f.title || f.file_name || "File";
    const canRemote = ghFilesConfigured();
    const note = canRemote ? "GitHub repo se bhi hata di jayegi." : "GitHub sync settings nahi hain — file repo mein reh jayegi.";
    if (!window.confirm(`Delete this file?\n\n${title}\n\n${note}`)) return;
    if (canRemote) {
      try {
        await deleteGitHubTicketFile(f, ghFilesConfig());
      } catch (e) {
        return toast("Delete fail — " + ((e && e.message) || e));
      }
    }
    const res = callCore(makeAction("delete_file", { id: f.id }), month);
    if (!res.ok) return toast(res.error || "Delete nahi hua.");
    render(res);
    save();
    ticketFileCacheRemove(f);
    toast("File delete ho gayi.");
    return;
  }
  const what = f.kind === "link" ? "link" : "note";
  if (!window.confirm(`Delete this ${what}?\n\n${f.title}`)) return;
  const res = callCore(makeAction("delete_file", { id: f.id }), month);
  if (!res.ok) return toast(res.error || "Delete nahi hua.");
  render(res);
  save();
  toast(f.kind === "link" ? "Link delete ho gaya." : "Note delete ho gaya.");
}

function ticketFileCardHtml(f) {
  if (f.kind === "file") {
    const title = f.title || f.file_name || "File";
    const metaBits = [];
    if (f.client) metaBits.push(f.client);
    if (f.pnr) metaBits.push("PNR " + f.pnr);
    const metaLine = metaBits.join(" · ");
    return `<article class="file-card">
      <div class="file-main">
        <div class="file-title-row">
          <strong>${escapeHtml(title)}</strong>
          <span class="pill paid">${escapeHtml(ticketFileExtLabel(f))}</span>
        </div>
        ${metaLine ? `<p class="file-preview">${escapeHtml(metaLine)}</p>` : ""}
        <p class="file-preview file-url">${escapeHtml(f.file_name || "file")} · ${escapeHtml(ticketFileSizeText(f.size))}</p>
        <div class="file-saved">Saved ${escapeHtml(quoteSavedText(f.saved_at))}</div>
      </div>
      <div class="file-actions">
        <button type="button" class="btn small" data-file-open="${escapeAttr(f.id)}">Open</button>
        <button type="button" class="btn small" data-file-wa="${escapeAttr(f.id)}">WhatsApp</button>
        <button type="button" class="btn small danger" data-file-del="${escapeAttr(f.id)}">Delete</button>
      </div>
    </article>`;
  }
  const isLink = f.kind === "link";
  const title = f.title || (isLink ? f.url : "Note");
  const preview = ticketFilePreview(f);
  const openBtn = isLink ? `<button type="button" class="btn small" data-file-open="${escapeAttr(f.id)}">Open</button>` : "";
  return `<article class="file-card">
    <div class="file-main">
      <div class="file-title-row">
        <strong>${escapeHtml(title)}</strong>
        <span class="pill${isLink ? "" : " fixed"}">${isLink ? "Link" : "Note"}</span>
      </div>
      <p class="file-preview${isLink ? " file-url" : ""}">${escapeHtml(preview || "—")}</p>
      <div class="file-saved">Saved ${escapeHtml(quoteSavedText(f.saved_at))}</div>
    </div>
    <div class="file-actions">
      ${openBtn}
      <button type="button" class="btn small" data-file-copy="${escapeAttr(f.id)}">Copy</button>
      <button type="button" class="btn small" data-file-wa="${escapeAttr(f.id)}">WhatsApp</button>
      <button type="button" class="btn small danger" data-file-del="${escapeAttr(f.id)}">Delete</button>
    </div>
  </article>`;
}

function renderFiles() {
  if (!els.filesList) return;
  updateFileUploadConfig();
  const all = (Array.isArray(state.files) ? state.files.slice() : []).sort(
    (a, b) =>
      String(b.saved_at || "").localeCompare(String(a.saved_at || "")) ||
      String(b.id || "").localeCompare(String(a.id || ""))
  );
  const q = String(fileQuery || "").trim().toLowerCase();
  const shown = q
    ? all.filter((f) => [f.title, f.text, f.url, f.client, f.pnr, f.file_name].join(" ").toLowerCase().includes(q))
    : all;
  if (els.filesCount) {
    if (!all.length) els.filesCount.textContent = "";
    else if (q && shown.length !== all.length) els.filesCount.textContent = `${shown.length} of ${all.length}`;
    else els.filesCount.textContent = `${all.length} entr${all.length === 1 ? "y" : "ies"}`;
  }
  if (els.filesSearchWrap) els.filesSearchWrap.hidden = !all.length;
  if (!all.length) {
    els.filesList.innerHTML =
      '<div class="empty"><strong>Abhi koi Ticket File nahi.</strong><br>Upar se PDF/image upload karein ya link/note add karein.<br><a class="quote-empty-link" href="#fileUploadCard">Upload PDF / image</a> · <a class="quote-empty-link" href="#filesAddCard">Add link / note</a></div>';
    return;
  }
  if (!shown.length) {
    els.filesList.innerHTML = '<div class="empty">Search se koi Ticket File match nahi hui.</div>';
    return;
  }
  els.filesList.innerHTML = shown.map(ticketFileCardHtml).join("");
}

function onFilesListClick(ev) {
  const open = ev.target.closest("[data-file-open]");
  if (open) {
    const f = findTicketFile(open.getAttribute("data-file-open"));
    if (!f) return;
    if (f.kind === "file") {
      openTicketFileEntry(f);
      return;
    }
    if (f.kind !== "link") return;
    const url = ticketFileUrl(f.url);
    if (!url) return toast("Link sahi nahi he.");
    openExternalUrl(url);
    return;
  }
  const copy = ev.target.closest("[data-file-copy]");
  if (copy) {
    const f = findTicketFile(copy.getAttribute("data-file-copy"));
    if (!f) return;
    copyTicketText(f.kind === "link" ? f.url : f.text).then((ok) => {
      toast(ok ? "Copy ho gaya." : "Copy nahi hua — manually copy karein.");
    });
    return;
  }
  const wa = ev.target.closest("[data-file-wa]");
  if (wa) {
    const f = findTicketFile(wa.getAttribute("data-file-wa"));
    if (!f) return;
    if (f.kind === "file") {
      shareTicketFileEntry(f);
      return;
    }
    const body = f.kind === "link" ? f.url : f.text;
    const title = f.title || (f.kind === "link" ? "Link" : "Note");
    const text = `${title}\n\n${body}`;
    copyTicketText(text);
    openExternalUrl("https://wa.me/?text=" + encodeURIComponent(text));
    return;
  }
  const del = ev.target.closest("[data-file-del]");
  if (del) {
    const f = findTicketFile(del.getAttribute("data-file-del"));
    if (!f) return;
    deleteTicketFileEntry(f);
  }
}

function readGhSyncRaw() {
  try {
    const raw = JSON.parse(localStorage.getItem(GH_SYNC_KEY) || "null");
    if (raw && typeof raw === "object") return raw;
  } catch (e) {}
  return {};
}

function loadGhSyncSettings() {
  const raw = readGhSyncRaw();
  return {
    repo: String(raw.repo || "").trim(),
    branch: String(raw.branch || "").trim() || GH_SYNC_DEFAULTS.branch,
    path: String(raw.path || "").trim() || GH_SYNC_DEFAULTS.path,
    token: String(raw.token || "").trim(),
    lastSyncAt: Number(raw.lastSyncAt) || 0,
    lastSyncOk: !!raw.lastSyncOk,
    lastSyncMsg: String(raw.lastSyncMsg || ""),
  };
}

function writeGhSyncSettings(obj) {
  try {
    localStorage.setItem(GH_SYNC_KEY, JSON.stringify(obj));
    return true;
  } catch (e) {
    toast("GitHub sync settings save nahi hui — browser storage full ho sakti he.");
    return false;
  }
}

function fillGhSyncForm() {
  const s = loadGhSyncSettings();
  if (els.ghRepo) els.ghRepo.value = s.repo;
  if (els.ghBranch) els.ghBranch.value = s.branch;
  if (els.ghPath) els.ghPath.value = s.path;
  if (els.ghToken) els.ghToken.value = s.token;
}

function persistGhSyncForm() {
  const prev = readGhSyncRaw();
  const next = {
    repo: els.ghRepo ? els.ghRepo.value.trim() : "",
    branch: els.ghBranch ? els.ghBranch.value.trim() : "",
    path: els.ghPath ? els.ghPath.value.trim() : "",
    token: els.ghToken ? els.ghToken.value.trim() : "",
    lastSyncAt: Number(prev.lastSyncAt) || 0,
    lastSyncOk: !!prev.lastSyncOk,
    lastSyncMsg: String(prev.lastSyncMsg || ""),
  };
  writeGhSyncSettings(next);
  return next;
}

function ghSyncTimeLabel(ts) {
  const d = new Date(Number(ts) || Date.now());
  const iso = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  return `${dmy(iso)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function setGhSyncStatus(text, tone) {
  if (!els.ghSyncStatus) return;
  els.ghSyncStatus.textContent = text;
  els.ghSyncStatus.classList.toggle("bad", tone === "bad");
  els.ghSyncStatus.classList.toggle("good", tone === "good");
}

function renderGhSyncStatus() {
  const s = loadGhSyncSettings();
  if (!s.lastSyncAt) {
    setGhSyncStatus("Aakhri sync: abhi tak nahi hua.", "");
    return;
  }
  const fallback = s.lastSyncOk ? "Kamyab" : "Fail";
  setGhSyncStatus(`Aakhri sync: ${ghSyncTimeLabel(s.lastSyncAt)} — ${s.lastSyncMsg || fallback}`, s.lastSyncOk ? "good" : "bad");
}

function recordGhSync(ok, msg) {
  const prev = readGhSyncRaw();
  const ts = Date.now();
  writeGhSyncSettings(
    Object.assign({}, prev, {
      lastSyncAt: ts,
      lastSyncOk: !!ok,
      lastSyncMsg: String(msg || ""),
    })
  );
  setGhSyncStatus(`Aakhri sync: ${ghSyncTimeLabel(ts)} — ${msg}`, ok ? "good" : "bad");
}

function ghSyncConfig() {
  const s = loadGhSyncSettings();
  if (!s.repo) throw new Error("Repo nahi — pehle owner/name likhein (misal Ali122/travel-office-hisab).");
  if (!/^[^/\s]+\/[^/\s]+$/.test(s.repo)) throw new Error("Repo owner/name format mein likhein (misal Ali122/travel-office-hisab).");
  if (!s.token) throw new Error("Token nahi — pehle personal access token likhein.");
  const path = String(s.path || GH_SYNC_DEFAULTS.path).trim().replace(/^\/+|\/+$/g, "");
  if (!path) throw new Error("File path khali he — misal blood-data.json.");
  const segs = path.split("/");
  if (segs.some((seg) => !seg || seg === "." || seg === "..")) {
    throw new Error("File path sahi likhein (misal blood-data.json ya blood/blood-data.json).");
  }
  return { repo: s.repo, branch: s.branch || GH_SYNC_DEFAULTS.branch, path, token: s.token };
}

function ghBase64Encode(text) {
  return btoa(unescape(encodeURIComponent(String(text || ""))));
}

function ghPathEncoded(path) {
  return String(path || "")
    .split("/")
    .map(encodeURIComponent)
    .join("/");
}

function ghContentsUrl(cfg) {
  const parts = cfg.repo.split("/");
  return (
    "https://api.github.com/repos/" + encodeURIComponent(parts[0]) + "/" + encodeURIComponent(parts[1]) + "/contents/" + ghPathEncoded(cfg.path)
  );
}

function ghHeaders(token, accept, json) {
  const h = {
    Authorization: "token " + token,
    Accept: accept || "application/vnd.github+json",
    "User-Agent": "AB-Travels-Blood",
  };
  if (json) h["Content-Type"] = "application/json";
  return h;
}

function ghErrorText(status, message) {
  const base = String(message || "").trim();
  if (status === 401) return "Token ghalat ya expire ho gaya (401).";
  if (status === 403) return "GitHub ne permission ya rate limit rok di (403)" + (base ? " — " + base : ".");
  if (status === 404) return "Repo, branch ya file nahi mili (404)" + (base ? " — " + base : ".");
  if (status === 409) return "GitHub conflict (409)" + (base ? " — " + base : ".") + " Dobara koshish karein.";
  if (status === 422) return "Branch ya path ghalat lag raha he (422)" + (base ? " — " + base : ".");
  return (base || "GitHub error") + " (" + status + ")";
}

async function ghFetchJson(url, init) {
  let r;
  try {
    r = await fetch(url, init);
  } catch (e) {
    throw new Error("Network error — GitHub se rabta nahi hua (" + ((e && e.message) || e) + ")");
  }
  const text = await r.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (e) {}
  if (!r.ok) {
    const msg = data && data.message ? String(data.message) : "";
    const err = new Error(ghErrorText(r.status, msg));
    err.status = r.status;
    throw err;
  }
  return data;
}

async function ghFetchText(url, init) {
  let r;
  try {
    r = await fetch(url, init);
  } catch (e) {
    throw new Error("Network error — GitHub se rabta nahi hua (" + ((e && e.message) || e) + ")");
  }
  const text = await r.text();
  if (!r.ok) {
    let msg = "";
    try {
      const j = JSON.parse(text);
      if (j && j.message) msg = String(j.message);
    } catch (e) {}
    const err = new Error(ghErrorText(r.status, msg));
    err.status = r.status;
    throw err;
  }
  return text;
}

async function ghSyncPush() {
  if (ghSyncBusy) return;
  persistGhSyncForm();
  let cfg;
  try {
    cfg = ghSyncConfig();
  } catch (e) {
    setGhSyncStatus((e && e.message) || "GitHub sync settings adhoori hain.", "bad");
    return;
  }
  ghSyncBusy = true;
  if (els.ghPushBtn) els.ghPushBtn.disabled = true;
  if (els.ghPullBtn) els.ghPullBtn.disabled = true;
  setGhSyncStatus("GitHub par push ho raha he…", "");
  try {
    const json = JSON.stringify(buildBloodBackup(), null, 2);
    let sha = null;
    try {
      const meta = await ghFetchJson(ghContentsUrl(cfg) + "?ref=" + encodeURIComponent(cfg.branch), {
        method: "GET",
        headers: ghHeaders(cfg.token, "application/vnd.github+json", false),
        cache: "no-store",
      });
      sha = meta && meta.sha ? String(meta.sha) : null;
    } catch (e) {
      if (e.status !== 404) throw e;
    }
    const body = {
      message: "Blood sync " + new Date().toISOString(),
      content: ghBase64Encode(json),
      branch: cfg.branch,
    };
    if (sha) body.sha = sha;
    const put = await ghFetchJson(ghContentsUrl(cfg), {
      method: "PUT",
      headers: ghHeaders(cfg.token, "application/vnd.github+json", true),
      body: JSON.stringify(body),
    });
    const written = (put && put.content && put.content.path) || cfg.path;
    recordGhSync(true, `Push kamyab — ${written} par Blood data likh diya.`);
    toast("GitHub push kamyab ho gaya.");
  } catch (e) {
    recordGhSync(false, "Push fail — " + ((e && e.message) || e));
    toast("GitHub push fail hua.");
  } finally {
    ghSyncBusy = false;
    if (els.ghPushBtn) els.ghPushBtn.disabled = false;
    if (els.ghPullBtn) els.ghPullBtn.disabled = false;
  }
}

async function ghSyncPull() {
  if (ghSyncBusy) return;
  persistGhSyncForm();
  let cfg;
  try {
    cfg = ghSyncConfig();
  } catch (e) {
    setGhSyncStatus((e && e.message) || "GitHub sync settings adhoori hain.", "bad");
    return;
  }
  ghSyncBusy = true;
  if (els.ghPushBtn) els.ghPushBtn.disabled = true;
  if (els.ghPullBtn) els.ghPullBtn.disabled = true;
  setGhSyncStatus("GitHub se Blood data pull ho raha he…", "");
  try {
    const text = await ghFetchText(ghContentsUrl(cfg) + "?ref=" + encodeURIComponent(cfg.branch), {
      method: "GET",
      headers: ghHeaders(cfg.token, "application/vnd.github.raw+json", false),
      cache: "no-store",
    });
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      throw new Error("Repo file mein JSON ghalat he.");
    }
    const raw = parsed && typeof parsed === "object" && parsed.state && typeof parsed.state === "object" ? parsed.state : parsed;
    const imported = normalizeState(raw);
    if (!imported) throw new Error("Repo file mein Blood data nahi mila.");
    const counts = `${imported.sales.length} sales, ${imported.expenses.length} expenses, ${imported.clients.length} clients, ${imported.payments.length} receipts`;
    if (
      !window.confirm(
        `Pull Blood data?\n\nGitHub file (${cfg.path}) se is browser ka Blood data replace ho jayega (${counts}).\n\nClassic app ka data alag rehta he — us par koi asar nahi.`
      )
    ) {
      renderGhSyncStatus();
      toast("Pull cancel ho gaya.");
      return;
    }
    const oldState = state;
    const oldMonth = month;
    state = imported;
    month = monthFrom(imported);
    const res = callCore(makeAction("list"), month);
    if (!res.ok) {
      state = oldState;
      month = oldMonth;
      throw new Error(res.error || "data ghalat he.");
    }
    state = res.state;
    editingId = "";
    paySaleId = "";
    editingClientId = "";
    statementClient = "";
    save();
    render(res);
    resetForm();
    resetExpenseForm();
    resetDrawForm();
    resetFixedForm();
    resetClientForm();
    recordGhSync(true, `Pull kamyab — ${cfg.path} se Blood data load ho gaya.`);
    toast("GitHub se Blood data pull ho gaya.");
  } catch (e) {
    recordGhSync(false, "Pull fail — " + ((e && e.message) || e));
    toast("GitHub pull fail hua.");
  } finally {
    ghSyncBusy = false;
    if (els.ghPushBtn) els.ghPushBtn.disabled = false;
    if (els.ghPullBtn) els.ghPullBtn.disabled = false;
  }
}

function lookupClean(v) {
  return String(v || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function lookupPortalDefaults() {
  return [
    { n: "Meezab B2B", u: "https://b2b.meezabair.com.pk/" },
    { n: "Fly Jinnah", u: "https://www.flyjinnah.com/" },
    { n: "AirBlue", u: "https://www.airblue.com/" },
    { n: "AirSial", u: "https://www.airsial.com/" },
    { n: "Salam Air", u: "https://www.salamair.com/" },
    { n: "PIA", u: "https://www.piac.com.pk/" },
    { n: "Serene Air", u: "https://www.sereneair.com/" },
  ];
}

function normalizePortalUrl(raw) {
  const u = String(raw || "").trim();
  if (!u) return "";
  return /^https?:\/\//i.test(u) ? u : "https://" + u;
}

function loadLookupPortals() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOOKUP_PORTALS_KEY) || "null");
    if (Array.isArray(raw)) {
      return raw
        .filter((p) => p && typeof p === "object" && String(p.n || "").trim() && String(p.u || "").trim())
        .map((p) => ({ n: String(p.n).trim(), u: String(p.u).trim() }));
    }
  } catch (e) {}
  return lookupPortalDefaults();
}

function saveLookupPortals(list) {
  try {
    localStorage.setItem(LOOKUP_PORTALS_KEY, JSON.stringify(list));
  } catch (e) {
    toast("Portals save nahi hue — browser storage full ho sakti he.");
  }
}

function lookupRecent() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOOKUP_RECENT_KEY) || "[]");
    if (Array.isArray(raw)) {
      return raw
        .filter((x) => x && typeof x === "object" && String(x.code || "").trim() && String(x.pnr || "").trim())
        .map((x) => ({
          code: String(x.code).trim(),
          pnr: String(x.pnr).trim(),
          name: String(x.name || "").trim(),
          ts: Number(x.ts) || 0,
        }));
    }
  } catch (e) {}
  return [];
}

function saveLookupRecent(list) {
  try {
    localStorage.setItem(LOOKUP_RECENT_KEY, JSON.stringify(list));
  } catch (e) {
    toast("Lookup save nahi hua — browser storage full ho sakti he.");
  }
}

function addLookupRecent(code, pnr, name) {
  const list = lookupRecent().filter((x) => !(x.code === code && x.pnr === pnr));
  list.unshift({ code, pnr, name, ts: Date.now() });
  saveLookupRecent(list.slice(0, 20));
}

function fillLookupAirlines() {
  if (!els.lkAir || els.lkAir.options.length > 1) return;
  LOOKUP_AIRLINES.forEach((a) => {
    const o = document.createElement("option");
    o.value = a.c;
    o.textContent = `${a.n} (${a.c})`;
    els.lkAir.appendChild(o);
  });
}

function openExternalUrl(url) {
  const u = String(url || "").trim();
  if (!u) return;
  const w = window.open(u, "_blank");
  if (!w) location.href = u;
}

function renderLookupPortals() {
  if (!els.lkPorts) return;
  const list = loadLookupPortals();
  if (!list.length) {
    els.lkPorts.innerHTML =
      '<p class="empty">Koi portal save nahi he. Add portal se naya portal banayein ya Reset list se default portals wapas layein.</p>';
    return;
  }
  els.lkPorts.innerHTML = list
    .map(
      (p, i) =>
        '<div class="lk-port">' +
        `<button type="button" class="lk-port-go" data-portal-open="${escapeAttr(p.u)}" title="${escapeAttr(p.u)}">${escapeHtml(p.n)}</button>` +
        `<button type="button" class="lk-port-ed" data-portal-edit="${i}" title="Edit" aria-label="Edit ${escapeAttr(p.n)}">✎</button>` +
        `<button type="button" class="lk-port-del" data-portal-del="${i}" title="Remove" aria-label="Remove ${escapeAttr(p.n)}">✕</button>` +
        "</div>"
    )
    .join("");
}

function renderLookupRecent() {
  if (!els.lkRecent) return;
  const list = lookupRecent();
  if (els.lkRecentCount) els.lkRecentCount.textContent = list.length ? `${list.length} saved` : "";
  if (!list.length) {
    els.lkRecent.innerHTML =
      '<div class="empty">Abhi koi lookup nahi. Upar form se PNR lookup karein — yahan save ho jayega.</div>';
    return;
  }
  els.lkRecent.innerHTML = list
    .map((x, i) => {
      const a = LOOKUP_AIRLINES.find((y) => y.c === x.code);
      const nm = a ? a.n : x.code;
      return (
        '<div class="lk-recent-row">' +
        '<div class="lk-recent-main">' +
        `<strong>${escapeHtml(nm)}</strong>` +
        `<span class="lk-recent-pnr">${escapeHtml(x.pnr)}${x.name ? " · " + escapeHtml(x.name) : ""}</span>` +
        "</div>" +
        '<div class="lk-recent-actions">' +
        `<button type="button" class="btn small" data-lookup-open="${i}">Open</button>` +
        `<button type="button" class="btn small danger" data-lookup-del="${i}" title="Delete" aria-label="Delete ${escapeAttr(x.pnr)}">✕</button>` +
        "</div>" +
        "</div>"
      );
    })
    .join("");
}

function renderLookup() {
  renderLookupPortals();
  renderLookupRecent();
}

function lookupGo(kind) {
  const code = els.lkAir ? els.lkAir.value : "";
  const pnr = lookupClean(els.lkPnr ? els.lkPnr.value : "");
  const nm = lookupClean(els.lkName ? els.lkName.value : "");
  const msg = (t) => {
    if (els.lkMsg) els.lkMsg.textContent = t;
  };
  if (!code) return msg("Pehle airline chunein.");
  if (pnr.length < 5) return msg("PNR kam az kam 5 characters ka hota he.");
  const a = LOOKUP_AIRLINES.find((x) => x.c === code);
  if (!a) return msg("Ye airline list mein nahi he.");
  if (els.lkPnr) els.lkPnr.value = pnr;
  if (els.lkName) els.lkName.value = nm;
  addLookupRecent(code, pnr, nm);
  const txt = pnr + (nm ? " " + nm : "");
  let copy = null;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      copy = navigator.clipboard.writeText(txt);
    } catch (e) {
      copy = null;
    }
  }
  const url = kind === "s" ? a.s : a.m;
  openExternalUrl(url);
  const what = kind === "s" ? "Flight status" : "Manage booking";
  if (copy && typeof copy.then === "function") {
    copy.then(
      () => msg(`${what} khula — ${pnr} clipboard mein copy ho gaya, wahan paste karein.`),
      () => msg(`${what} khula — clipboard copy nahi hua, PNR khud paste karein.`)
    );
  } else {
    msg(`${what} khula — is browser mein clipboard copy nahi hui, PNR khud paste karein.`);
  }
  renderLookupRecent();
}

function editLookupPortal(index) {
  const list = loadLookupPortals().slice();
  const p = list[index];
  if (!p) return;
  const n = window.prompt("Portal ka naam:", p.n);
  if (n == null) return;
  const u = window.prompt("Portal ka pata (https://…):", p.u);
  if (u == null) return;
  list[index] = {
    n: String(n).trim() || p.n,
    u: normalizePortalUrl(u) || p.u,
  };
  saveLookupPortals(list);
  renderLookupPortals();
  toast("Portal update ho gaya.");
}

function addLookupPortal() {
  const n = window.prompt("Naye portal ka naam (misal Sabre):");
  if (n == null || !String(n).trim()) return;
  const u = window.prompt("Portal ka pata (https://…):");
  if (u == null) return;
  const url = normalizePortalUrl(u);
  if (!url) {
    toast("Portal ka pata khali he.");
    return;
  }
  const list = loadLookupPortals().slice();
  list.push({ n: String(n).trim(), u: url });
  saveLookupPortals(list);
  renderLookupPortals();
  toast("Portal add ho gaya.");
}

function resetLookupPortals() {
  if (!window.confirm("Portal list default par wapas le aayen?")) return;
  saveLookupPortals(lookupPortalDefaults());
  renderLookupPortals();
  toast("Portal list reset ho gayi.");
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
  saleRows = Array.isArray(res.view) ? res.view.slice() : [];
  renderList();
  renderExpenses(res.expenses);
  renderDraws(res.draws);
  renderFixes();
  renderPending(res.pending);
  renderClients();
  renderClientOptions();
  renderStatement();
  renderDashboard();
  renderQuotes();
  renderSavedInvoices();
  renderFiles();
  renderCalendar();
  renderBackupInfo();
}

function resetForm() {
  editingId = "";
  els.formTitle.textContent = "Add sale";
  els.saveBtn.textContent = "Add sale";
  els.cancel.hidden = true;
  els.form.reset();
  if (els.advanceField) els.advanceField.hidden = false;
  if (els.saleMethodField) els.saleMethodField.hidden = false;
  els.date.value = pickDate();
  els.kind.value = "Ticket";
  els.saleCost.value = "";
  els.saleSale.value = "";
  if (els.saleAdvance) els.saleAdvance.value = "";
  if (els.saleMethod) els.saleMethod.value = "Cash";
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
  if (els.saleMethodField) els.saleMethodField.hidden = true;
  if (els.saleAdvance) els.saleAdvance.value = "";
  if (els.saleMethod) els.saleMethod.value = "Cash";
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
    method: editingId ? "" : els.saleMethod ? els.saleMethod.value : "Cash",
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

function setScreen(name) {
  const screens = ["dashboard", "sales", "invoices", "expenses", "fares", "tracker", "lookup", "files", "calendar", "clients", "backup"];
  const next = screens.includes(name) ? name : "dashboard";
  activeScreen = next;
  const buttons = document.querySelectorAll("[data-screen-btn]");
  for (let i = 0; i < buttons.length; i++) {
    const on = buttons[i].getAttribute("data-screen-btn") === next;
    buttons[i].classList.toggle("on", on);
    if (on) buttons[i].setAttribute("aria-current", "page");
    else buttons[i].removeAttribute("aria-current");
  }
  const sections = document.querySelectorAll("main > section[data-screen]");
  for (let i = 0; i < sections.length; i++) {
    sections[i].classList.toggle("scr-hide", sections[i].getAttribute("data-screen") !== next);
  }
  if (next === "tracker") loadTrackers(false);
  if (next === "lookup") renderLookup();
  if (next === "files") renderFiles();
  if (window.scrollTo) window.scrollTo(0, 0);
}

async function boot() {
  if (els.tabBar) {
    els.tabBar.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-screen-btn]");
      if (!btn) return;
      setScreen(btn.getAttribute("data-screen-btn"));
    });
  }
  setScreen("dashboard");
  fillLookupAirlines();
  renderLookup();
  fillGhSyncForm();
  renderGhSyncStatus();
  if (els.date) els.date.value = today();
  if (els.cancel) els.cancel.hidden = true;
  if (els.fareDate) {
    els.fareDate.value = today();
    els.fareDate.min = today();
  }
  if (els.fareRet) {
    els.fareRet.disabled = true;
    els.fareRet.min = today();
  }
  resetForm();
  resetExpenseForm();
  resetDrawForm();
  resetFixedForm();
  resetClientForm();
  resetInvoiceForm();
  resetTrackerForm();
  resetFileForm(false);
  clearTicketUploadFields();
  setFileUploadStatus("", "");
  updateFileUploadConfig();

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
  [els.month, els.saleMonth, els.expMonth].forEach((sel) => {
    if (!sel) return;
    sel.addEventListener("change", () => setMonth(sel.value));
  });
  if (els.saleCsvBtn) els.saleCsvBtn.addEventListener("click", downloadSalesCsv);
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
      const methodEl = panel ? panel.querySelector("[data-pay-method]") : null;
      const noteEl = panel ? panel.querySelector("[data-pay-note]") : null;
      const action = makeAction("add_payment", {
        ref: id,
        date: dateEl ? dateEl.value : "",
        amount: amountEl ? Number(amountEl.value) || 0 : 0,
        note: noteEl ? noteEl.value.trim() : "",
        method: methodEl ? methodEl.value : "Cash",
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
  if (els.stmtPrintBtn) {
    els.stmtPrintBtn.addEventListener("click", () => {
      if (statementClient) openStmtDoc(statementClient);
    });
  }
  if (els.stmtBody) {
    els.stmtBody.addEventListener("click", (ev) => {
      const pr = ev.target.closest("[data-receipt-print]");
      if (pr) {
        openReceiptDoc(pr.getAttribute("data-receipt-print"));
        return;
      }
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

  if (els.saleSearch) {
    els.saleSearch.addEventListener("input", () => {
      saleQuery = els.saleSearch.value;
      renderList();
    });
  }
  if (els.saleTypeFilter) {
    els.saleTypeFilter.addEventListener("change", () => {
      saleTypeFilter = els.saleTypeFilter.value;
      renderList();
    });
  }
  if (els.salePayFilter) {
    els.salePayFilter.addEventListener("change", () => {
      salePayFilter = els.salePayFilter.value;
      renderList();
    });
  }
  if (els.saleClearFilters) {
    els.saleClearFilters.addEventListener("click", () => {
      saleQuery = "";
      saleTypeFilter = "all";
      salePayFilter = "all";
      if (els.saleSearch) els.saleSearch.value = "";
      if (els.saleTypeFilter) els.saleTypeFilter.value = "all";
      if (els.salePayFilter) els.salePayFilter.value = "all";
      renderList();
    });
  }

  if (els.invModeTicket) els.invModeTicket.addEventListener("click", () => setInvoiceMode("ticket"));
  if (els.invModeUmrah) els.invModeUmrah.addEventListener("click", () => setInvoiceMode("umrah"));
  if (els.invoiceForm) {
    els.invoiceForm.addEventListener("submit", (ev) => ev.preventDefault());
    const onInv = (ev) => {
      const t = ev.target;
      if (t && t.matches && t.matches("[data-leg-field]")) {
        const wrap = t.closest(".inv-leg");
        const idx = wrap ? Number(wrap.getAttribute("data-leg-index")) : -1;
        const field = t.getAttribute("data-leg-field");
        if (idx >= 0 && invoiceLegs[idx] && field) invoiceLegs[idx][field] = t.value;
      }
      if (t && t.matches && t.matches("[data-pax-field]")) {
        const wrap = t.closest("[data-pax-index]");
        const idx = wrap ? Number(wrap.getAttribute("data-pax-index")) : -1;
        const field = t.getAttribute("data-pax-field");
        if (idx >= 0 && invoicePassengers[idx] && field) invoicePassengers[idx][field] = t.value;
      }
      renderInvoicePreview();
    };
    els.invoiceForm.addEventListener("input", onInv);
    els.invoiceForm.addEventListener("change", onInv);
  }
  if (els.invExtraPax) {
    els.invExtraPax.addEventListener("click", (ev) => {
      const rm = ev.target.closest("[data-pax-remove]");
      if (!rm) return;
      const idx = Number(rm.getAttribute("data-pax-remove"));
      if (!Number.isInteger(idx) || idx < 0 || idx >= invoicePassengers.length) return;
      invoicePassengers.splice(idx, 1);
      renderInvoicePassengers();
      renderInvoicePreview();
    });
  }
  if (els.invAddPax) {
    els.invAddPax.addEventListener("click", () => {
      invoicePassengers.push({ name: "", nic: "" });
      renderInvoicePassengers();
      renderInvoicePreview();
    });
  }
  if (els.invLegs) {
    els.invLegs.addEventListener("click", (ev) => {
      const rm = ev.target.closest("[data-leg-remove]");
      if (!rm) return;
      const idx = Number(rm.getAttribute("data-leg-remove"));
      if (!Number.isInteger(idx) || idx < 0 || idx >= invoiceLegs.length || invoiceLegs.length <= 1) return;
      invoiceLegs.splice(idx, 1);
      renderInvoiceLegs();
      renderInvoicePreview();
    });
  }
  if (els.invAddLeg) {
    els.invAddLeg.addEventListener("click", () => {
      invoiceLegs.push(blankInvoiceLeg());
      renderInvoiceLegs();
      renderInvoicePreview();
    });
  }
  if (els.invPrintBtn) els.invPrintBtn.addEventListener("click", printInvoice);
  if (els.invPdfBtn) els.invPdfBtn.addEventListener("click", downloadInvoicePdf);
  if (els.invSaveBtn) els.invSaveBtn.addEventListener("click", saveCurrentInvoice);
  if (els.invClearBtn) {
    els.invClearBtn.addEventListener("click", () => {
      resetInvoiceForm();
      toast("Invoice form clear ho gaya.");
    });
  }

  if (els.fareForm) els.fareForm.addEventListener("submit", fareLookup);
  if (els.fareTrip) {
    els.fareTrip.addEventListener("change", () => {
      const round = els.fareTrip.value === "round";
      if (els.fareRet) {
        els.fareRet.disabled = !round;
        if (!round) els.fareRet.value = "";
      }
    });
  }
  [els.fareFrom, els.fareTo].forEach((inp) => {
    if (!inp) return;
    inp.addEventListener("input", () => {
      inp.value = inp.value.toUpperCase();
    });
  });
  if (els.fareDate) {
    els.fareDate.addEventListener("change", () => {
      if (els.fareRet && els.fareDate.value) els.fareRet.min = els.fareDate.value;
    });
  }
  if (els.fareStopBtn) {
    els.fareStopBtn.addEventListener("click", () => {
      if (fareAbort) {
        try {
          fareAbort.abort();
        } catch (e) {}
      }
    });
  }
  if (els.fareResults) {
    els.fareResults.addEventListener("click", (ev) => {
      const save = ev.target.closest("[data-fare-save]");
      if (save) {
        saveFareQuoteByIndex(Number(save.getAttribute("data-fare-save")));
        return;
      }
      const det = ev.target.closest("[data-fare-details]");
      if (det) {
        openFareDetails(Number(det.getAttribute("data-fare-details")));
        return;
      }
      const trkBtn = ev.target.closest("[data-fare-track]");
      if (trkBtn) {
        startTrackFromFare(Number(trkBtn.getAttribute("data-fare-track")));
        return;
      }
      const more = ev.target.closest("[data-fare-more]");
      if (more) {
        fareShowLimit += FARE_PAGE_STEP;
        renderFareResults();
      }
    });
    els.fareResults.addEventListener("change", (ev) => {
      const t = ev.target;
      if (t && t.id === "fareSort") {
        fareSort = t.value;
        fareShowLimit = FARE_PAGE_STEP;
        renderFareResults();
      }
    });
  }
  if (els.fareModal) {
    els.fareModal.addEventListener("click", (ev) => {
      const save = ev.target.closest("[data-fare-detail-save]");
      if (save) {
        saveFareQuoteByIndex(fareDetailIdx);
        return;
      }
      const trkBtn = ev.target.closest("[data-fare-detail-track]");
      if (trkBtn) {
        const idx = fareDetailIdx;
        closeFareModal();
        startTrackFromFare(idx);
        return;
      }
      if (ev.target === els.fareModal) closeFareModal();
    });
  }
  if (els.trkForm) els.trkForm.addEventListener("submit", submitTracker);
  if (els.trkTrip) {
    els.trkTrip.addEventListener("change", () => {
      syncTrackerTrip();
      updateTrackerPlan();
    });
  }
  if (els.trkDate) {
    els.trkDate.addEventListener("change", () => {
      if (els.trkRet && els.trkDate.value) els.trkRet.min = els.trkDate.value;
      updateTrackerPlan();
    });
  }
  if (els.trkRet) els.trkRet.addEventListener("change", updateTrackerPlan);
  if (els.trkEvery) els.trkEvery.addEventListener("change", updateTrackerPlan);
  if (els.trkUntil) {
    els.trkUntil.addEventListener("change", () => {
      updateTrackerUntilWrap();
      updateTrackerPlan();
      trk.formErr = "";
      renderTrackerFormStatus();
    });
  }
  if (els.trkUntilDate) els.trkUntilDate.addEventListener("change", updateTrackerPlan);
  [els.trkFrom, els.trkTo, els.trkFlight].forEach((inp) => {
    if (!inp) return;
    inp.addEventListener("input", () => {
      inp.value = inp.value.toUpperCase();
      if (trk.formErr) {
        trk.formErr = "";
        renderTrackerFormStatus();
      }
    });
  });
  if (els.trkCancelEdit) {
    els.trkCancelEdit.addEventListener("click", () => {
      resetTrackerForm();
      renderTrackerStatus();
    });
  }
  if (els.trkRefreshBtn) {
    els.trkRefreshBtn.addEventListener("click", () => loadTrackers(true));
  }
  if (els.trkList) els.trkList.addEventListener("click", onTrackerListClick);
  setInterval(trackerLiveTick, 30000);
  if (els.lkPortAdd) els.lkPortAdd.addEventListener("click", addLookupPortal);
  if (els.lkPortReset) els.lkPortReset.addEventListener("click", resetLookupPortals);
  if (els.lkPorts) {
    els.lkPorts.addEventListener("click", (ev) => {
      const open = ev.target.closest("[data-portal-open]");
      if (open) {
        openExternalUrl(normalizePortalUrl(open.getAttribute("data-portal-open")));
        return;
      }
      const ed = ev.target.closest("[data-portal-edit]");
      if (ed) {
        editLookupPortal(Number(ed.getAttribute("data-portal-edit")));
        return;
      }
      const del = ev.target.closest("[data-portal-del]");
      if (del) {
        const i = Number(del.getAttribute("data-portal-del"));
        const list = loadLookupPortals().slice();
        if (!list[i]) return;
        const name = list[i].n;
        list.splice(i, 1);
        saveLookupPortals(list);
        renderLookupPortals();
        toast(`${name} portal hata diya.`);
      }
    });
  }
  if (els.lkForm) {
    els.lkForm.addEventListener("submit", (ev) => {
      ev.preventDefault();
      lookupGo("m");
    });
  }
  if (els.lkGo) els.lkGo.addEventListener("click", () => lookupGo("m"));
  if (els.lkSt) els.lkSt.addEventListener("click", () => lookupGo("s"));
  [els.lkPnr, els.lkName].forEach((inp) => {
    if (!inp) return;
    inp.addEventListener("input", () => {
      inp.value = inp.value.toUpperCase();
      if (els.lkMsg && els.lkMsg.textContent) els.lkMsg.textContent = "";
    });
  });
  if (els.lkAir) {
    els.lkAir.addEventListener("change", () => {
      if (els.lkMsg && els.lkMsg.textContent) els.lkMsg.textContent = "";
    });
  }
  if (els.lkRecent) {
    els.lkRecent.addEventListener("click", (ev) => {
      const again = ev.target.closest("[data-lookup-open]");
      if (again) {
        const x = lookupRecent()[Number(again.getAttribute("data-lookup-open"))];
        if (!x) return;
        if (els.lkAir) els.lkAir.value = x.code;
        if (els.lkPnr) els.lkPnr.value = x.pnr;
        if (els.lkName) els.lkName.value = x.name || "";
        lookupGo("m");
        return;
      }
      const del = ev.target.closest("[data-lookup-del]");
      if (del) {
        const i = Number(del.getAttribute("data-lookup-del"));
        const list = lookupRecent().slice();
        if (!list[i]) return;
        list.splice(i, 1);
        saveLookupRecent(list);
        renderLookupRecent();
        toast("Lookup delete ho gaya.");
      }
    });
  }
  if (els.quotesList) {
    els.quotesList.addEventListener("click", (ev) => {
      const det = ev.target.closest("[data-quote-details]");
      if (det) {
        openQuoteDetails(det.getAttribute("data-quote-details"));
        return;
      }
      const inv = ev.target.closest("[data-quote-invoice]");
      if (inv) {
        sendQuoteToInvoice(inv.getAttribute("data-quote-invoice"));
        return;
      }
      const pr = ev.target.closest("[data-quote-print]");
      if (pr) {
        openQuoteDoc(pr.getAttribute("data-quote-print"));
        return;
      }
      const del = ev.target.closest("[data-quote-delete]");
      if (del) deleteQuote(del.getAttribute("data-quote-delete"));
    });
  }
  if (els.quoteDocModal) {
    els.quoteDocModal.addEventListener("click", (ev) => {
      if (ev.target === els.quoteDocModal) closeQuoteDoc();
    });
  }
  if (els.quoteDocClose) els.quoteDocClose.addEventListener("click", closeQuoteDoc);
  if (els.quoteDocPrintBtn) {
    els.quoteDocPrintBtn.addEventListener("click", () => {
      if (quoteDocId) printQuote(quoteDocId);
    });
  }
  if (els.quoteDocPdfBtn) {
    els.quoteDocPdfBtn.addEventListener("click", () => {
      if (quoteDocId) downloadQuotePdf(quoteDocId);
    });
  }
  if (els.receiptDocModal) {
    els.receiptDocModal.addEventListener("click", (ev) => {
      if (ev.target === els.receiptDocModal) closeReceiptDoc();
    });
  }
  if (els.receiptDocClose) els.receiptDocClose.addEventListener("click", closeReceiptDoc);
  if (els.receiptDocPrintBtn) {
    els.receiptDocPrintBtn.addEventListener("click", () => {
      if (receiptDocId) printReceipt(receiptDocId);
    });
  }
  if (els.receiptDocPdfBtn) {
    els.receiptDocPdfBtn.addEventListener("click", () => {
      if (receiptDocId) downloadReceiptPdf(receiptDocId);
    });
  }
  if (els.savedInvoicesList) {
    els.savedInvoicesList.addEventListener("click", (ev) => {
      const open = ev.target.closest("[data-si-open]");
      if (open) {
        openSavedInvoiceInForm(open.getAttribute("data-si-open"));
        return;
      }
      const pr = ev.target.closest("[data-si-print]");
      if (pr) {
        openSiDoc(pr.getAttribute("data-si-print"));
        return;
      }
      const del = ev.target.closest("[data-si-delete]");
      if (del) deleteSavedInvoice(del.getAttribute("data-si-delete"));
    });
  }
  if (els.siDocModal) {
    els.siDocModal.addEventListener("click", (ev) => {
      if (ev.target === els.siDocModal) closeSiDoc();
    });
  }
  if (els.siDocClose) els.siDocClose.addEventListener("click", closeSiDoc);
  if (els.siDocPrintBtn) {
    els.siDocPrintBtn.addEventListener("click", () => {
      if (siDocId) printSavedInvoice(siDocId);
    });
  }
  if (els.siDocPdfBtn) {
    els.siDocPdfBtn.addEventListener("click", () => {
      if (siDocId) downloadSavedInvoicePdf(siDocId);
    });
  }
  if (els.stmtDocModal) {
    els.stmtDocModal.addEventListener("click", (ev) => {
      if (ev.target === els.stmtDocModal) closeStmtDoc();
    });
  }
  if (els.stmtDocClose) els.stmtDocClose.addEventListener("click", closeStmtDoc);
  if (els.stmtDocPrintBtn) {
    els.stmtDocPrintBtn.addEventListener("click", () => {
      if (stmtDocName) printStatement(stmtDocName);
    });
  }
  if (els.stmtDocPdfBtn) {
    els.stmtDocPdfBtn.addEventListener("click", () => {
      if (stmtDocName) downloadStatementPdf(stmtDocName);
    });
  }
  if (els.dashReportModal) {
    els.dashReportModal.addEventListener("click", (ev) => {
      if (ev.target === els.dashReportModal) closeDashReport();
    });
  }
  if (els.dashReportClose) els.dashReportClose.addEventListener("click", closeDashReport);
  if (els.dashReportPrintBtn) {
    els.dashReportPrintBtn.addEventListener("click", () => {
      if (dashReportYear) printYearlyReport(dashReportYear);
    });
  }
  if (els.dashReportPdfBtn) {
    els.dashReportPdfBtn.addEventListener("click", () => {
      if (dashReportYear) downloadYearlyReportPdf(dashReportYear);
    });
  }
  if (els.fareModalClose) els.fareModalClose.addEventListener("click", closeFareModal);
  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape") return;
    if (els.quoteDocModal && !els.quoteDocModal.hidden) closeQuoteDoc();
    else if (els.receiptDocModal && !els.receiptDocModal.hidden) closeReceiptDoc();
    else if (els.siDocModal && !els.siDocModal.hidden) closeSiDoc();
    else if (els.stmtDocModal && !els.stmtDocModal.hidden) closeStmtDoc();
    else if (els.dashReportModal && !els.dashReportModal.hidden) closeDashReport();
    else if (els.fareModal && !els.fareModal.hidden) closeFareModal();
  });

  if (els.dashYear) {
    els.dashYear.addEventListener("change", () => {
      dashYear = els.dashYear.value;
      renderDashboard();
    });
  }
  if (els.dashReportBtn) {
    els.dashReportBtn.addEventListener("click", () => {
      if (dashYear !== "all") openDashReport(dashYear);
    });
  }
  if (els.dashChart) {
    const onChartPoint = (ev) => {
      const t = ev.target && ev.target.closest ? ev.target.closest("[data-chart-point]") : null;
      if (t) showDashChartPoint(t.getAttribute("data-chart-point"));
    };
    els.dashChart.addEventListener("mouseover", onChartPoint);
    els.dashChart.addEventListener("click", onChartPoint);
    els.dashChart.addEventListener("focusin", onChartPoint);
  }
  if (els.calPrev) els.calPrev.addEventListener("click", () => shiftCalendarMonth(-1));
  if (els.calNext) els.calNext.addEventListener("click", () => shiftCalendarMonth(1));
  if (els.calGrid) {
    els.calGrid.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-cal-date]");
      if (!btn) return;
      calSelected = btn.getAttribute("data-cal-date") || "";
      renderCalendar();
    });
  }
  if (els.backupDownload) els.backupDownload.addEventListener("click", downloadBackup);
  if (els.backupRestoreBtn) {
    els.backupRestoreBtn.addEventListener("click", () => {
      if (els.backupFile) els.backupFile.click();
    });
  }
  if (els.backupFile) {
    els.backupFile.addEventListener("change", () => {
      const f = els.backupFile.files && els.backupFile.files[0];
      if (f) restoreBackupFile(f);
    });
  }
  [els.ghRepo, els.ghBranch, els.ghPath, els.ghToken].forEach((inp) => {
    if (!inp) return;
    inp.addEventListener("input", persistGhSyncForm);
    inp.addEventListener("change", persistGhSyncForm);
  });
  if (els.ghPushBtn) els.ghPushBtn.addEventListener("click", ghSyncPush);
  if (els.ghPullBtn) els.ghPullBtn.addEventListener("click", ghSyncPull);
  if (els.fileForm) els.fileForm.addEventListener("submit", submitTicketFile);
  if (els.fileModeLink) els.fileModeLink.addEventListener("click", () => setFileMode("link"));
  if (els.fileModeNote) els.fileModeNote.addEventListener("click", () => setFileMode("note"));
  if (els.fileText) els.fileText.addEventListener("input", updateFileTextCount);
  if (els.fileSearch) {
    els.fileSearch.addEventListener("input", () => {
      fileQuery = els.fileSearch.value;
      renderFiles();
    });
  }
  if (els.filesList) els.filesList.addEventListener("click", onFilesListClick);
  if (els.fileUploadPick)
    els.fileUploadPick.addEventListener("click", () => {
      if (!els.fileUploadInput) return;
      els.fileUploadInput.value = "";
      els.fileUploadInput.click();
    });
  if (els.fileUploadInput) els.fileUploadInput.addEventListener("change", onTicketFilePick);
  if (els.fileUploadForm) els.fileUploadForm.addEventListener("submit", submitTicketFileUpload);
  if (els.fileUploadPnr) {
    els.fileUploadPnr.addEventListener("input", () => {
      els.fileUploadPnr.value = els.fileUploadPnr.value.toUpperCase();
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
  resetFileForm(false);

  render(callCore(makeAction("list"), month));
}

boot();
