# AB Travels — Blood edition

Classic app (`index.html` at repo root) se bilkul alag app. Ye folder sirf Blood edition ka he; Classic ki koi file ya data is se nahi badalta.

Path: `/travel-office-hisab/blood/` (Classic: `/travel-office-hisab/`)

## Features

- **Tabbed screens:** top sticky tab bar se ek waqt par ek screen dikhti he — Dashboard, Sales, Invoices, Expenses, Fares, Tracker, Lookup, Files, Calendar, Clients aur Backup. Default Dashboard khulta he; saved quote se invoice form mein bhejne ya saved invoice kholne par Invoices tab khud khul jata he.
- **Sales register:** sale add / list / edit / delete, list par client/detail/PNR/kind search, Type aur Paid/Baqi filters (selected month ke saath), selected month ke total sales, cost aur sale profit (Blood wasm se). Sales aur Expenses tabs par apna month selector bhi he (Dashboard ke month selector ke saath synced). **Download CSV** button filtered list (Date, Client, Type, Detail / PNR, Cost, Sale, Profit, Received, Baqi) ko CSV file mein download karta he.
- **Monthly expenses:** description, amount aur date ke saath kharcha add / delete.
- **Fixed monthly expenses:** Classic jaisi list (default: Office rent 70,000; Bijli ka bill; Tanker 2,000; Drinking water). Har entry ka name, monthly amount aur "Add" toggle; kisi month par "Add / fix fixed expenses" dabane se active positive entries us month ke kharche mein jure jaate hain (purani fixed entries replace hoti hain).
- **Partner nikaasi:** Umair / Sarmad ki nikaasi (date, amount, note) add / delete. Nikaasi ka total alag dikhta he.
- **Classic-like totals:** month ke liye Sales, Cost, Sale profit, Expenses, Net profit (sale profit − expenses), Umair nikaasi, Sarmad nikaasi aur Total nikaasi. Partner nikaasi net profit se minus nahi hoti (Classic ki tarah).
- **Clients:** client records (naam, phone, NIC, passport) add / edit / delete. Nayi sale ke client ka record khud bhi ban jata he; client edit par rename purani sales/receipts par bhi lag jata he.
- **Advance / partial payments:** sale add karte waqt advance likha ja sakta he; sale ke "Payment" button se baqi payment (partial ya poori) receive hoti he. Har payment ka receipt banta he aur sale ka baqi amount khud calculate hota he (payment baqi se zyada nahi ho sakti). Har receipt par Print / PDF action bhi he — AB Travels header, receipt number, date, client, sale reference, amount, payment method, note aur sale ka baqi balance ke saath A4 print / Save as PDF aur downloadable PDF export.
- **Pending summary:** sab clients ka total sale, received aur pending — total pending ke saath.
- **Client statement:** client select karne par poora ledger (sales debit, receipts credit, running balance), summary aur receipts ki list (receipt delete ke saath) dikhti he. Statement card ka **Print / PDF** (ya receipt doc jaisa preview) client ke liye A4 account statement banata he — AB Travels header, client details, total sale/received/pending aur ledger table ke saath A4 print / Save as PDF aur downloadable PDF export (`STATEMENT-<name>.pdf`).
- **Invoice:** Ticket / Umrah package toggle. Ticket mode mein passenger details (ek se zyada passengers add/remove rows ke saath — har passenger ka naam aur NIC/passport, sab live preview / A4 print / PDF par dikhte hain; ek passenger ho to invoice pehle jaisi rehti he), multiple flight legs (from/to, date, time, airline, flight number), PNR, fare breakdown (base fare, tax, other charges, discount, total, advance paid, balance), baggage aur optional notes ke saath live invoice preview. Umrah package mode mein hotel, nights, bed type, shuttle/ziyarat, price per person, child price, passengers aur advance ke saath live total/baqi calculation aur package preview. Dono modes mein A4 print / Save as PDF aur downloadable PDF export (Classic jaisa: hidden iframe print aur html2canvas + jsPDF). Invoice preview se "Save invoice" action invoice ko saved time aur summary ke saath Blood store mein save karta he.
- **Saved invoices:** saved ticket/Umrah invoices ki list (client/passenger naam, invoice date, Ticket/Umrah pill, PNR ya package summary, total aur baqi, saved time). Har card ke actions: Open in invoice form (form mein wapas load), Print / PDF (preview + A4 print / Save as PDF aur downloadable PDF export), aur Delete; koi invoice na ho to empty state Invoice form ka link deta he.
- **Price tracker:** nayi Tracker tab existing Cloudflare worker ke `/track` API par (wahi tracker store jo Classic use karti he). Form: From, To, departure date, one-way/round (return date), optional flight number, target price, check every (5 min se 24 ghante) aur kab tak (hamesha / 1 din / custom date-time); form ke neeche live plan hint aur Meezab budget line. Save par worker pehla price check karta he aur background cron price girne ya target poore hone par Telegram alert bhejta he. Tracked routes ki list har card par route, dates, latest price, pehli price se % farq, flight/every/target/low/until chips, last check aur agla check, history sparkline, error line aur actions (Check now, Edit, Pause/Resume, Stop) dikhati he; koi tracker na ho to empty state. Price Lookup ke har fare card aur fare details par **Track price** button form prefilled khol kar Tracker tab par le jata he (flight number ke saath usi flight ka departure/arrival time bhi save hota he).
- **PNR lookup & airline portals:** Lookup tab par sab airline portals ek jagah (defaults: Meezab B2B, Fly Jinnah, AirBlue, AirSial, Salam Air, PIA, Serene Air) — ek tap par khulte hain, har portal edit / add / delete aur Reset list se defaults wapas. Neeche PNR / Booking Lookup form: airline, PNR aur last name ke saath Open Manage Booking ya Open Flight Status airline ka page kholta he aur PNR + name clipboard par copy karta he. Recent lookups (aakhri 20) device par save rehte hain — Open se dobara manage booking khulta he aur delete bhi kar sakte hain; koi lookup na ho to empty state. Portals `ab_blood_portals_v1` aur recent lookups `ab_blood_lookups_v1` mein alag save hote hain.
- **Price Lookup (Meezab):** existing Cloudflare worker ke `/meezab/search` se one-way aur round-trip live PKR fares (1 adult, Economy). Fare cards mein airline, times, price, baggage aur stops; price / duration / layover sorting; "Fare details" par Classic jaisi poori itinerary (segments, flights, aircraft, layover, baggage, refundable/changeable, seats, platform). Har fare card aur details se "Save quote" (optional note ke saath).
- **Saved quotes:** Price Lookup se save kiye hue quotes ki list (route, trip/date, airline/flight numbers, price, baggage/stops chips, note, saved time). Har quote ke actions: Fare details, Invoice form mein bhejein (flight legs aur base fare prefill), Print / PDF (client ke liye A4 quote document: AB Travels header, route, trip/dates, airline aur flight numbers, price per adult, stops/baggage/refundable, note aur 7-din validity line — A4 print / Save as PDF aur downloadable PDF export), aur Delete. Koi quote na ho to empty state Price Lookup ka link deta he.
- **Booking calendar:** month prev/next controls ke saath 7-column (Mon–Sun) calendar grid; aaj ka din highlight, aur jin dino par sale ki date ya saved quote ki departure/return date ho un par dot. Din select karne par neeche us din ki bookings (sale: client, type, amount; quote: route, airline, price) dikhti hain; na ho to empty message.
- **Dashboard:** year filter ke saath year-wise aur month-wise totals (sales, profit, expenses, net profit), monthly net profit ka SVG chart (zero line, month labels, point par tap/hover se amount), Cash vs Online received payments split aur top clients. Selected year ke yearly profit & loss ka Print / PDF action bhi he — AB Travels header, year, sales, cost, sale profit, expenses, net profit aur month-wise breakdown table ke saath A4 print / Save as PDF aur downloadable PDF export.
- **Backup & restore:** poore Blood data ka JSON backup download aur file picker se restore (Blood experimental ka data Classic se alag — alag `ab_blood_sales_v1` store).
- **GitHub sync:** Backup tab par GitHub sync settings — repo (owner/name), branch, file path aur device-local personal access token (sirf is device par save hota he, backup ya sync payload mein kabhi nahi jata). **Push now** poora Blood data repo ki JSON file par likhta he; **Pull now** repo se data la kar confirm ke baad is browser ka Blood state replace karta he. Status line par aakhri sync ka waqt aur nateeja dikhta he; token ya repo na ho to saaf error. Classic ka `travelOfficeHisab` store is sync se bilkul alag rehta he.
- **Ticket Files:** nayi Files tab mein links aur notes/document text save hote hain — **Add link** (title + URL) ya **Add note / document** (title + text, max 4,000 characters, live counter). Har entry card par title, Link/Note pill, chhota preview aur saved time dikhta he; actions: Open (link), Copy, WhatsApp aur Delete. Search box title/text se filter karta he; koi entry na ho to empty state agla qadam batata he. Ye entries Blood core state (`files`) mein save hoti hain aur JSON backup/restore mein shamil hoti hain. Isi tab se **PDF / JPG / PNG (max 20 MB)** upload bhi hoti he — file GitHub repo ke `tickets/` folder mein jati he (GitHub sync settings ke repo/branch/token se) aur metadata (title, client, PNR, file name, size, saved time) Blood data mein save hoti he; file card par Open (device par cache ho kar khule), WhatsApp share aur Delete hota he. Ghalat type ya 20 MB se bari file reject hoti he, upload fail par saaf error aur Retry upload milta he; token/repo set na ho to upload button ki jagah saaf message dikhta he.
- Sab data (sales, expenses, fixes, draws, clients, payments, quotes, invoices, files) ek hi browser store `localStorage` key `ab_blood_sales_v1` mein save hota he — Classic ke `travelOfficeHisab` se alag. Purana sales-only state load par khud naye shape mein migrate ho jata he.

Build: `src/sales.blood` + tests `src/sales_tests.blood`, `wasm32-unknown-unknown` cdylib (`ab_travels_blood.wasm`). Browser shell (`index.html`, `app.js`, `app.css`) koi framework nahi — wasm load karta he, UI dikhata he, aur state localStorage mein rakhta he. Version badge `v0.23.0` aur "Blood (experimental)" label.

Wasm ABI:

```
ab_sales(input_ptr, input_len, out_ptr, out_len) -> bytes written (u32; 0xFFFFFFFF = out too small)
```

Request/response JSON (`src/sales.blood` ke `Request` / `Response` structs dekhein). State hamesha browser ke paas rehta he; Blood har action par naya state + totals + pending rows return karta he. Ops: `add`, `edit`, `delete`, `add_expense`, `delete_expense`, `add_fixed`, `edit_fixed`, `delete_fixed`, `apply_fixed`, `add_draw`, `delete_draw`, `add_client`, `edit_client`, `delete_client`, `add_payment`, `delete_payment`, `add_quote`, `delete_quote`, `add_invoice`, `delete_invoice`, `add_file`, `delete_file`, `list`.

## Local build / test

Blood 0.0.28 chahiye (Clang 16+, `wasm-ld` / `lld`):

```sh
cd blood
blood check
blood test
blood build --target wasm32-unknown-unknown --emit cdylib -o ab_travels_blood.wasm
node smoke.mjs ab_travels_blood.wasm
```

CI (`.github/workflows/blood-app.yml`) wahi steps chalata he, `blood/ab_travels_blood.wasm` commit karta he aur Pages build trigger karta he.

## Classic fallback

Header mein "Classic app" link (`../`) Classic app kholta he. Classic ka data (`travelOfficeHisab` key / uska GitHub sync) is Blood app se touch nahi hota.
