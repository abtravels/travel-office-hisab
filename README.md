# Travel Office Hisab - AB Travels

## Faster startup on hard refresh (v4.54 fix)
- `cacheAirLogos()` (31 airline logos, invoice PDF ke liye) ab page ke `load` event ke baad ~1.2s idle par chalti he. Pehle ye startup par hi 31 images fetch karti thi, is liye hard refresh/update (empty cache) par tab ka loading spinner kaafi der ghoomta rehta tha. App content foran render hota he; logos background mein cache hote hain.
- Version v4.54 hi rakha gaya (existing tests/version checks v4.54 expect karte hain).

## Answer office accounts questions (v4.54)
- AB Assistant ab Roman Urdu ya English mein office accounts ke sawal samajhta hai: route profit, pending balances/bakaya, follow-ups (booking expiry reminders, idle clients, pending payment follow-up), month comparison aur partner withdrawals (Umair/Sarmad/Father). Sawal app ke andar detect hota hai aur jawab ke figures app hi apne existing calculations (`ticketProfitReady`, `ticketProfit`, `ticketNet`, `ticketRemaining`, `pendingAging`, `monthCalc`, `partnerBalances`) se nikalta hai; AI sirf inhi figures ko date range aur breakdown ke saath samjhata hai.
- Date range sawal se samjhi jati hai: exact tareekh/dates, mahine ka naam (saal ke saath ya bina), **is/pichle mahine**, **is/pichle saal**, **pichle N mahine**, ya all-time. Pending balances aur follow-ups app ke current snapshot hain (date range un par apply nahi hota, aur jawab mein ye saaf likha hota hai). Month comparison har mahine ka `monthCalc` breakdown, shown months total aur net profit change dikhata hai.
- Jahan record mein route, cost/sale ya date missing ho, ya route text se saaf na ho, wahan app guess nahi karta: "Route unclear" sales alag gini jati hain, missing profit/date notes jawab mein aate hain, aur month change ki wajah guess nahi ki jati.
- Tests: `tests/assistant_accounts_checks.mjs` (date range parsing, route profit + unclear/missing notes, pending aging, follow-ups, month comparison totals/delta, partner withdrawals, app context wiring, worker prompt rules).
- Worker: `pricebot-worker.js` v4.36 — Cloudflare Worker redeploy karein taake accounts prompt rules live hon. App version: `APP_VER`/`#verBadge` v4.54. Blood copy stays identical to Classic (`blood/index.html`).

## Read tickets and payment documents (v4.53)
- AB Assistant ke **Doc** button se passport photo, ticket PDF/photo ya payment screenshot choose kiya ja sakta hai. Pehle permission card aata hai; **Allow & read** dabane se pehle koi OCR ya external AI call nahi hoti. Original file save nahi hoti (memory mein process hoti hai).
- Reading PDF text layer/OCR aur image OCR (OCR.space key ho to AI OCR, warna offline OCR) se hoti hai; AI extraction `/ai/extract` se fields (passenger, NIC/passport, PNR, ticket number, airline/flight, route, dates/times, payment amount/date/method/reference) nikalte hain; AI unavailable ho to local parser fallback chalta hai.
- Draft editable hota hai: unclear/missing fields gold outline + **Review** flag se highlight hote hain aur edit karte hi clear ho jate hain. Invoice draft **Open Invoice form** se existing invoice form prefill karta hai (Generate Invoice dabane tak koi record save nahi hota). Payment draft matching pending sale dikhata hai, **Review & confirm payment** se exact `apply_payment` action card banta hai; Confirm dabane tak koi payment paid nahi hoti.
- Tests: `tests/assistant_documents_checks.mjs` (Worker `/ai/extract`, local parsers, permission gate, unclear highlighting, invoice prefill, payment confirm-before-paid/privacy).
- Worker: `pricebot-worker.js` v4.35 — redeploy Cloudflare Worker for `/ai/extract`. App version: `APP_VER`/`#verBadge` v4.53. Blood copy stays identical to Classic (`blood/index.html`).

## One-command quotes from Roman Urdu (v4.52)
- AB Assistant now understands a Roman Urdu quote instruction, asks for any missing client/date/route/passenger/filter details, runs live Meezab `search_fares`, compares fares (airline, flight, times, stops, baggage, refundable) and queues a `prepare_quote` action.
- The Worker resolves the selected fare only from that fresh search result (`fare_index`); the app calculates markup and selling price using its own fare calculation (`mezComm`/`mezSellAmount`, with an optional explicit markup override). Customer quotation and WhatsApp draft contain only the selling total — never internal cost, markup breakdown, taxes or supplier/platform names.
- Quote flow keeps steps visible with **Resume** and **Cancel quote**; cancelling a draft approval pauses the flow and Resume restores a pending approval. Opening WhatsApp/sending, saving/deleting records, issuing tickets or taking payments remains behind a separate explicit Confirm action.
- Tests: `tests/assistant_quote_checks.mjs` (Worker search → compare → prepare_quote, fresh-search requirement, app markup, customer-safe text, approval gate, resume/cancel).
- Worker: `pricebot-worker.js` v4.34 — redeploy Cloudflare Worker for quote orchestration. App version: `APP_VER`/`#verBadge` v4.52. Blood copy stays identical to Classic (`blood/index.html`).

## AB Assistant personal memory, history and quote resume (v4.51)
- **Device-local chat history:** conversations are saved on this device (`ab_ai_history_v1`) and the previous single-chat history is migrated automatically. The Assistant header has **History** with search across titles/messages, open/resume, New chat and Delete. Chat history stays on the device and is not part of office sync.
- **User-approved memory:** **Memory** starts OFF. The user must allow “Remember preferences on this device” before saving a default markup (Rs/person), client airline preferences, or a message style. Every saved item can be edited, forgotten individually, or cleared all at once. Passport, NIC and payment details are rejected by the privacy filter and never stored in preferences. When allowed, saved preferences are added to the AI snapshot so quotes/messages follow them.
- **Unfinished quote resume:** fare form state (route, dates, passengers, class, filters) is saved locally as a draft. After reopening the app, the draft restores into Price Lookup and AB Assistant shows **Resume & re-check**; older fare details are shown only as stale and a fresh live Meezab search is run before prices are used again. Passport/payment fields are never included in the draft.
- Tests: `tests/assistant_memory_checks.mjs` (history migration/search/resume, opt-in memory, privacy filter, quote draft resume + fresh re-check).
- Worker: `pricebot-worker.js` v4.33 — redeploy Cloudflare Worker for the preference prompt update. App version: `APP_VER`/`#verBadge` v4.51. Blood copy stays identical to Classic (`blood/index.html`).

## UI audit fixes (v4.33)
- **Placeholder contrast:** placeholder text now uses `--muted` at full opacity, so it reaches 4.5:1 on every dark theme (was #64748b at 3.8:1).
- **Active states:** sidebar active item and selected country row use a full 1px gold ring and tint instead of a 3px inset side stripe. The slate theme FAB glow is a neutral shadow now.
- **Loading bar:** the infinite `mezLoadSlide` marquee is gone; the bar is a static gold fill.
- **Type and inputs:** forced uppercase on text inputs removed (PNR/airport fields keep their own inline uppercase); the 8.5px uppercase `.mez-vo` badge is 11px sentence case; 700 weights in app CSS and inline styles reduced to 600.
- **One accent:** selection, focus rings, links, active chips/tabs and hover borders use the gold accent; blue stays only for info chips/badges and the skip link; green and red stay semantic (paid/positive, errors). Soft green action buttons stay as designed (checked by tests/stop_search_checks.mjs).
- **Counts:** the Sales register count and its icon are quiet muted text instead of a green pill.
- Tests: all 41 Node checks, Python unittest and embed_worker --check pass. Version bump: APP_VER/#verBadge v4.33.

## Notification reliability, upload retry, quote → Ticket Files (v4.11)
- **Notifications:** Discord webhook URL ab Settings → Team notifications mein bhi daal sakte hain (Worker `DISCORD_WEBHOOK` secret ke baghair bhi, Worker redeploy ke baad). Worker ab app ke explicit Chat IDs ko KV allowlist se drop nahi karta; Telegram token na ho to sirf Telegram skip hota hai aur Discord phir bhi jata he. Result summary Settings mein dikhta hai: `Telegram: 1 sent, 1 failed (…) · Discord: ✗ HTTP 401`; `no_chats / no_token / origin` errors saaf Roman Urdu mein. Worker status page par `Discord webhook: set/missing` bhi dikhta hai.
- **File upload:** GitHub par transient fail (network/5xx/409) hone par upload khud 2 dafa retry karta he (fresh path ke sath) — pehli koshish ka fail hona ab upload rokta nahi.
- **Price Lookup quote:** Card par **WhatsApp quote** ki jagah **Add to file** button he. PC par dabane se quote Ticket Files mein note ke tor par save + sync hota he; mobile app khol kar Ticket Files se WhatsApp bhej sakte hain. Text wahi rehta he (price card jaisa, cost/tax/platform nahi).
- Worker: `pricebot-worker.js` v4.11 — **Cloudflare par redeploy zaroori** (Discord webhook input, explicit chats, status page). App GitHub Pages par khud update ho jayegi.
- Tests: `tests/notification_reliability_checks.mjs`, `tests/file_upload_retry_checks.mjs`, updated `tests/quote_checks.mjs`.
- Version bump: `APP_VER` and `#verBadge` to v4.11.

## Sale ki notification: khamoshi se ghayab hone wali wajah (v4.10)
- **Report:** "sale save ki, sirf `Sale saved` likha aaya — Telegram aur Discord par kuch nahi". App ke andar "notification gaya / nahi gaya" ka koi message bhi nahi chahiye.
- **Asli risk jo mila:** relay call `signal: AbortSignal.timeout(70000)` **unguarded** use karti thi. Purane Safari (iOS < 16.4) par ye function hota hi nahi, is liye `fetch` se pehle hi `TypeError` aata tha — aur wo `try{ tgSend(…) }catch(e){}` mein **chup** ho jata tha: na message, na error. Simulated test se confirm kiya (`AbortSignal.timeout = undefined` → `AbortSignal.timeout is not a function`).
- **Fix 1:** signal ab guarded he — `typeof AbortSignal.timeout === "function"` ho tab lage. (Baqi app pehle se guarded thi; sirf Telegram relay wali line bachi hui thi.)
- **Fix 2:** sale ka text banane mein koi ghalti ho to bhi notification nahi chhorte — sada text (`client — nayi sale dd/mm/yy`) chala dete hain, aur ghalti `tgMark` se record hoti he.
- **Fix 3 (aap ki request):** app ke andar "notification gaya / nahi gaya" wala toast **hata diya** — sale par sirf pehle jaisa `✓ Sale saved`. Nateeja ab sirf Settings → Team notifications mein dikhta he, aur wahan ab relay URL, chat IDs ki tadaad aur `notifications: on/OFF` bhi likha aata he.
- **Fix 4:** notifications off hon to Settings card par **laal line** aati he ("Notifications abhi OFF hain…"), taake ghaib notification ki wajah wahin nazar aaye (toggle `Remove` dabane par khud off ho jata he).
- **Discord ka sabab:** relay Discord par har notification bhejta he jab Worker par `DISCORD_WEBHOOK` set ho — yahan tak ke chat IDs khali hon par bhi. Test message (`sent: 2`, `failed: 0`, `discord: ok`) se confirm he. Yani jab Discord par bhi kuch nahi aaya, matlab app ne request **bheji hi nahi** thi — wohi upar wali wajahein.
- Tests: `tests/notify_expense_draw_checks.mjs` (sale text + toast khatam + guarded signal + OFF line).
- Version bump: `APP_VER` aur `#verBadge` v4.10. Worker same.

## Sale notification ka nateeja ab toast mein (v4.09)
- **Masla:** sale par notification jati thi magar dikhti kuch nahi thi — "✓ Sale saved" har soorat mein aata tha, is liye "notification aayi ya nahi" ka pata hi nahi chalta tha (aur purani cached version par to kuch jata hi nahi tha).
- **Ab:** sale save hone ke baad toast nateeja batata he — `✓ Sale saved — team ko notification bhi chali gayi.`, ya `✓ Sale saved — team notifications Settings mein off hain.`, ya laal `⚠ Sale saved, magar notification nahi gayi — Settings → Team notifications par wajah dekhein.`
- Wiring asli app mein test ki (offline, synthetic fixture, `tgSend` stub): form bhar kar Add dabane par `tgSend("Nayi sale", "QA Synthetic · Ticket · PK-300 · Rs 45,000 · 22/12/26 · Paid")` chalta he — yani code path theek he. Live relay par alag test message bheja: `sent: 2`, `failed: 0`, `discord: {ok:true}`.
- Agar sale ke baad toast purana `✓ Sale saved` hi ho (naya text na aaye) to device par **purana version** chal raha he — header mein `v4.09` dekh kar page reload karein.
- Sirf app ka change — worker same.

## Nayi sale par team notification (v4.08)
- **Masla:** Sales tab se sale add hone par Telegram (aur Discord) par kuch nahi jata tha. Settings ka toggle bhi kehta tha "manual expenses and partner withdrawals" — yani sale ki notification kabhi code mein thi hi nahi (sirf kharcha, partner ki nikasi, payment reminders aur test message `tgSend` karte thay).
- **Ab:** sale save hone ke foran baad `tgSend("Nayi sale", saleNotifyText(t))` jata he — `Sarmad Ali · Ticket · PK-300 · Rs 45,000 · 03/12/26 · Unpaid — baqi Rs 45,000`. Client, type, detail/PNR, raqam, tareekh aur paid/baqi. **Cost aur profit nahi** jate (usi chat mein staff bhi ho sakta he); sale khali ho to "cost Rs …" likha jata he.
- Sheet import (`importFromSheet`) aur staff booking par pehle ki tarah koi sale notification nahi — sirf form se dali gayi sale par.
- Discord: wohi message relay (`/notify`) ke zariye jata he, magar sirf tab jab Cloudflare Worker par **`DISCORD_WEBHOOK`** secret set ho. Telegram chat IDs khali hon to bhi Discord par chala jata he; dono na hon to relay `no_chats`/`no_token` kehta he aur Settings → Team notifications ki "Aakhri notification" line par laal wajah aati he.
- Settings: toggle ab "Notify on new sales, manual expenses and partner withdrawals" kehta he, aur card par saaf likha he ke Discord ke liye Worker par `DISCORD_WEBHOOK` chahiye.
- Tests: `tests/notify_expense_draw_checks.mjs` (sale text, paid/unpaid/baqi, cost-only, koi profit nahi, sirf ek jagah se notification, save ke baad).
- Build: `app/files.js`, `app/events.js`, `app/settings.js` + `python tools/embed_worker.py` → `index.html`. Version bump: `APP_VER` aur `#verBadge` v4.08. Worker code same (relay pehle se Discord bhejta he).

## Flexible dates: scrollable date strip (v4.07)
- The flexible-dates strip under Price Lookup now **scrolls sideways** instead of showing only ±3 days. Swiping to either end (or pressing the `‹` `›` arrows) loads and searches three more dates on that side, up to ±14 days (`MEZ_FLEX_STEP`, `MEZ_FLEX_MAX`). Every extra date is still one Meezab search, so the strip says so in its hint.
- Scrolling keeps its place: the strip re-renders on every date result, so the first visible date is remembered and restored (`anchor`); the first render centres the chosen date. Snap scrolling, a thin scrollbar and 44px arrows on touch.
- The date-searching lanes were rewritten as `mezFlexPump`/`mezFlexSettle`: two lanes pick pending dates as they appear (so new dates start searching immediately), a `Stop` (or budget cap) leaves the remaining dates marked as failed with the existing per-date retry, and a request aborted by tapping a date is retried once instead of being reported as a failure.
- Past dates are never loaded; the left side marks itself finished when it reaches today.
- Tests: `tests/fare_invoice_flex_checks.mjs` (strip build, extend both ways, ±14 day cap, past dates, wiring/CSS).
- Build: `app/fare-flex.js`, `app/base.css`, `app/fares.js` (checkbox label), `python tools/embed_worker.py` regenerated `index.html`. Version bump: `APP_VER` and `#verBadge` to v4.07. App only — worker unchanged.

## Stop search + compact buttons (v4.06)
- **Stop Meezab search:** while a search, refresh, country list or flexible-dates run is active, a compact **Stop** button appears next to the search button, in the loading card, in the country panel and in the flexible-dates card. It aborts in-flight requests, stops waiting lanes, keeps completed airport/date results and clears the pending-resume record.
- **Button hierarchy:** one quiet outlined secondary style, an ink-filled primary (no blue slabs), and soft green actions. Buttons are inline-flex and auto-width instead of full-width bars; app controls stay 32–40px with 44px touch targets. Primary buttons are no longer bright blue full-width blocks.
- Tests: `tests/stop_search_checks.mjs` plus updated contrast/fare checks.
- Version bump: `APP_VER` and `#verBadge` to v4.06.

## Hallmark design polish (v4.05)
- Design tokens lifted into theme-aware `:root` blocks (`:root[data-theme="dark"]`, `:root[data-theme="oled"]`); light, dark and tinted-OLED palettes keep accessible contrast.
- Inline SVG line icons replace emoji in the header, sidebar, bottom bar and flights menu.
- Solid, sentence-case labels; stronger focus rings; disabled controls use fill, ink and cursor; touch controls stay 32px or taller.
- Mobile Sales register uses priority cards (date, client, cost, sale, profit, status, actions) with no clipped COST column.
- Settings is grouped into collapsible sections with one filled primary action per card.
- Version bump to v4.05 (`app/state.js`, `#verBadge` in `app/shell.html`).

## Price Lookup: Layover (lowest first) sort (v4.04)
- Sort dropdown (Price Lookup results) mein naya option **`Layover (lowest first)`**.
- Har fare ka kul connection wait (segments ke `layover_min` ka jod; round trip / multi-city mein har leg ka layover bhi) chhota pehle. Jis mein layover nahi (non-stop), wo 0 — is liye sab se pehle.
- Barabar layover par price (low → high) se tie tootta he.
- `mezFareLayover(f)` — non-stop par 0, connection par layover minutes.
- Test: `tests/meezab_ui_checks.mjs` (sort + `mezFareLayover` + option).
- Build: `app/fare-cards.js`, `app/fare-results.js` badle, `python tools/embed_worker.py` se `index.html` dobara bana (v4.04). Sirf app ka change — worker same.

## Airline IDs (v4.01)
Login IDs, passwords and login links retain their original case when typed or pasted. Saved IDs and revealed passwords display the stored case.

## Workspace & fare planning (v4.00)

- **Search:** magnifier, Ctrl/⌘ + K or `/`. Search across months by name, ticket number, passport, phone, file or PNR. Select a match to jump to it. Arrow keys + Enter work in the palette. Use Customise for density and up to four device-local shortcuts (Alt + 1–4), also available on Summary.
- **History:** Settings → Automatic backup history. Up to 30 local snapshots of accounting records, clients, invoices and rates. A save burst is grouped for 1.2 seconds. Review counts, download JSON or restore; restore first takes a copy and syncs through normal account sync. Device settings, airline logins, reminders and file storage are outside these snapshots. Clearing site data removes local history. Keep external backups too.
- **Sales/Expenses:** swipe sideways without moving the table, or tap the action button. Edit/delete the selected entry. Undo restores the whole pre-change snapshot; use history for earlier states.
- **Price Lookup:** choose Multi-city, then Add flight up to five legs. Each additional flight has its own origin, destination and date. Save up to 50 searches locally. Saved searches load into the form for review. Supplier availability varies; multi-city invoice prefill still uses the first flight.
- **30-day calendar:** enter two airport codes and one-way or round-trip dates. Start a live scan explicitly. Each date is a separate Meezab request (up to two concurrent); Stop leaves in-flight requests to finish. The same return interval is kept. Tap a date for full results. Green = lowest displayed total, `*` = limited response.
- **Price history:** local live Meezab observations by itinerary, passengers, cabin and filters, up to 1,200 records over 90 days. Prices include markup at observation time. Historic prices are not booking guarantees.
- **Build:** edit the files under `app/` and `pricebot-worker.js`. Run `python tools/embed_worker.py` to regenerate the single-file `index.html` (no bundler or package install). `python tools/embed_worker.py --check` verifies the release matches its sources. Keep the generated file in the same commit. The ordered source list in `tools/embed_worker.py` preserves the existing shared browser scope. Edit the version in `app/state.js` and `app/shell.html`.

## Search, sales totals aur motion (v3.98)
- Sales: missing prices aur text search ek saath lagte hain. Count, Pax, totals aur CSV sirf nazar aane wali sales ke hain. Paid sale ki purani entry mein payments list khali ho tab bhi CSV mein full amount due nahi dikhta.
- Price Lookup: keyboard se country/airport select karte hi search submit nahi hoti. Ek waqt mein ek airport download. Resume par airline aur flexible dates yaad. Tab wapas aane par Ignav button aur Meezab timer bahal.
- Country/city: ek airport ho tab bhi leg 2 connected, exact IATA par apni leg 2 barqarar. Failed airport ka alag retry, progress bar, partial aur stale labels. Worker light retry par sirf 40 options maangta he. Capped response poori cache ko replace nahi karta.
- UI: options, swap, loading aur results par short transitions; reduced motion supported. Mobile touch targets aur keyboard focus behtar. Ayat par tap se poori translation khulti he.
- Team entry alerts: manual kharcha aur partner ki nikasi. Telegram dates: ISO date, explicit month/day aur 12pm ka hisab theek.

## UI polish: tab change, loading aur khaali list (v3.97)
- **Tab badalna:** ab browser ki apni **View Transition** chalti he (`document.startViewTransition`) — poora page ek dafa 180ms mein crossfade hota he, aur header aur neeche ki bar apni jagah rehte hain (`view-transition-name`). Jahan browser ye support nahi karta wahan purana `ab-enter` fallback; `prefers-reduced-motion` par kuch bhi nahi (jaise pehle tha).
- **Loading:** Tracker ki list mein *"Load ho raha he…"* ki jagah patli **skeleton lines** (`abSkeleton`) — data aane par wahi jagah bhar jati he, page hilta nahi.
- **Khaali list:** ab sirf ek line nahi — **line icon** + samjhaane wali line. Sales register khaali ho to usi jagah likha aata he ke *sale form neeche khula he* (dusra "New sale" button nahi — upar wala button aur form barabar hain), aur Clients / Ticket Files / Pending Payments / Tracker par bhi wahi shakl (`abEmpty`, `abIc`).
- Icons **emoji nahi, line icons** hain (inline SVG, `stroke:currentColor`) — har phone par wahi shakl aur theme ka rang khud lete hain.
- Sab kuch text-based he aur icon `aria-hidden` — screen reader ko wahi matlab milta he jo pehle milta tha.
- Naya test: `tests/ui_polish_checks.mjs`.
- Sirf app ka change — worker same.

## SS share iPhone par bhi chalti he + chhoti fixes (v3.96)
- **Masla:** Price Lookup card ki **"SS share"** pehli dafa par iPhone par nahi khulti thi: tasveer banne mein 1–2 second lagte hain aur iPhone Safari share sirf usi tap ke andar allow karta he (baad mein `NotAllowedError`). Toast kehta tha *"dobara button dabayen"* magar har dafa tasveer dobara banti thi aur phir wahi error aata tha.
- **Fix:** ab bani hui SS (PNG) yaad rehti he (`FA_SHOT_CACHE`) — doosri dafa button dabane par wohi tasveer foran, usi tap ke andar share hoti he. SS ke liye sirf html2canvas chahiye (`ensureShotLib`) — PDF library ka intezar nahi. Cache card ke content se bandha he: fares badalne par nayi SS banti he.
- **Alag flights ka jor:** flexible dates wali search par button ab nazar nahi aata aur manual ↻ bhi 2 extra search nahi chalata (v3.89 ka wada poora). Jor ka kaam chalte waqt button disabled rehta he — dabane se wohi 2 search dobara nahi chalti (budget bachta he).
- **Jor ka card:** dono tickets ek hi airline ke ho to naam ek dafa likha aata he (pehle "PIA + PIA").
- **Airport hint:** box mein typing shuru karte hi purane airport ka naam (hint) saaf ho jata he (pehle pehle harf par reh jata tha).
- Sirf app ka change — worker same.

## Alag flights ka jor ab results ke sath hi tayyar (v3.95)
- **Masla:** round trip ke **baad** do one-way search chalti thin (parallel hone par bhi 20–40 second) — user ko results mil jate thay magar jor 20–40 second baad aata tha, aur utni der mein us ko "kuch nahi hua" lagta tha.
- **Fix:** jor ki dono one-way search ab **round trip ke sath sath** shuru hoti hain (`mezMixedFetch` — `meezabLookup` mein round trip ki request se pehle). Round trip 40–70 second leta he, jor ~20–30 second — is liye jor **results ke sath hi** tayyar hota he (ya usi waqt).
- Sirf itna antar reh jaye to header note: *"Alag flights: jaane aur wapsi ki one-way prices (2 tickets) dhoondi ja rahi hain…"*.
- **Budget:** ek domestic round trip = **3 units** (round trip + 2 one-way), kyunke dono saath chalte hain.
- **Button** barqarar he (automatic fetch kisi wajah se reh jaye to), aur `MEZ_MIX_CACHE` (15 min) se wohi search dobara budget kharch nahi karti.
- Sirf app ka change — worker same.

## Alag flights ka jor: ab tez aur poora hisab (v3.94)
- **Masla:** do one-way search **ek ke baad ek** chalti thin (har ek 20–40 second) — kul 1–2 minute, is liye card bohat der baad aata tha aur "kuch nahi hua" lagta tha.
- **Fix 1 — tez:** dono search ab **ek saath** (`Promise.all`) — aadha waqt. Chalte waqt note saaf likhta he: *"Alag flights: jaane aur wapsi ki one-way prices (2 tickets) dhoondi ja rahi hain — 20–40 second lagte hain…"*.
- **Fix 2 — poora hisab:** jor milne par note mein dono one-way ka **apna fare + flight** aur sab se saste round trip se **farq**:
  *"✓ Alag flights — jaane PKR 29,700 (Pakistan International Airlines PK-300) · wapsi PKR 29,700 (… PK-309) · jor PKR 59,400 — sab se saste round trip se PKR 50 mehnga. Card list mein he (is se saste jor bhi hain, is liye wo neeche he)."*
- **Live test (KHI–ISB, 20–25 Dec 2026, 1 adult):** portal ne **330 fares** diye, sab se sasta round trip **PKR 59,350** (PIA, PK-300/PK-309). One-way: jaane **29,700.15** (PK-300), wapsi **29,700.15** (PK-309) → jor **59,400.30** = **50 mehnga**. Portal ke round trip **sirf same-airline** hote hain (cross-airline pairs = 0) — isi liye alag flights ka jor alag se dhoondna parta he.
- **Airport list:** jor domestic (dono airports Pakistan) par hi banta he; baqi routes par button/note nahi aata.
- Sirf app ka change — worker same.

## Button "kuch na karta" tha — ab hamesha kuch karta he (v3.93)
- **Masla:** v3.91/3.92 mein button dikhta tha, magar dabane par **kuch nahi hota** aur 2–3 dabaane par **ghaib** ho jata tha.
- **Asli sabab:** button `MEZ.payload` par chalta tha, jo kai halaat mein null ho jata he (naya search, country list, tab switch) — phir `mezMixedRun` foran chup-chaap wapas ho jata tha. Aur jab jor ban bhi jata tha magar **airline/stops/baggage filter** ki wajah se list se chhup jata tha, to button bhi (`MEZ.fares` mein mixed hone se) ghayib ho jata tha — "kuch nahi hua" jaisa.
- **Fix 1 — payload:** naya `mezMixPayload()` jor ke liye payload `MEZ.info` (route, dates, party, cabin) se bana leta he; `MEZ.payload` ki zaroorat nahi.
- **Fix 2 — button:** ab **nazar aane wali list** (`list`) dekhi jati he — filter ki wajah se card chhupa ho to button bhi rehta he; chalte waqt button disabled `Alag flights dhoonde ja rahe hain…` dikhata he (ghayib nahi hota).
- **Fix 3 — har natija bata he:** jor milne par **`✓ Alag flights ka jor: PKR …`** note (aur agar filter ki wajah se card chhupa he to wahi likha he); portal error par us ki asal wajah bhi brackets mein aati he; `MEZ.info` na ho to saaf note.
- **Fix 4 — views:** jor milne par page 1 + results tak scroll, taake card saamne ho.
- Sirf app ka change — worker same.

## Version ab Price Lookup ke results mein bhi (v3.92)
- Results header ki line ke akhir mein chhota **`v3.92`** likha aata he — "purana version chal raha he" ka pata wahin chal jaye (badge oper header mein hota he jo phone par scroll ho chuka hota he).
- Sirf app ka change — worker same.

## Alag flights: daba kar bhi dhoonda ja sake (v3.91)
- **Masla:** domestic round trip par 2-ticket jor **khud** dhoonda jata tha, magar kisi wajah se (budget, tab switch, portal) wo reh jaye to user ke paas karne ko kuch nahi tha.
- **Ab button:** results header mein **`＋ Alag flights (2 tickets) ka sasta jor dhoondein`** — dabane par wohi do one-way search (sirf pehla page) chal kar card list mein aa jata he; chalte waqt button `Alag flights dhoonde ja rahe hain…` dikhata he.
- Button sirf **domestic round trip** par aur jab tak jor list mein na ho dikhta he — matlab **button ka nazar aana hi naya version chalne ki nishani he** (na dikhe = purana version cached he).
- Automatic run barqarar he (button usi ko dobara chalata he); jor mile to button khud ghayab ho jata he.
- Sirf app ka change — worker same.

## Alag flights ka jor: ab nazar aata he (aur wajah bhi bata he) (v3.90)
- **Masla:** v3.89 mein domestic round trip par 2-ticket jor banta tha, magar user ko **nazar nahi aata tha** — har skip/error chup-chaap tha.
- **Ab results header mein haal likha aata he:** *"Alag flights (2 tickets) ka sab se sasta jor dhoonda ja raha he…"* (chalte waqt), aur jor na milne par **wajah**:
  - *"…Meezab ki aaj ki searches kam hein (2 chahiye)"* (budget),
  - *"…airline filter (PA) laga hua he"*,
  - *"…portal ne jawab nahi diya (↻ se dobara try karein)"*,
  - *"…ek taraf koi fare nahi aaya"*.
  - Jor mil jaye to note khud saaf ho jata he (card chip `2 tickets · alag flights` ke saath).
- **Tab switch par jor ghayab nahi hota:** jor 15 min cache se `mezMixedRestore()` ke zariye wapas list mein aa jata he (pehle host `#faMeezabResults` na milne par chup-chaap gir jata tha).
- **Country list se row dabane par bhi jor:** `mezPickDestination` ab domestic round trip par wohi 2 one-way search chalata he.
- **Budget:** ab `left < 2` par skip (pehle `< 3` — 2 bache hone par bhi chhor diya jata tha).
- Sirf app ka change — worker same.

## Domestic round trip: alag flights ka sab se sasta jor (v3.89)
- **Masla:** Price Lookup (Meezab) mein domestic round trip ke results sirf **ek hi ticket** ke jor dete thay — outbound aur return same flight/airline wale. Domestic return mein aksar **do alag tickets** (alag flights) sab se saste hote hain, lekin wo kabhi nazar nahi aate thay.
- **Fix:** domestic round trip par (dono airports Pakistan ke) app ab **dono taraf ki one-way search** bhi chalti he — `A → B` <b>departure date</b> par aur `B → A` <b>return date</b> par, dono **sirf pehla page** (`pages:1` = sab se saste fares). Sab se sasta outbound + sab se sasta return jod kar ek extra card banta he.
- **Naya card:** do legs (Outbound / Return) alag alag, price dono tickets ka **jod**, chip **`2 tickets · alag flights`**, aur dono airlines ke code (`PA + PK`), baggage `Out: …` / `Ret: …` alag, aur note: *"Do alag tickets ka jor — baggage, refund aur seat har ticket ka apna hota he."*
- List price ke hisab se sort hoti he, is liye jor apni jagah khud banta he (sab se sasta ho to pehla card).
- **Budget:** jor ke liye 2 extra search = **2 budget units** (round trip ki apni 1). Budget `left < 3` ho to jor chhor diya jata he. Jor **15 minute cache** mein rehta he, is liye wohi search dobara karne par budget kharch nahi hota.
- **Auto-refresh par koi extra kharch nahi:** jor sirf naye search aur manual ↻ par naya hota he; auto-refresh par purana jor list mein hi rehta he (refresh naye fares laata he magar `keepMix` jor bachaye rakhta he).
- **Airline filter:** jor do airlines ka ho sakta he, is liye filter dono legs ke carrier dekhta he (`mezFareCarriers`); kisi ek airline ka filter laga ho to jor us airline ke liye bhi list mein aata he.
- **Tracker:** 2 tickets wale card par "Track this flight price" button nahi (tracker ek ticket ka price track karta he).
- **Invoice prefill:** return ticket ki baggage ab us ki apni string se bharti he (`baggage_ret`) — pehle outbound wala `30KG` return par **NIL (0)** chhap deta tha; note bhi aata he *"return ki airline/baggage khud check karein"*. Per-passenger breakdown mein baggage ek hi ticket ka na joda jaye.
- **Domestic fallback:** airport list load na hui ho to bhi domestic pata chalta he (built-in PK codes list `MEZ_PK_CODES`).
- **Quote:** WhatsApp quote mein `fare quote (Round trip — 2 tickets)` aur `2 separate tickets …` ki line, baggage `outbound … · return …` alag.
- **Kahan nahi:** multi-city, flexible dates (±3 din), country search, aur airline filter wali search par ye jor nahi banaya jata.
- Sirf app ka change — worker same.

## Airport suggestions ab hamesha box ke neeche (v3.88)
- **Masla:** airport ke box mein naam likhte hi suggestions ki list mobile par box ke **oper** aa jati thi (v3.86 ka iOS-keyboard fix asar nahi hua).
- **Wajah:** list `document.body` par `position:fixed` overlay thi; keyboard khulne par iOS visual/layout viewport ki jagah badal deta he, is liye `offsetTop` / height ka hisaab ulta pad jata tha.
- **Fix:** `abDropMount` ab list ko input ke **foran baad flow** mein lagata he (`input.parentNode.insertBefore(drop, input.nextSibling)`) — koi fixed overlay nahi. Is liye list hamesha box ke neeche rehti he: keyboard khule ya na khule, page scroll ho ya na ho; card usay clip bhi nahi karta (card khud lamba ho jata he).
- **Ek waqt mein ek list:** purani list (`div[data-ab-drop]`) nayi mount hone par hat jati he; input re-render se page se nikal jaye to list bhi khud band ho jati he.
- Scroll/resize par list ka geometry hisaab ab nahi hota — sirf itna dekha jata he ke input ab bhi page par he.
- Sirf app ka change — worker same.

## Normal multi-city search leg-2 origin waisa hi rehta he (v3.76)
- **Masla:** v3.75 ke country-search fix ne normal (single-airport) multi-city search mein bhi leg-2 ka origin leg-1 ke destination se badal diya tha — user ka open-jaw (KHI → DXB + AUH → LHR) overwrite ho jata tha.
- **Fix:** Normal/single-airport search ab sirf **leg-1 ka destination** update karta he; **leg-2 ka From waisa hi** rehta he. Sirf **country/city search** (multiple airports) leg-2 ko leg-1 se connect karti he.
- Dono paths ke liye regression checks add kiye gaye. Sirf app ka change — worker same.

## Country search mein har airport ka leg-2 connection (v3.75)
- **Masla:** Multi-city country search har airport ke liye leg-1 ka destination badalti thi, lekin leg-2 ka origin sirf tab badalta tha jab purana origin match karta tha. Is liye KHI → SHJ + AUH → LHR jaisa unconnected itinerary search ho jata tha (4/5 routes broken).
- **Fix:** `mezLegsForCountry()` — har candidate airport leg-1 ka destination aur **leg-2 ka origin** dono banta he. Country list ke row pick aur single-airport path par bhi wahi.
- **SVG:** Purani uploaded SVG files ab browser window mein open nahi hoti — sirf **download** hoti hain (blob URL se script na chale).
- **Update now:** Reload se pehle invoice draft force-save hota he (typing ke doran prompt pehle jaisa nahi aata).
- **?sync=:** Link se sync URL apply karne se pehle **confirm dialog** aata he; sirf trusted `https://*.google.com` link hi chalta he.
- Sirf app ka change — worker same.

## Tracker/charity/fares fixes aur sync safety (v3.74)
- **Tracker:** Edit karte waqt until time bacha rehta he; custom end validate hota he; delete par edit clear; list live refresh hoti he.
- **Charity:** Monthly tab mein carry-forward; all-months remaining consistent; rates clamp.
- **Monthly:** Sale edit/delete/move ke baad applied months dobara apply hote hain; ticket-only months bhi apply hote hain.
- **Fares:** Airline filter worker mein enforce; country search mein multi-city legs continuous.
- **Invoice:** Draft se sirf identity fields prefill hoti hain.
- **Safety:** Sirf Google sync links trusted; SVG upload block; ids/lastBackup escape; corrupt storage ki copy rakhi jati he.
- **Update check:** Numeric compare, typing ke doran prompt nahi, reload par query string barqarar.
- **Worker:** `pricebot-worker.js` aur `staff-worker` redeploy karein (airline filter + staff changes).

## Tracker: live countdown, 1 din / custom end, 24h interval (v3.73)
- Tracker tab khula ho to "Check: … · agla check: …" har 30 second par live update hota he.
- Tracker ke end mein ab **1 din** aur **Custom (date aur time)…** options hain; custom end aaj se pehle aur departure ke baad nahi ho sakta.
- Interval list mein **24 ghante (1440 min)** option add hua; worker bhi 1440 tak allow karta he.
- **Worker:** `pricebot-worker.js` redeploy karein (24h interval clamp).

## Multi-city header aur legs save (v3.72)
- **Masla:** Price Lookup ka trip info (`trip.legs`) `MEZ.info` mein save nahi hota tha, is liye multi-city ka header route (KHI → DXB → LHR) ban nahi sakta tha aur test bhi toot raha tha.
- **Fix:** `mezApply` ab `legs` ko `MEZ.info` mein save karta he. Koi aur tabdeeli nahi.


## Version khud check hota he aur update ka prompt aata he (v3.66)
- **Masla:** app purani cached version par chalti rehti thi; naya version GitHub par aa jane ke baad bhi purana number dikhta tha jab tak Settings se "Check for Updates" na dabaya jaye.
- **Fix:** app ab **khulte hi**, **tab par wapas aane par**, window focus par, aur **har 15 minute** mein live version check karti he.
- Naya version mile to **"Update now"** ka prompt aata he; Update dabane par app cache-busted URL se latest version load kar leti he.
- **Later** dabane par usi version ke liye 12 ghante dobara prompt nahi aata, phir yaad dilata he.
- Form bharte waqt prompt nahi aata (typing khatam hone par / agle check par aa jata he). Offline ho to check chup rehta he.
- Manual **Settings → Check for Updates** button bhi barqarar he.
- Sirf app ka change — worker same.

## Summary mein net profit / ticket / Father lines wapas (v3.65)
- **Masla:** Dashboard ke month summary mein Net profit aur Ticket profit sirf "Show totals" passcode wale box mein thay, is liye bina passcode ke ghayab lagte thay. Father (Owner) withdrawal line 0 hone par bhi chhup jati thi.
- **Fix:** Summary table mein ab **Net profit**, **This month's ticket profit** aur **Father (Owner) withdrawal** hamesha normal lines ke tor par nazar aate hain. Father line 0 ho to bhi dikhti he.
- Monthly Accounts ke Breakdown mein bhi Father line hamesha visible he.
- Sirf app ka change — worker same.

## Charity accrued / paid / remaining saaf nazar aata he (v3.64)
- **Masla:** Charity ka sirf "paid" list dikhta tha; kitna sadqa bana (accrued) aur kitna baqi he, wo Monthly Accounts mein nahi tha aur Dashboard par ek chhoti line mein chhupa hua tha.
- **Fix:** Monthly Accounts ke Breakdown mein ab **Charity accrued / Charity paid / Charity remaining** teenon rows hain.
- **Dashboard:** single-month summary mein bhi wahi rows; aur Charity card ke upar ek summary table (accrued, paid, remaining) — jahan paid entries add hoti hain wahin saaf nazar aata he.
- **Formula:** remaining = accrued &minus; paid. Accrued wohi charity he jo net profit se banti he (applied month ka final; pending month ka projected).
- Sirf app ka change — worker same.

## Applied month ka split khud reconcile hota he (v3.63)
- **Masla:** mahina apply ho chuka tha, phir usi mahine mein kharche add/import hue. Charity, loan aur partners ke figures purane (apply ke waqt wale) reh gaye, is liye wo net profit se match nahi karte thay.
- **Fix:** app ab applied mahine ka **live net profit** se muqabla karta he. Agar kharche/income/sales badal chuke hain to split khud dobara lag jata he — Monthly Accounts khulte hi, month badalte hi, sync ke baad aur app load hote hi.
- Purane applied records se net profit charity/loan/partners se wapas nikal kar compare hota he; naye records mein net seedha save hota he.
- **Fixed expenses (v3.62):** Settings mein amount/naam change karte hi khud save; "Add / fix fixed monthly expenses" naya kharcha aur badli hui amount mojooda month par lagata he.
- Sirf app ka change — worker same.

## Monthly summary: charity/partners net profit par, fixed expenses auto-save (v3.62)
- **Charity aur partners ka cut:** ab hamesha **net profit** par banta he — tamam kharche, Father (Owner) ki nikasi aur Waseem commission nikalne ke baad. Kharche barhane par charity/loan/partners ka hissa khud kam ho jata he.
- **Fixed expenses:** Settings mein amount ya naam change karte hi **khud save** ho jata he (alag Save button dhoondna nahi parti; ek "Save fixed expenses" button bhi he).
- **Naya fixed kharcha:** Monthly Accounts mein "Add / fix fixed monthly expenses" dabane par ab naya kharcha bhi add hota he, badli hui amount bhi update hoti he. Pehle mahina S.months mein na ho to button kuch nahi karta tha — ab mahina khud ban jata he.
- **Applied mahina:** kharche/income badalne par us mahine ka split khud dobara lag jata he, taake charity/loan/partners purane number par na rukein.
- Sirf app ka change — worker same.

## Share par file ka naam nahi jata (v3.61)
- **Masla:** PDF share karne par WhatsApp ke message mein file ka naam caption ban kar sath jata tha.
- **Wajah:** phone ke share sheet ko file ke sath `title` bhi diya ja raha tha; WhatsApp usi ko message bana deta he.
- **Fix:** invoice PDF aur Ticket Files dono ab sirf **file** share karte hain — koi `title` ya caption nahi. Staff portal ki file share bhi isi tarah saaf ki gayi.
- Sirf app + staff portal badle — worker same.

## Mobile Sales register purani table par (v3.60)
- v3.59 ka mobile **card-row layout revert** — user pasand nahi kiya. Mobile par Sales register wapas **purani horizontal-sheet table** mein, touch scroll aur frozen `⋯` column ke sath. `sheet-m-sum` hataya.
- Desktop full-width, desktop auto-minimize, mobile menu auto-hide aur share-text fixes bilkul waisi hi rahenge.
- Sirf app ka change — worker same.

## Har tab full-width, mobile register cards (v3.59)
- Desktop par **har tab** ab poori available width leta he (pehle sirf Sales / Price Lookup). Sidebar band ho to koi khali column nahi rehta.
- **Mobile Sales register:** 12-column table ki jagah ab **card rows** hain — Client, Date, Cost, Sale, Profit, Status, Type, Detail, Pax aur Phone sab neeche tarteeb se, aur `⋯` actions card ke andar. **Sideways scroll kabhi nahi**; neeche Cost/Sale/Profit/Pax ka chhota total strip bhi he.
- **Mobile menu** bhi desktop ki tarah **5.5 second** baad khud band ho jata he; us par touch/scroll karne se timer reset hota he.
- Share captions v3.58 ki tarah file ke sath nahi jate.

## Share text hataya, Sales register full-width (v3.58)
- **Invoice share:** PDF ke sath jo "AB Travels — … — invoice attached" caption jata tha wo hata diya — share sheet par sirf PDF jati he.
- **Ticket Files share:** PDF ke sath client/PNR wala extra text nahi jata; sirf file share hoti he. Link/note ka apna content waisa hi he.
- **Desktop sidebar:** Sales tab par sidebar upar minimize rehta he, is liye register ko poori screen milti he. Header ke **☰** se sidebar neeche aata he; mouse us par ho to khula rehta he, warna **5.5 second** baad khud upar chala jata he. Mobile drawer pehle jaisa he.
- Sales register ka max-width cap hataya; 12 columns ab available width mein phailte hain.
- Sirf app ka change — worker same.

## Neeche ki bar ka overlay saaf (v3.57)
- Phone par fixed bottom bar translucent thi aur scroll ke kuch positions par tracker / invoice ka text uske peeche se cut hua nazar aata tha.
- Ab bar **opaque** he (dark aur OLED dono), uske oper **18px ka fade** he jo content ko bar mein mila deta he, aur page ka bottom safe space **92px se 108px + iPhone safe-area** kar diya gaya he — aakhri content bhi bar ke oper tak scroll ho jata he.
- Sirf app ka visual change — worker same.

## Tracker aur Meezab budget ab Durable Object mein (v3.56)
- **Masla:** automatic tracker KV par state, daily budget aur result-cache likhta tha. 5-min interval par ~1,152 KV writes/din — free 1,000 se zyada, is liye Cloudflare ka 50% operation-limit warning aata tha.
- Tracker ka **poora record** (price, history, settings) aur Meezab ka daily counter ab pehle se bound `WATCH_INDEX_DO` mein hain. Purane KV trackers pehli dafa DO use hone par khud migrate hote hain; budget bhi aaj ka purana count mehfooz rakhta he.
- Automatic tracker apna result-cache nahi likhta — har check **live Meezab search** hota he. Manual Price Lookup ka 10-minute cache barqarar he (fallback ke liye); cache se jawab sirf tab padha jata he jab caller wazeh `cache: true` bheje. Live search fail par purana fallback available na ho to saaf error aata he.
- KV ka limit ab trackers ki wajah se nahi bharta; DO ki free limits roz ke is istemaal se kaafi upar hain.
- **Worker + app dono badle** (Workers Builds `main` push par khud deploy). `APP_VER`/status `3.56`.

## Tracker har 5 min par (6 nahi) chalta he (v3.55)
- **Masla:** 5 minute wala price tracker 6 minute par check hota tha, aur card par "6 min pehle · agla aglay minute" likha rehta tha.
- **Wajah:** worker agla check pichle check ke **khatam hone** ke waqt se ginta tha. Meezab ki search 40–60 second leti he, is liye har dafa ek minute late ho jata tha.
- **Fix:** ab waqt check ke **shuru** hone se ginta he, aur 5 second ki chhoot (slack) he — cron ke 5th minute par hi check chal jata he. "Check now" bhi isi tarah schedule reset karta he.
- **App:** "Check: X min pehle" ab aakhri check ke mukammal hone ka waqt dikhata he, aur waqt aa jaye to "agla check: abhi" likhta he (pehle "aglay minute" par atka rehta tha).
- **Worker + app dono badle** (Workers Builds `main` push par khud deploy).

## Return flight aur flexible dates ki search ab fail nahi hoti (v3.54)
- **Masla:** Price Lookup mein round trip (return flight) aur "dates flexible hain" wali search aadhi dafa `fail` dikhati thi. Wajah app nahi, Worker tha: har poll par Meezab ka poora jawab (16–40 MB) JSON parse hota tha, jis se Worker ki 128 MB memory limit toot kar Cloudflare **Error 1102** de deta tha.
- **Fix (worker):** poll ka jawab ab tukron mein parha jata he aur sirf do nishan dhoonde jate hain — search mukammal hui ya nahi, aur kitne options mile. Jawab parse hi nahi hota, is liye memory limit nahi tootti.
- **Fix (worker):** pages ab **ek ek kar ke** aati hain (pehle 3 ek saath). Har page ~16 MB ka hota he; teen ek saath rakhna hi limit tor deta tha. Nateeja wohi rehta he — sab pages aate hain, koi fare drop nahi.
- **Fix (app):** agar phir bhi worker limit par ruk jaye to app khud ek dafa **halki search (sirf pehla page = sab se saste fares)** se dobara koshish karti he, aur fail hone par saaf wajah likhti he.
- **Worker + app dono badle** (Workers Builds `main` push par khud deploy).

## Kharche aur partner ki nikasi par notification (v3.53)
- **Naya kharcha:** Expenses tab se hath se dala gaya kharcha ab Telegram / Discord par jata he — `Chai · Rs 500 · 03/12/26 · Dec 2026`.
- **Raqam nikali gayi:** Umair ya Sarmad (partner tab) kuch lein to — `Umair ne Rs 20,000 liye · 03/12/26 · note`. Naam Settings wale partner naam se aata he.
- **Notification nahi jati:** mahine ke fixed kharche (kiraya, tanker …) jo app khud dalta he, Father (Owner) ki nikasi, Google Sheet import, aur kisi entry ke delete par.
- Settings → Telegram mein notifications off hon to ye bhi nahi jati.
- Sirf app badla (worker nahi).

## Fare card se WhatsApp quote (v3.51)
- Price Lookup ke har Meezab fare card par naya button **WhatsApp quote**. Dabane par client ke liye tayyar message WhatsApp mein khulta he (aap client chunte hain) aur text copy bhi ho jata he.
- Message mein: route (shehar + code), airline aur flight number, departure / arrival, stops aur via, baggage, refundable ya nahi, price aur passengers, aur daftar ke phone numbers. Round trip / multi-city mein har leg alag.
- **Price wohi jo card par dikhta he** (fare + "Tax / person"). Asal cost, tax ki raqam aur supplier / platform ka naam message mein kabhi nahi jate.
- Aakhir mein likha hota he ke rate booking confirm hone tak badal sakta he.
- v3.52: message ke shuru se salam wali line hata di — ab seedha company ke naam aur quote se shuru hota he.
- Sirf app badla (worker nahi).

## Sync ab data nahi khata: dono devices ka kaam milta he (v3.49)
- **Masla (1 Dec 2026):** December ki nayi sale save hone ke baad ghaib ho gayi, aur Paid mark ki hui ticket wapas Unpaid ho gayi. GitHub ki history se pata chala ke ek hi din mein teen dafa ek device ne doosre ka data dhak diya.
- **Wajah:** har device *poora* data GitHub par likhta tha aur jis ka waqt naya ho wohi jeet-ta tha. 1 tareekh ko app khulte hi mahine ki taqseem (`autoDistribute`) GitHub se data lene se *pehle* chal jati thi — purane data ka waqt "naya" ho jata aur wo doosre device ki nayi sales / paid marks ke upar likh diya jata. Push bhi GitHub par kisi aur ki tabdeeli dekh kar andha overwrite kar deta tha.
- **Ab:**
  - Har device yaad rakhta he ke pichhli dafa GitHub par kya tha (`localStorage` `ab_sync_base`) aur sirf apni **tabdeeliyan** (nayi entry, badli hui field, delete) GitHub ke taza data par lagata he. Ek device par Paid mark aur doosre par nayi sale — dono rehti hain.
  - Push se pehle agar GitHub par kisi aur device ne likha ho to pehle us ka data milaya jata he, phir bheja jata he. Andha overwrite khatam.
  - Mahine ki taqseem ab GitHub ka data aane ke **baad** chalti he. Dono devices ne internet ke baghair ek hi mahina taqseem kar diya ho to ek hi rakhi jati he (qarza do dafa nahi kat-ta).
  - **Pull now** ab "pehle se latest he" ko error nahi kehta (pehle "GitHub se data load nahi hua" likhta tha jab ke koi masla nahi hota tha).
- **Zaroori:** ye tab kaam karta he jab **dono devices v3.49 par hon**. Purana version (3.48 ya pehle) ab bhi poora data dhak sakta he — mobile aur PC dono par Settings → Check for Updates.
- Update ke baad pehli dafa: jo entry ek device par delete hui thi aur doosre par abhi maujood thi wo ek dafa wapas aa sakti he (us waqt tak device ko pata nahi hota ke kya delete hua tha).
- Ek hi ticket ki ek hi field dono devices par badle to jis device ne baad mein sync kiya us ki rehti he.

## Sale edit ki raqam ab wapas nahi jati (v3.48)
- **Masla:** sale ki raqam (maslan 151,000) ✏ Edit se 150,000 ki jaye to kuch dair baad wohi purani 151,000 wapas aa jati thi — ek hi device par, refresh ke baghair bhi.
- **Wajah:** edit local mein save hota tha, magar us ke baad koi sync pull (app switch, tab wapas, ya pehle bhara hua debounce push) GitHub ki purani file se wohi sale purani raqam par le jata tha. User ko lagta tha ke edit hua hi nahi.
- **Fix 1 — edited sale pull se mehfooz:** har edit par sale `__edited` waqt ka nishan rakhti he. Pull ke waqt (`syncPull`) naya `mergeEditedTickets()` chalata he: agar is device par edit hui sale remote copy se **nayi** ho to local copy rakhi jati he, warna remote (doosre device ka naya edit) hi rehta he. Sirf usi sale par asar — baqi data jaisa remote mein he waisa.
- **Fix 2 — edit foran GitHub par:** edit ke baad wahi `save()` (debounce wala push) nahi, `saveNow()` chalta he, is liye raqam turant push hoti he.
- **Fix 3 — comma wali raqam:** `150,000` / `Rs 150000` / `1 50 000` sab sahi parhe jate hain; raqam samajh na aaye to saaf toast aata he kaun sa box ghalat tha, aur kuch save nahi hota.
- **Naya test:** `tests/sale_edit_checks.mjs` — comma parsing, edited-sale-wins, newer-remote-wins aur immediate push teeno check karta he (CI mein `tests/*.mjs` ke sath chalta he).
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Sale edit: comma wali raqam bhi samjhi jati he (v3.46)
- **Masla:** sale ✏ Edit karte waqt agar raqam comma ke sath likhein (maslan `150,000`) to app usay number nahi samajhti thi aur **purani raqam hi reh jati thi** (`151,000` wapas aa jati thi). Wajah: `Number("150,000")` = NaN.
- **Fix:** ab `Rs`, comma, space sab saaf kar ke digits parse hote hain (`150000`, `Rs 1,50,000` sab chalti hain).
- Raqam phir bhi samajh na aaye to app **saaf batati he** kaun sa box (`cost`, `sale`, `adj`) ghalat tha, aur kuch save nahi hota — purani raqam waisi hi rehti he.
- **Har edit ke baad toast:** `✓ Sale update: cost … · sale … · adj …` — is se foran pata chalta he ke value sach mein lag gayi ya nahi.
- Fixed expense ka amount aur refund wale prompts bhi ab comma/space samajhte hain.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Refund, client statement, payment receipt, aur print ki gehri lines (v3.45)
- **Invoice print:** boxes aur rows ki lines print par nazar nahi aati thin (halki grey `#e5e7eb` / `#f3f4f6`). Ab print ki copy mein har halki line gehri ho jati he, aur page A4 par fit hone ke liye chhota ho to line ki motai bhi wapas poori ho jati he. Screen wali invoice aur WhatsApp wali PDF waisi hi hain.
- **↩ Refund / void:** Sales register → row par tap → **↩ Refund**. Teen cheezein poochta he: airline / supplier se kitna wapas aayega, client ka refund kitna banta he, aur tareekh. Dono ka farq aap ka service charge he.
  - Client ka payable = sale − adj − client refund. Supplier cost = cost − adj − supplier refund. Profit = sale − cost + supplier refund − client refund.
  - Misal: sale 50,000, cost 47,000, paid; airline 40,000 wapas, client ko 38,000 → profit 5,000, airline se 40,000 aana he, client ko 38,000 dena he.
  - Client ne poora na diya ho to sirf utna wapas banta he jitna us ne naye payable se zyada diya; kuch na diya ho to baqi raqam Pending mein rehti he.
  - **Pending Payments → ↩ Refunds** card: har khula refund, **💰 Airline se mila** aur **💸 Client ko diya** buttons (qiston mein bhi). Dono taraf poora ho jaye to card se nikal jata he.
  - Row menu se **✕ Refund hatao** — sale apni pehli raqmon par wapas (auto-backup + Undo).
  - Refund us mahine ka profit badalta he jis mein sale thi. Mahine ki taqseem ho chuki ho to app bata deti he ke **Re-apply split** karein.
  - Refund ke liye cost aur sale dono likhi honi chahiye. Jis sale par refund ho use Unpaid nahi kiya ja sakta (pehle refund hatayein).
- **Client statement:** Clients → **History** → **🖨 Statement** (A4 print / PDF) aur **💬 Statement** (WhatsApp). Har sale, payment, refund aur pending entry tareekh ke hisaab se, chalte balance ke saath. Balance minus ho to matlab client ko wapas dena he. WhatsApp wale message mein sirf khuli entries aur total hota he.
- **Payment receipt:** payment darj karte hi neeche patti aati he — **💬 Receipt** dabane par WhatsApp message tayyar: kitna mila, tareekh, total, ab tak mila, baqi. Sales ki payment aur Pending entries dono par.
- **Pending kitna purana he:** Pending Payments ke upar teen khane — 0–7 din, 8–30 din, 30 din se zyada. 7 din se purani har entry par din ka nishan.
- Staff portal nahi badla: wo refund nahi janta, is liye refund wali unpaid sale ka baqi wahan purana dikhega.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Wapsi ka bag "jaane jaisa", aur zyada options ka note (v3.44)
- **Saved invoice dobara kholne par** wapsi ke bag ka khana ab khali ("jaane jaisa") rehta he jab dono weight barabar hon. Pehle us mein number jam jata tha, aur jaane ka weight badalne par wapsi wala purana reh jata tha. Alag weight (ya 0 = NIL) waise hi rehta he.
- **Zyada options ka note:** portal ke paas pages ki hadd se zyada options hon to header mein *"sirf sab se saste dekhe gaye"* likha aata he. List price ke hisab se aati he, is liye jo reh jate hain wo mehnge wale hote hain — sab se sasta fare phir bhi sahi he.
- Country list se chune hue airport ke header mein ab portal ke asli options ki ginti (pehle sirf aaye hue fares ki ginti dikhti thi).
- **Asli test (21 Nov):** KHI → Indonesia round trip, 27 Dec – 20 Jan, 5 airports — sab ke fares aaye (CGK 1,527, DPS 1,550, BPN 1,382, BDO 68, HLP 1,500), 111 second mein, koi "Failed to fetch" nahi.
- Worker status page **v3.44**.

## Fare se invoice, flexible dates, aur Meezab search ke fixes (v3.43)
- **Fare card se invoice:** har Meezab fare card par **🧾 Invoice banayein** button. Route, tareekh, departure/arrival ka waqt, airline, passengers ki ginti aur checked bag (kg) invoice form mein khud bhar jate hain; round trip mein return flight bhi, aur ek stop wali flight mein connection airport aur layover ke waqt bhi. Naam, PNR aur ticket number aap likhte hain. Form mein pehle se likha naam / PNR rehta he.
  - 2 ya zyada stops: sirf pehla aur aakhri airport bharta he (form mein ek hi connection ki jagah he) — app bata deti he.
  - Multi-city: sirf pehli leg. Baggage pieces / pounds mein ho to khud likhna hota he.
- **Flexible dates:** form mein tick **"Meri dates flexible hain (±3 din)"**. Tick ho to search ke saath 7 tareekhon ki patti banti he, har tareekh ka sab se sasta fare, **sab se sasti tareekh hari**. Tareekh par tap → us din ki poori list. Round trip mein safar ki lambai wahi rehti he.
  - Meezab ek waqt mein ek hi tareekh deta he, is liye ye **6 zyada searches** hain (2-2 kar ke, halki — 2 pages). Tick na ho to koi zyada search nahi lagti.
  - Sirf ek airport ki one-way / round trip search par; country search aur multi-city mein nahi.
- **Search form:** trip / class / passengers wala box ab dates se **upar** he.
- **Meezab fixes:**
  - Zero fares par spinner hamesha chalta rehta tha — ab "Is search mein koi fare nahi mila" dikhta he (tab badalne ke baad bhi).
  - Nayi search fail ho to purane route ke results wapas aa jate thay aur error nazar nahi aata tha — ab error dikhta he.
  - Country search (maslan Indonesia round trip) mein **sab airports fail** hon to ab wajah aur "Dobara search karein" button dikhta he; pehle khali screen aur phir atka hua loading card aata tha.
  - Country list ya results ko search ke dauran ✕ se band karne par JavaScript error aata tha — ab search saaf ruk jati he.
  - Band ki hui country list auto-refresh se wapas aa jati thi.
  - Watchdog ke baad "resume" dabane par purani aur nayi search ek doosre ka haal bigaarti thin.
  - Country list se chune hue airport par "partial" / "purana data" ka nishan aur sahi fetch time; ↻ refresh ke baad row ka price bhi naya.
  - Round trip: "Non-stop only" filter aur country row ab **wapsi ke stops** bhi ginte hain.
  - Multi-city header ab pehli leg ka asli destination dikhata he (`KHI → DPS · CGK → KHI`).
  - "Korea" likhne par North Korea search hota tha — ab South Korea.
  - 5 minute ka timeout ab dobara search nahi chalata aur "Failed to fetch" ki jagah saaf message deta he.
  - Tracker: fare se banne wale tracker mein lap infants 0 ho jate thay.
- **Invoice fixes:**
  - **Sale ki row se kholi invoice sale se judti hi nahi thi** (v2.63 se): dropdown "Not linked" dikhata tha aur invoice "Saved invoices" mein chali jati thi; jis sale ki invoice pehle se thi us ki ek faltu copy ban jati thi. Ab link rehta he aur invoice usi sale ke saath save hoti he.
  - **Expenses tab adhoori invoice ka draft mita deta tha** (dono cards ki class ek thi), aur expense likhne par draft mein expense ke fields chale jate thay. Ab draft sirf invoice ke card ka he.
  - Sale ko dropdown se link karne par likhi hui flight date chup-chaap sale ki tareekh ban jati thi — ab sirf tab badalti he jab date abhi chheri na gayi ho.
  - Sale se kholi invoice mein connection date "aaj" par atak jati thi aur flight date ke saath nahi chalti thi.
  - Layover aadhi raat ke paar ho (22:30 utre, 01:15 par agli flight) to connection date ab agla din banti he aur layover ka waqt chhapta he.
  - Passengers ki ginti 1 se zyada karne par likha hua naam / NIC / seat chhupe box mein reh jata tha — ab list mein chala jata he; 2+ passengers ki invoice par purani single seat nahi chhapti.
  - Saved Umrah invoice kholne par "Child without bed" ka price box chhupa rehta tha.
- **Tracker fixes:**
  - Form mein ab **Children / Infants (lap) / Infants (seat)** hain — fare card se banne wala tracker pehle sirf adults ka price track karta tha.
  - Form re-render par khali ho jata tha (list load, fail hui save, "Check now") — ab likha hua rehta he.
  - Multi-city fare card par "Track" button nahi (tracker sirf one-way / round trip janta he; pehle pehli leg ka one-way price track hota tha).
- **Worker:** results ka koi page fail ho to ek dafa dobara try hota he; phir bhi na aaye to jawab **partial** kehlata he (pehle sab se saste fares wala page chup-chaap gir jata tha aur jawab "complete" likha aata tha). Worker status page **v3.43**.

## Contact field mein naam bhi likha ja sakta he (v3.42)
- **v3.41 ka register wala change revert** — Phone column dobara number ya `—` dikhata he. (Sirf itna rakha: agar us field mein naam likha ho to wo bina ☎ ke nazar aata he.)
- **Asli masla** sale form ka **Contact number** box tha: wo `type="tel"` tha, is liye phone ka **number keypad** khulta tha aur naam type nahi hota tha.
- Ab wo **text box** he — label **"Contact number / name"**, placeholder *"03xx-xxxxxxx ya naam"* — client ka number na ho to seedha naam likh dein (keypad bhi normal text wala aata he).
- Pending Payments ke naye entry form mein bhi wahi (`Contact number / name`).
- Register mein agar us field mein naam ho to wo naam dikhta he (☎ link sirf number par), aur empty ho to `—`.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Sale register: number na ho to Phone column mein naam (v3.41)
- Mobile par sales register mein **Phone** column khaali (`—`) dikhta tha jab client ka number nahi hota — us row ko pehchanne ka koi tareeqa nahi bachta tha (client column tak scroll karna parta).
- Ab: number ho to `☎ 03xx-…` (tap par call), **number na ho to usi jagah client ka naam** (lamba naam `…` par kat jata he, long-press par pura).
- Client ka number `clientPhoneFor` se aata he — sale par likha number ya client record ka number; dono na hon to hi naam dikhta he.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## App notifications ab Discord par bhi (v3.40)
- **Masla:** `DISCORD_WEBHOOK` set tha, tracker ke alerts Discord par ja rahe thay, magar **naya ticket / ticket file / invoice** ki notification sirf **Telegram** par aati thi.
- **Wajah:** app ki notifications `/notify` relay se jati hain, aur Discord sirf `notifyAll` (bot/tracker/reminders) mein laga hua tha — relay mein nahi.
- **Fix:** relay ab har notification **Telegram + Discord dono** par bhejta he; jawab mein dono ka nateeja aata he (`discord: {ok, error}`), aur `ok` tab bhi true hota he jab sirf Discord gaya ho.
- Agar Telegram token na ho magar `DISCORD_WEBHOOK` set ho to relay ab kaam karta he (pehle `no_token` de deta tha); Telegram chats khali hon to bhi Discord par chala jata he.
- Worker status page **v3.40**; Cloudflare build push par khud chalta he.

## "Failed to fetch" fix — country round trip (v3.39)
- **Masla:** KHI → Indonesia (country) round trip 27 Dec → 20 Jan par **"Failed to fetch"** aata tha. Ye browser ka network error he — worker ka jawab hi nahi mila, kyunke round trip / multi-city ka **har airport** 10 pages (≈2,500 options) ka bhara search hota he aur country run unhe **3 ek saath** chalata tha → worker ka memory/CPU limit toot kar connection band.
- **Fix (app):** round trip/multi ke country run mein ab **2 airports ek saath** (one-way par 3 wahi), aur har airport ki search **6 pages** (round/multi) — halki aur tez.
- **Fix (worker):** request body mein `pages` accept hota he (1–20), is liye app bina redeploy ke pages kam/zyada maang sakti he. `MEZ_MAX_PAGES` env cap barqarar he.
- **Network retry:** koi bhi "Failed to fetch" aaye to app **ek dafa khud dobara** try karti he (1.5s baad); phir bhi na ho to saaf message: *"Meezab/Worker se connection nahi bana (Failed to fetch) — internet ya worker ka masla he. Dubara try karein."*
- Sirf ek hi cheez ki qurbani: round/multi country search mein pehle 1,500 fares (6 pages) aate hain, 2,500 nahi — price ke hisab se sorted hone ki wajah se sab se saste fares usi mein hote hain.

## Country search ab round trip aur multi-city mein bhi (v3.37)
- Pehle **"To" mein country/city ka naam (UAE, Saudi Arabia, Dubai) sirf one-way** mein chalta tha; round trip / multi-city par app kehti thi "IATA code dalein".
- Ab **teeno trip types** mein: har airport ke liye **wahi trip** search hoti he — round trip par us airport ka **return fare** (origin wapas), multi-city par leg 1 ka destination badal kar baqi legs waise hi.
- Country list ka header ab trip bhi dikhata he (`Round trip · 8 airports`), aur kisi row par click karne ke baad ↻ / auto-refresh bhi **round trip / multi-city hi** dobara search karta he (pehle one-way ban jata tha).
- **Speed:** round trip / multi ka har airport bhaari search he (10 pages, 40–70s), is liye wahan **5 airports** (one-way par 8). Watchdog ab har airport ke baad reset hota he, is liye lamba run beech mein "fail" nahi dikhata.
- Budget: har airport **ek Meezab search** — 5 airports = 5 searches.
- **v3.38:** country card ka header ab **tareekh aur party** bhi dikhata he — `Round trip · 10 Dec 2026 – 20 Dec 2026 · 2 adults · 5 airports`, aur multi-city par legs (`KHI→DXB 10 Dec · DXB→LHR 15 Dec`). Help line bhi update ke country search teeno trip types mein chalta he.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Invoice form ab nahi urta + Meezab login 526 fix (v3.36)
- **Invoice draft:** iPhone par (home screen wali app) invoice likhte hue WhatsApp dekhne ke liye app switch karein to iOS page dobara load kar deta he — pehle aadhi likhi invoice (naam, PNR, sab) ur jati thi. Ab form ka har harf isi device par mehfooz rehta he (`localStorage` `ab_inv_draft`, sync nahi hota):
  - Wapas aane par form wahin se milta he — passengers ki ginti aur linked sale samet.
  - Page dobara load ho jaye aur draft 15 minute ke andar ka ho to app Sales ki jagah seedha **Invoice** tab kholta he aur batata he *"Adhoori invoice wapas aa gayi"*.
  - Wapas aane par sync ab Invoice tab ko dobara nahi banata (bani hui invoice / likha hua form waisa hi rehta he).
  - **Generate** ya **Close invoice** par draft khatam. Naya **🧹 Form khali karein** button. 12 ghante purana draft nahi aata.
- **Meezab `login: HTTP 526`:** Meezab ne 20 Nov ko apna API portal ke domain par le aaya (`b2b.meezabair.com.pk/b2b_api`); purana host `testb2bapi.meezabair.com.pk` ghalat SSL certificate dene laga. Worker ab naya address use karta he — Price Lookup aur Tracker dono isi se chalte hain.
- **Sale type** wapas sirf Ticket / Change / Umrah / Hajj (v3.35 ke Visa, Hotel, Insurance, Tour, Other hata diye).
- Worker + app dono badle.

## Kamai kahan se + phone par bare buttons (v3.35)
- **Summary → 💡 Kamai kahan se:** sales ki ginti, avg profit per sale, margin %, pending (unpaid), **har sale type ka profit** (Ticket / Umrah / Visa …) aur **sab se zyada profit dene wale 5 clients**. Neeche mashwaray: kitni sales ki cost/sale khali he, kitni par margin 2% se kam he, pending paisa. Sab numbers `Show totals` passcode ke peeche. Sirf wo sales gini jati hain jin ki cost aur sale dono likhi hon.
- **Clients → dobara rabta:** jis client ne **60+ din** se kuch nahi liya us par `⏳ N din se koi sale nahi` aata he, upar ginti aur **Sirf ye dikhayein** filter. Har client (jis ka number ho) par **💬** — WhatsApp khulta he tayyar follow-up message ke sath (naam ke sath, koi raqam nahi).
- (Sale type ke naye options v3.36 mein wapas hata diye gaye.)
- **Phone par bare buttons:** touch screen / 860px se chhoti screen par har button kam az kam 36px (bare 42px) — pehle 26px the aur ghalat button dab jata tha. Laptop par size wahi.
- **Settings shortcuts:** search ke neeche chips (Telegram, GitHub sync, Backup, Theme, Invoice, Flight prices, Passcode, Staff, Update) — ek tap par sirf wahi cards.
- 9 fields ko screen-reader naam diye (withdrawal / loan / payment dates, move-sales months, PDF text, backup list).
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Invoice: leg labels saaf + headings prominent (v3.34)
- **Bug:** connecting leg par departure ki heading sirf `CONTINUING FLIGHT` thi (return par `RETURN — CONTINUING FLIGHT`), is liye round trip invoice par lagta tha ke wo leg kisi aur trip ki he.
- Ab dono taraf ek jaisa: **`DEPARTURE — CONTINUING FLIGHT`** aur **`RETURN — CONTINUING FLIGHT`**.
- **Headings prominent:** `DEPARTURE FLIGHT` / `RETURN FLIGHT` / continuing legs ab chhote halke grey text ki jagah **coloured pill** mein hain — departure legs **blue**, return legs **teal** — taake client ek nazar mein outbound aur return alag kar le. Pill halka background + border use karta he, is liye **B&W print** par bhi saaf rehta he.
- Sirf invoice ka layout — data, fare ya print size par koi asar nahi. Worker redeploy ki zaroorat nahi.

## Summary mein profit trend + har control ka naam (v3.30)
- **Kyun:** Summary par sirf numbers aur table thi — "profit mahine-ba-mahine upar ja raha he ya neeche" ek nazar mein nahi pata chalta tha. Aur screen reader ko form ke controls ke naam nahi milte the.
- **Naya: Net profit per month line chart** (Recent months card mein, table ke upar).
  - **Zero line** — us se neeche ka point = loss month. Misal: May −12k saaf neeche dikhta he.
  - **Ek hi rang** (single series), area sirf halka wash — koi rainbow nahi.
  - **Labels sirf ahem jagah**: aakhri mahina + sab se ooncha + sab se neecha. Har point par number nahi.
  - **Table neeche barqarar** — wahi asli data he, chart sirf tasveer he.
  - **2 mahine se kam** ho to chart nahi banta (ek mahine ka number stat tile pehle se dikhata he).
  - Koi library nahi, koi animation nahi — inline SVG, `viewBox` se har width par fit.
- **Rang validator se pass karwaya, andaze se nahi:** light `#2563eb` (surface `#ffffff`), dark aur OLED `#3b82f6` (`#121c2c` / `#0b0b0e`). App ka apna `--blue #60a5fa` dark mode ke lightness band se **bahar** tha, is liye chart ka alag token `--trend-series` rakha.
- **Accessibility: har form control ka naam.** Pehle 150+ controls ke `<label>` visually mojood the magar `for=` nahi tha — screen reader unhe pehchan nahi pata tha.
  - Sab static labels ab `for="id"` se juray hue.
  - Jin controls ka koi visible label nahi (placeholder-only, ya dynamic rows) unhe `aria-label` mila — misal income/expense amount, charity, fixed expense rows, month selects.
  - Lighthouse accessibility **90 → 100**.
- **Kuch nahi toota:** cost/sale/profit, advance, pending payments, expiry reminders — sab waise hi. Sirf ek chart aur labels ka izafa.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Har device ka apna theme + file chunte hi upload (v3.29)
- **Theme ab device ka apna:** mobile par OLED aur PC par Light — ek par badalne se doosra nahi badalta. Theme ab GitHub sync wale data (`S.settings`) mein nahi, sirf us device ke `localStorage` (`ab_theme`) mein save hota he. Pehli dafa naya version khulne par jo theme pehle se tha wahi us device par pin ho jata he.
- **Ticket Files:** file chunte (ya PC par drag kar ke chhorte) hi upload shuru — alag **⬆ Upload** button hata diya. Button ka naam ab **⬆ Choose & upload file(s)**. Client / PNR / Note pehle likh dein; khali hon to file ke naam se khud bhar jate hain. Upload chal rahi ho to doosri dafa chunne par double upload nahi hoti.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Booking reminder: 5 / 10 / 15 min pehle bhi (v3.28)
- **"Kitna pehle remind"** ab dropdown nahi — chips hain, **jitne chahein ek saath** chunein: 1 din, 3 ghante, 2 ghante, 1 ghanta, 30 min, **15 min, 10 min, 5 min**, aur expire ke waqt. Default pehle jaisa 1 ghanta + 30 min.
- Hint batata he kaun se reminder aayenge — maslan 29 min baqi aur 30 + 15 + 5 chune hon to: *remind: 15 min · 5 min pehle (30 min ka waqt nikal chuka)*.
- Edit karne par purane chune hue waqt wapas chips par aa jate hain.
- Telegram message mein "1 ghanta baqi" / "15 min baqi" saaf likha hota he; reminder bhejte waqt Telegram ko lamba waqt (20s + 30s) milta he taake 5 min wala alert miss na ho.
- Worker + app dono badle.

## Plane menu + har girawat par alert (v3.27)
- **Plane button (✈) ab 3 options kholta he** — header wala (laptop) aur neeche ki bar ke beech wala (mobile) dono:
  - **🔍 Price Lookup** — fares search.
  - **📈 Flight Tracker** — Price Tracker tab (tracked routes ki ginti badge mein).
  - **⏰ Booking alerts** — Price Tracker tab khul kar seedha Booking expiry reminders card par scroll (aane wale reminders ki ginti badge mein).
  - Bahar tap ya Esc se band.
- **Rs 100 girawat par bhi alert.** Margin kam hota he, is liye pichle check se **koi bhi** girawat (Rs 1+) ho to foran Telegram — koi % hadd nahi, koi 20 min cooldown nahi. Price wahi rahe ya barhe to koi message nahi, is liye spam nahi.
  - Alert mein ab saaf likha hota he **"Rs 100 sasta"** (pehle kitna tha), aur agar tracking shuru se zyada gira ho to "Tracking shuru se: Rs 2,173 kam".
- **Worker + app dono badle.**

## Tracker alert drop na ho + chhoti girawat par bhi alert (v3.26)
- **Masla (ISB→KHI 9P-679, 19 Nov):** price 28,173 → 27,090 gira, Worker ne alert banaya magar Telegram ki ek chat tak message **8 second timeout** mein atak gaya aur dobara koi koshish nahi hui. Test se bhi yahi mila: 2 mein se 1 chat timeout.
- **Fix — delivery:** cron ke alerts ab Telegram ko 20s + 30s ka waqt dete hain (pehle 8s + 12s). Jo chat fail ho, us ke liye alert **`pendingAlert`** mein rakh liya jata he aur cron **har minute sirf usi chat ko dobara** bhejta he (5 dafa tak) — is mein Meezab search nahi lagti.
- **Fix — kab alert:** pehle sirf **3%+** girawat par alert aata tha, aur 20 minute ke andar doosri girawat chup rehti thi. Ab:
  - **1% ya Rs 300** (jo pehle ho) girawat par alert.
  - **Naya sab se kam price** (pichle alert se bhi kam) — cooldown ke andar bhi foran alert.
  - Price upar ja kar wapas aaye (naya low nahi) to 20 min cooldown pehle ki tarah.
- **App mein nazar:** har tracker card par aakhri alert ka haal — `🔔 Price gira alert 5 min pehle: ✓ Telegram 2 chat` ya laal mein `1 chat tak nahi pohncha — har minute dobara bhej rahe hain`.
- **Worker + app dono badle** (Workers Builds `main` push par khud deploy).

## Profit sirf poori sales ka + Tracker/Reminder UX (v3.25)
- **Cost ya sale 0 = profit mein nahi.** Jis sale ki cost price ya sale price abhi 0 he (likhi nahi gayi), us ka profit **na register row mein, na total, na mahine ki income, dashboard, report ya CSV** mein gina jata he. Pehle cost 0 wali sale ka poora sale price "profit" ban jata tha aur sale 0 wali sale "loss" — dono ghalat.
  - Register ke Profit column mein aisi sale par **—** dikhta he; khali Sale cell bhi **—** (sone rang) se nishan.
  - Upar ek line: `⚠ N sale(s) mein cost ya sale price khali he — in ka profit total mein nahi gina gaya`.
  - Search karne par neeche ka Profit total bhi isi qaida se banta he. Form ka hint cost + sale dono likhne tak `Profit: —` dikhata he.
  - Asli loss (dono likhe hon aur cost > sale) pehle ki tarah laal mein dikhta he.
- **Price Tracker:** laptop par **do column** (left naya tracker + tracked routes, right booking reminders). "Check every" aur "Kab tak" ab tab ke peeche chhupe nahi — hamesha saamne, aur neeche live khulasa: *Har 30 min = din mein ~48 checks · kal 9:00 pm tak (~70 checks)*; flight ki date ke baad tak tracking ho to warning, bohot zyada checks par budget warning. "Kisi din tak" ki date flight ki date se aage nahi ja sakti.
  - Tracker card par **⬇ low** (ab tak ki sab se kam price) chip, aur 6 ghante se kam baqi ho to card + 🏁 chip sone rang mein.
  - **Stop** ab app ka apna confirm dialog dikhata he (browser ka purana confirm nahi).
- **Booking expiry reminders:**
  - Alag **PNR / route** field, aur Client mein purane clients ke naam ki suggestions.
  - Har reminder par haal: `✓ 60 min · 30 min pehle` (Worker par alarm laga) ya `⚠ Alarm nahi laga — dobara` (ek tap par retry). Pehle alarm fail hone par bhi "Reminder set" likha aata tha.
  - 3 ghante se kam baqi = laal card.
  - **Edit** ab wohi form bhar deta he (date picker ke sath) — pehle `dd/mm/yy HH:MM` likhne wala prompt tha jo mobile par mushkil tha. Cancel button bhi.
  - Ek hi client + waqt ka reminder do dafa nahi lagta; guzre hue reminders **🧹 Saaf karein** se ek tap mein hat jate hain.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Sale form mein advance / abhi mila hua (v3.24)
- **Masla:** client poori raqam ek dafa nahi deta. Misal: sale 66,000 ki, client ne 26,000 diye. App sirf **Paid / Unpaid** janta tha — 26,000 likhne ki jagah nahi thi, is liye ya poora Paid dabana parta (aur 40,000 gum ho jate) ya poora Unpaid chhodna parta (aur 66,000 pending dikhta).
- **Ab sale form mein do nayi cheezein:**
  - **Advance received now (Rs)** — client ne abhi kitne diye.
  - **Advance date** — default aaj.
- **Field ke neeche live hint:** *"✓ Abhi mila: Rs 26,000 · baqi Rs 40,000 Pending Payments mein jayega."*
- **Baqi khud Pending Payments mein** — 26,000 `payments[]` mein advance ke tor par darj hota he, is liye 40,000 seedha **Pending Payments**, dashboard ke bakaya aur client ke khatay mein aata he. Alag se kuch karna nahi parta.
- **Status select ki jagah advance chalta he (jab advance likha ho):**
  - advance kam → **Unpaid** + baqi amount (khud)
  - advance poora → **Paid**, kuch baqi nahi
  - advance khali → pehle ki tarah **Paid / Unpaid** select hi faisla karta he (purana behaviour bilkul waisa hi)
- **Advance net se bara ho to net tak mehdood** — baqi kabhi negative nahi. Hint bata deta he: *"⚠ Advance net Rs 5,000 se bara he — Rs 5,000 count hoga."*
- **Change sale par advance `net` (sale − adj) par lagta he**, gross par nahi — misal sale 33,000, adj 19,500 → net 13,500; advance 10,000 → baqi 3,500.
- **Baad ki payments pehle ki tarah** row menu ya Pending tab ke **💵 Payment** se — dono jagah se ab bhi kaam karta he.
- **Sale/register ka hisaab wahi** — cost, sale, profit par advance ka koi asar nahi; sirf "due / received" badalta he.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Booking expiry reminder ab Price Tracker mein (v3.23)
- **Kyun badla:** v3.22 mein yeh dabba **sale form ke andar** tha — sale aur reminder aapas mein uljhe hue the. Ab sale ka kaam sale, reminder ka kaam apni jagah.
- **Poora system Price Tracker tab par:** naya card **⏰ Booking expiry reminders (n)**.
  - **Client / booking** likhein (naam ke sath route ya PNR bhi — reminder message wahi dikhata he, misal `Usama — KHI-DXB EK601`).
  - **Ek tap presets:** `+30 min` · `+1 ghanta` · `+2 ghante` · `+3 ghante` · `+6 ghante` · `+1 din`
  - Ya **exact waqt** (date + time) khud chunein.
  - **Kitna pehle remind:** `1 ghanta + 30 min` (default) · `2 ghante + 1 ghanta + 30 min` · `sirf 30 min` · `sirf 1 ghanta` · `expire ke waqt`.
  - Field ke neeche live hint: **"⏰ 19/11/26 4:32 pm (2 ghanta baqi) — remind: 60 min · 30 min pehle"**.
- **Alag store (`S.bookExps`)** — sale/ticket par ab `expAt` jaisa kuch nahi likha jata, is liye sales register, totals aur hisaab bilkul saaf rehte hain.
- **Purana data khud migrate ho jata he:** v3.22 mein jo reminders sale par the, app khulte hi `migrateBookExps()` unhe is card mein le aata he aur ticket se expiry fields hata deta he (ek hi dafa, duplicate nahi bante).
- **Reminder app band ho tab bhi aata he.** Alarm Cloudflare Worker ke `/remind` store mein jata he aur wahan ka cron due waqt par **Telegram** (aur `DISCORD_WEBHOOK` set ho to Discord) par bhejta he.
- **Guzra hua waqt save nahi hota** — laal warning, entry add nahi hoti.
- **Har entry par ✏ (waqt badlein — purana alarm cancel, naya lag jata he) aur ✕ (reminder hatao)**. Dono sirf reminder par asar dalte hain, hisaab par nahi.
- **`src:"bookexp"`** — worker logs mein pata chalta he ke reminder tracker se aaya he (ticket wale `src:"ticket"` se alag).
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## v3.22 — booking expiry reminder wapas (sale form mein tha)
> **Note (v3.23):** neeche wala sale-form wala dabba hata diya gaya he — reminder ab **Price Tracker** tab par he (upar dekhein). Jo reminders pehle se bane hue hain wo khud migrate ho jate hain.
- **Masla:** booking karte waqt "ye PNR 2 baje expire hota he" yaad rakhne ka koi tareeqa nahi tha. v3.17 mein yeh feature tha, magar **v3.18 ne app ka UI hata diya** — jab ke Worker par `/remind` aur every-minute cron **pehle se maujood** the. Matlab bot ka reminder system zinda tha, bas app us se baat nahi kar raha tha.
- **Ab sale form mein naya dabba:** **⏰ Booking expiry reminder (optional)**
  - **Ek tap ke presets:** `+30 min` · `+1 ghanta` · `+2 ghante` · `+3 ghante` · `+6 ghante` · `+1 din`
  - Ya **exact waqt** (date + time) khud chunein.
  - **Kitna pehle remind:** `1 ghanta + 30 min` (default) · `2 ghante + 1 ghanta + 30 min` · `sirf 30 min` · `sirf 1 ghanta` · `expire ke waqt`.
  - Field ke neeche live hint: **"⏰ 19/11/26 3:45 pm (2 ghanta baqi) — remind: 60 min · 30 min pehle"**.
- **Reminder app band ho tab bhi aata he.** Alarm Cloudflare Worker ke reminder store mein jata he aur wahan ka cron due waqt par **Telegram** (aur `DISCORD_WEBHOOK` set ho to Discord) par bhejta he.
- **Guzra hua waqt save nahi hota** — form laal warning deta he aur sale save hone se rok deta he.
- **Sales register mein** detail cell ke neeche chhoti `⏰ 19/11/26 3:45 pm` line, aur naya card **⏰ Booking expiries (n)** — aane wali expiries countdown (`2 ghanta baqi`) ke sath; wahan se ✏ badlein ya ✕ hata dein.
- **Row menu mein `⏰ Expiry`** — purani sale par baad mein bhi reminder lagaya ja sakta he.
- **Delete/duplicate-cleanup par alarm bhi cancel hota he** — warna ticket delete karne ke baad bhi Telegram aata rehta.
- Sirf app ka change — Worker redeploy ki zaroorat nahi (`/remind` pehle se live he).

## Telegram jawab nahi de raha + Discord fallback (v3.21)
- **Asli masla mila (aur wo Telegram app ka nahi, Cloudflare ka rasta he):** Worker se `api.telegram.org` ka call **jawab hi nahi deta**. "📨 Telegram test" dabane par button 2 minute "bhej rahe…" par atka rehta tha aur phir **"Fetch is aborted"** — kyunke har chat ke liye 20s + 40s ka retry tha aur do chats = 120s (app ka timeout). Isi liye "Check now" par bhi kuch nahi aata tha.
- **Fix:** Telegram calls ab **8s + 12s** (pehle 20s + 40s), aur **saari chats ek saath (parallel)** jati hain — ek slow chat poore request ko nahi latkata. Ab 20 second ke andar asli nateeja: "✓ 2 chat par bheja" ya asli error.
- **Discord fallback (naya):** Cloudflare → Worker `ab-travels-ignav` → Settings → Variables and Secrets → **`DISCORD_WEBHOOK`** add karein (value = apne Discord channel ka webhook URL), Save. Us ke baad **har alert Telegram ke sath Discord par bhi** jata he — Telegram fail ho to bhi alert pohanch jata he.
- **Webhook banane ka tareeqa:** Discord → apna server → **Server Settings → Integrations → Webhooks → New Webhook** → channel chunein → **Copy Webhook URL** → Cloudflare ke `DISCORD_WEBHOOK` mein paste → Save.
- **Test:** Tracker → **📨 Telegram test** ab dono ka nateeja dikhata he: "✓ Telegram 2 chat…" ya "✓ Discord par bhej diya (Telegram jawab nahi de raha)" ya dono ke errors.
- **Mashwra:** Telegram ko primary rakhein (team ke paas already he), Discord ko **backup** — dono ek saath chalti hain, koi nuqsan nahi. Discord webhook ke liye bot/token ki zaroorat nahi, sirf ek URL.

## Salam Air + invoice header (v3.33)
- **Salam Air (OV)** ab app mein add he:
  - Invoice / ticket form ke **airline dropdown** mein (OV — Salam Air), logo ke sath (`airlines/OV.png`).
  - **PNR Lookup** tab ki airline list mein bhi.
  - **Price Lookup → 🔗 Airline portals** card mein `https://www.salamair.com/`.
- Invoice se **"Assalam-o-Alaikum" wali line hata di** (v3.32 mein galti se add hui thi — woh greeting nahi, airline maangi gayi thi).
- Invoice header ka **logo** ab load na ho to **AB monogram** dikhta he (print/PDF mein header khaali nahi lagta).
- Baqi invoice (PNR, passengers, flights, baggage, totals) waisa hi he.

## Tracker: Telegram ka asli nateeja + test button (v3.20)
- **"Check now" par Telegram nahi aata** — ab pata chal jayega ke message gaya ya nahi, kyunke app pehle **hamesha** "✓ Telegram par bhi bhej diya" dikhati thi, chahe send fail ho jaye.
- `notifyAll` ab `{ sent, failed, errors }` deta he (pehle sirf `sent` array tha aur Telegram ka error chup chaap nigal liya jata tha).
- Manual check ka nateeja tracker par **`lastNotify`** mein save hota he (sent, failed, reached, errors) aur `/track` response mein bhi aata he.
- App ka toast ab sach likhta he: **"✓ Check ho gaya — Telegram 2 chat par bheja"**, ya **"⚠ Telegram fail: chat not found"**, ya **"⚠ Telegram nahi gaya — koi allowed chat nahi mila (bot par /start karein)"**.
- Naya **📨 Telegram test** button (Tracked routes ke head par): ek tap par sab allowed chats ko test message — token/chat IDs theek hain ya nahi, foran pata chal jata he.
- **2 ghante (120)** aur **5 ghante (300)** ke interval aur **"Kab tak & interval"** ka alag tab pehle se mojood hain (v3.19) — barqarar.
- CI red hone ki wajah embedded worker copy aur `pricebot-worker.js` ke comments ka farq tha — dono ek jaisay kar diye, ab release checks saaf honi chahiye.
- Worker status page **v3.20**; Cloudflare build push par khud chalta he.

## Price Tracker fixes: "Check now" ka Telegram, 2/5 ghante, alag tab (v3.19)
- **"Check now" par Telegram nahi aata tha — bug tha.** Worker manual check ko `quiet: true` se chalata tha, is liye target/drop alert chup chaap skip ho jata tha, aur price 3% se kam badle to kuch bhi nahi jata. Ab manual check hamesha **"Abhi ka price"** ka message bhejta he (chaahe price na badla ho), aur us se alert cooldown bhi nahi bigarta.
- **Check every: 2 ghante aur 5 ghante** add (5 min se 5 ghante tak: 5 · 10 · 15 · 30 · 60 (1 ghanta) · 120 (2 ghante) · 180 (3 ghante) · 300 (5 ghante)). Telegram message aur tracker chip dono ab "har 2 ghante" likhte hain, "har 120 min" nahi.
- **"Kab tak" ab apna alag tab** he — form do tabs mein: **Route & price** aur **Kab tak & interval**. Tab badalne par typed values zinda rehti hain (sirf show/hide, re-render nahi).
- **Check now** ka toast ab saaf batata he: "✓ Price check ho gaya — Telegram par bhi bhej diya", ya tracker ka asal error dikhata he.
- Tracker list ka chip bhi "har 2 ghante" style mein.
- Sirf app + worker ka badlav; Worker **redeploy** zaroori he (Cloudflare Workers Builds push par khud deploy kar deta he).
- Tracker ki baqi cheezein waisi hi: 5 min minimum, rozana budget ka 25 search manual ke liye bachaya jata he, alert 20 minute mein ek, price 3%+ girne par alert, aur flight filer ke liye 3 missing checks par warning.

## Price Tracker ke "kab tak" + Sales se expiry hata (v3.18)
- **Tracker ab "kb tak" poochta he.** Price Tracker tab ke form mein naya sawal: **Kab tak track karein?** — *Jab tak main band na karun* (default), *Aaj raat 11 baje tak*, *1 / 3 / 7 din ke liye*, ya *Kisi din tak…* (date input — us din raat 11 baje tak). Chuni waqt ke record par save hota he.
- **Waqt guzarne par Worker tracker khud khatam kar deta he** (record + index dono) — koi reminder ya alert nahi, user ne khud limit di ti he. Row par **🏁 aaj/kal/date + waqt tak** chip dikhta he, aur har Telegram alert ke neeche `band … PKT` bhi likha hota he.
- **60 din ka cap** — zyada waqt maangne par Worker 60 din par hi save karta he; guzra hua waqt reject (app bina network call ke tod deta he).
- **Fare card ka button:** Price Lookup ke fare par ab **📈 Track this flight price** — dabane par Price Tracker tab khulta he jahan route/date/flight/party pehle se bhar hote hain.
- **Sales par koi tracking/expiry cheez nahi reh gayi.** v3.17 ka sale-form ka ⏰ Booking expiry dabba, row menu ka **⏰ Expiry** item, ticket object ki `expAt`/`expRemId`/`expTg` fields aur register search ka expiry match — sab hata diya. Tracker sirf apne tab par he; sale register par kuch nazar nahi aata.
- **Worker + app dono badle** (worker: `until` field + cron mein expired-tracker cleanup + alert text; app: form/question, chip, label, expiry code delete).
## Price Tracker + booking expiry reminders (v3.17)
- **Naya tab — 📈 Price Tracker.** Route (maslan **KHI ? UET**), date, aur chaho to flight number ya target price save karein. Ab app band ho, phone so jaye, ya laptop shut ho — **Worker khud** har 5 minute Meezab se price check karta rehta he. **Worker + app dono badle.**
  - Card par: aakhri price, pehli price se **% farq** (? gir / ? charh), chhota **sparkline**, aakhri check kab hua, agla check kab, flight, target hit hone par hara `?` chip.
  - Buttons: **↻ Check now**, **✏ Edit**, **⏸ Pause / ▶ Resume**, **✕ Stop**.
  - Flight number khali chhor dein to poore route ka **sab se sasta** fare track hota he; flight likh dein to sirf wahi flight.
- **Alerts Telegram par** (Settings → Telegram on hona chahiye): price **3%+ gire** to foran, ya **target poora** ho to foran. Warna 20 minute mein ek se zyada alert nahi (spam se bachne ke liye).
- **Meezab budget ka khayal:** har check ek poori search he (25-60 second). Is liye **5 minute minimum** interval he, ek waqt par **12 trackers**, aur cron ek minute mein sirf **2** trackers check karta he. Bache hue searches **25 se kam** hon to tracker ruk jata he — taake manual Price Lookup ke liye budget bacha rahe. Aaj ka budget tracker card par bhi likha aata he.
- **Fare card se seedha track:** Price Lookup ke kisi bhi fare par **📈 Track this fare** — route, date, flight aur party (adults) khud bhar jate hain, bas target daal kar Start dabayein.
- **Booking expiry reminder (sale form):** naya **⏰ Booking expiry** dabba — **date + time** (PNR kitne baje expire hota he). Save karne par Telegram par **1 ghanta** aur **30 minute** pehle alarm chala jata he. Waise hi row menu mein **⏰ Expiry** se baad mein set/badlein ya hata dein (khali chhorne par reminder cancel). Ticket delete karne par reminder bhi khud cancel hota he.
  - Ye waqt register ki Status column mein **nahi** dikhaya jata — sirf reminder ke liye mehfooz rehta he.
- Tracker ka data Worker ke apne store mein he (alag `track:` prefix, Ignav watches ke sath mix nahi hota) — app ka backup isse mutasir nahi hota.

## Partial payment ab darj ho sakti he (v3.16)
- **Masla:** `t.payments` (ticket ki payments) app mein 6 jagah **parhi** ja rahi thi — Pending Payments, Clients history, register ka `due`, CSV ka `Received`/`Remaining` — magar **likhne ka koi tareeqa nahi tha**. Client aadhi raqam de de to sirf poora "✔ Paid" dabana parta tha, jis se hisaab ghalat ho jata tha.
- **Ab:** register ki kisi bhi row par tap/⋯ → **💵 Payment** (aur Pending Payments card mein har unpaid ticket par bhi). Amount aur tareekh poochhi jati he, entry `payments` mein jud jati he.
  - Baqi = **net payable − jama shuda** (adj ke baad wala net).
  - Poori raqam aa jaye to ticket khud **Paid** ho jati he; warna **Unpaid** hi rehti he aur Pending mein `due` ke sath `Received … of …` dikhta he.
  - Register ke Status column mein bhi `due Rs …` / received amount nazar aata he.
- **Misal:** Change sale net 13,500 par 4,000 jama → baqi **9,500**; purani ticket ke 32,000 ke sath client ka total pending **41,500**.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Deep check: Change / adj edge cases + mobile register (v3.15)
- **Purani ticket dobara link nahi ho sakti.** Ek Change sale agar pehle se kisi ticket se juri he to list mein `⚠ already linked` dikhta he, hint laal warning deta he, aur save rok diya jata he — warna us ticket ka outstanding do dafa pending mein count hota.
- **Ticket delete karne par link saaf hota he.** Jo change sales us ticket se juri thin, un ka `prevId` hata diya jata he (confirm box pehle un ka naam bata deta he); "Clean up sales" (duplicates) par bhi wahi.
- **Adj sirf Change par.** Kind `Ticket` / `Umrah` / `Hajj` ho to bacha hua `adj` numbers ko chhoota hi nahi (case-insensitive: `change`, ` Change ` bhi). Purane records jinka kind khali he, un par adj ihtiyat se mana jata he.
- **Adj apne aap nahi bharta.** Purani sale chunne par adj khaali rehta he (adj refund credit he, jo aksar purani ticket ke baqi se mukhtalif hota he — misal baqi 32,000 magar adj 19,500). Hint mein chhota **`adj = baqi`** button he, chahein to ek tap se bhar lein.
- **Change sale bina Sale price save nahi hoti** (pehle adj chup-chaap 0 ho jata tha).
- **Register totals search ke sath sahi.** Search par nikle rows ka adjusted cost total ab effective cost (`adj` ke baad) se banta he — gross se nahi.
- **Profit hamesha `Sale − Cost`.** Hint, dashboard, monthly profit, report aur CSV sab ek hi formula par; adj profit ko chhoota nahi.
- **Mobile register:** `adj −19,500 = 13,500` line chhoti screens (700px se neeche) par wrap hoti he — pehle cell se bahar nikal kar baqi columns par chadh jati thi.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Change sale: previous ticket adj (v3.14)
- **Sale type → Change** chunte hi naya dabba khulta he: **Previous ticket (PNR / sale)** aur **Previous Ticket Adj (Rs)**.
- Purani sale list se chunein (client ke naam se filter hoti he) ya sirf PNR/reference likh dein. Form ke neeche foran dikhta he: **client ko dena he kitna**, supplier ka effective cost, profit, purani ticket ka baqi aur client ka **total pending**.
- Hisaab:
  - **net payable = Sale price − adj** (client ko dena he)
  - **effective cost = Cost price − adj** (supplier ko dena he)
  - **profit = net payable − effective cost = Sale price − Cost price**
- Matlab adj purani ticket se aata he, is liye sale aur supplier cost **dono** se minus hota he — **profit par asar nahi padta**. Cost price mein supplier ka poora (gross) price likhein.
- Misal: purani ticket ka baqi 32,000 + naya ticket 33,000 − adj 19,500 = **naya net 13,500**; client ka total pending **45,500**. Cost 30,000 tha to effective cost 10,500 aur profit **3,000** (purani ticket ka 4,000 + naya 3,000 = 7,000).
- Agar purani ticket paid thi to sirf **13,500** pending rehta he.
- Sales register, Pending Payments, Clients history, Monthly Accounts profit, report aur CSV (naye columns: `Sale price`, `Adj`, `Cost price`, `Previous ticket`) sab isi hisaab par hain.
- Register mein **upar actual (gross) cost aur sale** dikhte hain, aur us ke **neeche chhoti si `adj −19,500 = 13,500` line**. Total row bhi gross dikhati he, neeche adjusted total.
- Edit (✏) se adj baad mein badal sakte hain — sale price se zyada nahi ho sakti.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Portal names phone par poore (v3.09)
- v3.08 ka portal card phones par bhi 2-column grid mein tha, is liye 320px screen par har naam ko ~56px milte thay aur `Meezab B2B` → `Meez…` kat jata tha.
- Ab **600px se neeche single column** he, is liye har portal ka poora naam nazar aata he. Tablet/laptop par 2-column layout waisa hi he.
- Sirf CSS ka change — Worker redeploy ki zaroorat nahi.

## Airline / B2B portals — ek hi jagah (v3.08)
- **PNR Lookup** tab ke sab se upar naya card **🔗 Airline portals**: **Meezab B2B, Fly Jinnah, AirBlue, AirSial, PIA, Serene Air** — ek tap se seedha portal khul jata he (browser mein; koi server request nahi, is liye IP ban ka koi khatra nahi).
- **✎** se kisi bhi portal ka pata apne **agent login** ka daal dein, **✕** se hata dein, **＋ Add portal** se naya (maslan Sabre / Amadeus / koi aur B2B) add karein, **Reset list** se default wapas. List `settings.portals` mein save hoti he, is liye backup/sync ke sath doosre device par bhi aa jati he.
- **Site mobile par na khule to:** browser ke menu se **Request desktop website** (Safari: `aA` → Request Desktop Website; Chrome: `⋮` → Desktop site). Isi se airline ki desktop site khulti he — yahi asli "jugar" he.
- **Jo nahi kiya:** worker se site ko desktop browser bana kar proxy karna — login/cookies/2FA wahan tootti hein, airline ka bot-protection block kar deta he, aur ye un ke terms ke khilaf bhi he. Is liye app sirf seedha link kholta he.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## From / To boxes ek line par (v3.07)
- **Masla:** Price Lookup ka **To** box **From** se thora neeche lagta tha. Wajah: row `align-items:flex-end` par thi, aur har box ke neeche `airport-info` (airport ka naam) hota he — jis column mein wo line lambi/do-line ho jati, us ka input upar khisak jata tha, doosra neeche.
- **Fix:** row ab `align-items:flex-start` par he, is liye label aur input dono hamesha ek line par rehte hain; airport ki line neeche apni jagah rehti he (aur ek hi line mein ellipsis `…` ho jati he, height nahi badalti).
- **Arrow (→)** ab fixed 26px column he (pehle poori width ka hissa le raha tha) aur row ke beech mein vertically centered he. Multi-city leg 2 wali row par bhi wahi fix.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Base fare ka tooltip bhi hata diya (v3.06)
- Pehle price par **long-press** karne se `base fare PKR …` wala tooltip aata tha — ab wo **hata diya** he (Meezab aur Ignav dono cards se). Is liye kisi bhi tarah asli fare nazar nahi aata, sirf aap ka final price.
- Tax panel ki English hint se bhi "long-press" wali line nikal di.
- **Asli fare khud dekhna ho** to Tax `0` kar ke search karein (phir wahi price base fare hota he), ya Meezab portal par dekh lein.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Tax (pehle "commission") — arrow se minimise hone wala panel (v3.05)
- Naam badal diya: Price Lookup ke form mein ab **“Tax / person (Rs)”** he — lafz "commission" kahin nazar nahi aata.
- Ye ab ek **collapsible panel** he (▸ / ▾ arrow): **default band** rehta he, aur band hone par **raqam bhi nazar nahi aati** — sirf `✓ set` ya `add` dikhta he. Is liye screenshot mein na naam aata he na tax ki raqam.
- Panel ke andar wali line ab **English** mein: *“Tax is already added to every price below - it is never shown as a separate line, so a screenshot does not reveal it. To see the base fare, long-press a price.”*
- Har price (fare cards, airline strip, country list, per-passenger breakdown, Copy fare) mein tax pehle se shamil he — v3.03 jaisa hi. Price par long-press karne se `base fare` milta he.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Commission price mein hi shamil — screenshot par markup nazar nahi aata (v3.04)
- Pehle fare aur selling price **do alag number** dikhte thay (`fare` + green `sell · +20,000 comm`) — screenshot bhejne par client ko markup nazar aa jata tha.
- Ab **sirf ek hi price** dikhta he, jis mein commission pehle se juda hua he. Kahin bhi "commission", "sell" ya "markup" ka lafz nahi aata.
- Ye price **fare cards**, **airline strip**, **country list**, **per-passenger breakdown** (per person + party total) aur **Copy fare** ke text — sab jagah wahi final price he.
- Asli fare pehle price par long-press karne se milta tha — **v3.06 se wo tooltip hata diya he** (khud dekhna ho to Tax 0 kar ke search karein).
- Tax box (`Tax / person (Rs)`); `0` = sirf fare. (v3.05 mein ye collapsible panel ho gaya he aur amount bhi chhupi rehti he.)
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Price Lookup: apna commission + selling price (v3.03)
- Price Lookup ke form mein naya box **“Commission / person (Rs)”** — jo commission aap per passenger lena chahte hain wo likh dein.
- Har fare card par ab do number: **fare** (Meezab ka) aur us ke neeche **green selling price** = fare + (commission × passengers), sath chhota note `sell · +20,000 comm`.
- Wohi selling price **airline strip** aur **country list** (har airport ke sab se saste fare) mein bhi — wahan base fare tooltip (long-press) mein milta he.
- Results ke header mein ek line: `commission 5,000/person (4 pax = 20,000)`.
- Ignav search ke cards par bhi wahi treatment, aur **Copy fare** ka text ab **selling price** ke sath copy hota he (client ko seedha bhejne ke liye).
- Commission `settings.mezCommission` mein save hota he, is liye har device/backup ke sath chala jata he. `0` (ya khali) = sirf fare, jaisa pehle tha.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Price Lookup: laptop par poori width (v3.02)
- Price Lookup (Fares) tab ab Sales register ki tarah laptop/desktop par poori width leta he (1000px se bari screen par container 1680px tak) - form aur fare cards poori screen par phailte hain, koi bekar khali jagah nahi.
- Sirf Fares tab badla he; baqi tabs (Dashboard, Month, Settings waghera) ki width waisi hi he. Mobile par kuch nahi badla - wahan pehle se full width he.

## Price Lookup: spinner, refresh aur country search fixes (v3.01)
- Search fail hone par spinner atakna band - error saaf dikhta he aur dobara try kiya ja sakta he.
- Auto-refresh poora results wipe nahi karta; nayi list aane tak purani dikhti rehti he.
- Country search par cabin aur non-stop filter sahi apply hote hain.
- Poll 502 par retry + manual split button (bari round trip load ke liye).
- Search deadline: client timeout se pehle search khud ruk kar jo mila wo dikha deta he, aur header chip reset ho jata he.


## Price Lookup: koi fare nahi chhootta + loading bar (v3.00)
- **Early exit hata diya:** v2.99 mein poll count rukne par ruk jata tha — us se kuch suppliers ke fares chhoot sakte thay. Ab worker portal ke **"search complete"** ka poora intezar karta he (45 polls tak), is liye **saare results** aate hain. `partial` ka label sirf tab aata he jab portal khud waqt par mukammal na ho (us mein bhi koi page skip nahi hota).
- **Pages: saare** — default 10 (2,500 options), `MEZ_MAX_PAGES` se 20 tak. Pehle 6 par cap tha, jo fares kaat deta tha.
- **3 pages ka batch:** 10 pages ek saath parse karne se memory/CPU limit (503) tootti thi aur bari round trip load hi nahi hoti thi. Ab har batch normalize ho kar raw JSON chhod di jati he — sab pages aate hain, koi fare drop nahi hota, aur 503 ka khatra kam.
- **Fancy compact loading bar:** search ke doran lambi "Login ho raha he… 20-60 second" line ki jagah ab **chalti hui patli bar + guzra hua waqt (0s, 1s, 2s…)** aur ek chhoti note.
- **Waqt am/pm mein** (departure/arrival/segments/fetched) aur **auto-refresh default ON (5 minute)** — dono v2.99 se barqarar.
- Purana note: round trip **portal par hi 40–70 second** leta he, is liye abhi bhi utna waqt lag sakta he — magar ab poora data aata he aur progress bar chalti dikhti he.

## Price Lookup speed + am/pm + auto-refresh on (v2.99)
- **Round trip / multi-city tez:** portal ke completion poll ab `isSearchCompleted` ka hamesha intezar nahi karta — option count 5 polls tak na badle to jo fares aa chuki hain wohi wapas aati hain (jawab `partial` label ke sath, fares live hote hain). Isse round trip **~20–30 second** tez.
- **Pages 10 → 6 (1500 fares, saste pehle):** 2429 options wali round trip par 10 pages ki jagah 6 — time aur CPU dono kam. `MEZ_MAX_PAGES` se 12 tak barhaya ja sakta he.
- **JSON budget 40 MB → 24 MB** — badi round trip par memory/CPU limit (503) ka khatra kam.
- **Live timer:** search ke doran card par **guzra hua waqt (0s, 1s, 2s…)** dikhta he, is liye 40–70 second wali round trip bhi "atki hui" nahi lagti. Note mein saaf likha he: one-way 20–40s, round trip 40–70s.
- **Waqt ab am/pm mein:** Meezab ke cards par departure/arrival aur "fetched" time pehle 24-ghante (`23:05`) mein tha — ab `11:05 pm` / `10:05 am` (phone ke 12/24-ghante ki setting se azad).
- **Auto-refresh dobara default ON (5 minute):** pehle (v2.97) default off kar diya gaya tha; ab budget 4000/din he, is liye 5 minute wala auto-refresh wapas default he — Off/3/5/10 select se band ya badla ja sakta he, aur manual ↻ hamesha chalta he.
- Worker + app dono badle — Worker Cloudflare Workers Builds se khud deploy ho jata he.

## Price Lookup: chhota form, pichhli search yaad, stale prices saaf (v2.98)
- **Form chhota:** Trip / Class / Adults / Children / Infants — ye 6 boxes ab ek **summary line** ke peeche hain (`One-way · Economy · 1 adult`). Tap karne par khulte hain; form ab sirf From/To, dates, Non-stop aur Search tak reh jata he.
- **Aakhri search poora yaad:** pehle sirf From/To aur date yaad rehte thay, is liye tab switch ya reload par trip, class aur passengers default ho jate thay. Ab poora form `sessionStorage` mein rehta he (route/date ke saath trip, class, adults/children/infants aur Non-stop bhi).
- **Airport suggestions Price Lookup mein:** From/To (aur multi-city leg 2) par ab wahi airport/country dropdown chalta he jo invoice mein tha — IATA code haath se likhne ki zaroorat nahi.
- **Infants validation:** infants (lap + seat) adults se zyada nahi ho sakte — galat party par saaf message, portal par lambi fail search se pehle.
- **Purana data saaf:** portal fail hone par worker pichla mukammal jawab `stale: true` ke saath deta he; app ab header mein **"purana data — live search fail hui"** laal note dikhata he (pehle purane prices live lagte thay).
- **Country search bhi yaad:** country se search karne par bhi aakhri search save hota he (pehle sirf single-airport).
- **Budget line:** help mein ab 4000 search/din (worker ka naya default; practically unlimited) — auto-refresh cap 240/din.
- Sirf app ka change (worker v2.96 ke saath chalta he) — Worker redeploy ki zaroorat nahi.

## Price Lookup: search ke baad results foran samne, aur chhote fixes (v2.97)
- **Nested cards khatam:** Meezab ke results aur country panel form card ke **andar** bante thay (card ke andar card — double padding/shadow). Ab dono form ke neeche apne cards mein aate hain, poori width par.
- **Search ke baad khud results tak scroll:** button dabane ke baad results screen se neeche hote thay, is liye lagta tha kuch hua hi nahi. Ab search mukammal hote hi page results par pahunch jata he (refresh/paging par nahi).
- **Validation messages apni jagah:** "From ka IATA code dalein", "Return date chunein" waghera pehle results area mein jate thay (jo ab neeche alag card he). Ab button ke neeche hi laal line mein aate hain, purane results mehfooz rehte hain.
- **Auto-refresh ab default OFF:** pehle har search ke baad 5 minute par khud refresh hota tha — Meezab ka rozana budget chup chaap khatam hone ki yahi wajah thi. Ab user khud chunta he (Off / 3 / 5 / 10 min); manual ↻ hamesha chalta he.
- **Ignav button sirf setup hone par:** Ignav proxy/key set na ho to wo button chhupa rehta he (pehle dabane par error aata tha).
- **Aakhri search yaad:** app dobara kholne par From/To aur departure date pichhli search ke aa jate hain (date guzar gayi ho to aaj).
- **Enter se search:** From/To mein Enter dabane par seedha Meezab search; airport list khuli ho to Enter pehle wahi row chunta he.
- Hint line chhoti kar di (3 lines se 1).

## Invoice: jaane/ aane ka checked-in weight alag (v2.95)
- Round trip invoice mein ab 2 separate weight boxes hain: Checked-in bag - going (kg) aur Checked-in bag - return (kg).
- Jab jaane aur aane ka weight alag ho (e.g. jaana 20 kg, aana 30 kg; ya jaana NIL, aana 20 kg), to wo weight ab common Checked-in line ki jagah apne apne flight block ke neeche print hota he (CHECKED-IN BAG: 20 kg / NIL).
- Return box khali chhor do = going jaisa; 0 = NIL.
- One-way invoice mein return box hidden he, sirf going weight print hota he.
- Tests: node tests/invoice_weight_checks.mjs

## Mobile header: duplicate plane button hata diya (v2.94)

## Mobile header: duplicate plane button hata diya (v2.94)
- Phone par header ke andar wala airplane button (Price Lookup shortcut) hata diya - wo neeche ki quick bar ke **beech mein** already maujood he, is liye duplicate tha.
- Sirf `max-width: 860px` par hidden he (wahi breakpoint jahan bottom quick bar dikhti he). Laptop/desktop par header ka button pehle ki tarah kaam karta he.
- Koi naya button nahi chhupa: bottom bar ka center plane, menu aur baqi tabs sab jaisa tha waisa he.

## Ticket files: PC par upload, mobile par foran (v2.92)
- **Masla:** PC se ticket file upload hoti thi lekin mobile ki list mein nahi aati thi — pull/push dono karne ke baad bhi.
- **Asli wajah:** sync poora state last-writer-wins tha. Jab mobile ka apna data naya hota (`__ts` bara), pull **poora remote data chhor deta** tha ("Local data is newer…"), aur file list bhi usi state ka hissa thi. Doosri taraf: mobile ka purana push PC ki nayi file ko GitHub par dhak deta tha. Is liye file kabhi mobile tak nahi pohanchti thi.
- **Ab:** ticket files ka **union** hota hai — local + GitHub dono lists mila kar ek list banti he, chahe is device ka data naya ho ya purana. Pull ke baad union wapas GitHub par bhi chala jata hai, is liye dono taraf same list rehti he.
- **Delete:** naya `fileTombstones` (id + waqt) — delete ki hui file sync se wapas zinda nahi hoti, kisi bhi device se delete ho.
- Files tab par **"Last GitHub check"** line: kis waqt check hua aur kya nateeja aaya (nayi files mili / local list dikhayi ja rahi he).
- **Missing file recovery (v2.93):** agar kisi file ki metadata kho jaye (purane version ka pull), to Files tab GitHub ke `tickets/` folder ko list kar ke wo entry khud wapas bana deta he — naam, PNR (file name se), size, date aur sha ke saath. Delete ki hui files tombstones ki wajah se wapas nahi aatin.
- Tests: `node tests/file_sync_pull.mjs` (asli `syncPull` fake GitHub ke saath: local newer + remote file, union push, dono taraf ke tombstones, bekaar push nahi), `node tests/file_sync_checks.mjs` (union/tombstone helpers, 300 cap) aur `node tests/file_recover_checks.mjs` (folder se missing entry recovery).

## Meezab baggage: har direction ka alag + total (v2.91)
- **Pehle:** card par sirf ek number — `Baggage 50 kg` (aur pounds/pieces bhi ghalat "kg" ban jate the).
- **Ab portal jaisa:** `BaggageInfoADT` ke har segment ka token alag parse hota he (kg / lb / pieces), aur card par har direction ka allowance + total aata he:
  - `Baggage 25 kg + 25 kg = 50 kg` (outbound 25 kg · return 25 kg)
  - `Baggage 50 lb + 50 lb = 100 lb`
  - `Baggage 1 piece + 1 piece = 2 pieces`
  - Ek taraf bag na ho to: `Baggage 20 kg + no bag` ya `Baggage no bag + 30 kg`
  - Chip par hover (desktop) se poora split: `outbound 25 kg · return 25 kg`.
- **Fare/weight options:** Meezab har `FlightOption` ko alag fare row bhejta he, is liye ek hi flight ke **Economy Basic 25 kg vs Economy Convenience 30 kg**, `value` / `flexi` / `xtra` jaise options apne apne price aur baggage ke sath alag cards mein aate hain.
- **Baggage filter fix:** `Checked bag` / `Cabin only` ab lb aur pieces ko bhi samajhta he (`50Pounds`, `1Pieces` pehle "kg" gin raha tha). Unknown baggage dono filters se bahar rehta he.
- Per-passenger breakdown table mein bhi har group ka apna baggage wahi per-direction label se dikhta he.
- Tests: `node tests/meezab_ui_checks.mjs` — naye cases round trip 25+25=50, pounds 50+50=100, pieces 1+1=2, aur ek-taraf-no-bag ke liye.

## Auto-deploy from GitHub (Workers Builds)
- Worker `ab-travels-ignav` ab GitHub se juda he: Cloudflare → Workers & Pages → ab-travels-ignav → Settings → **Builds**.
  - Git account/repo: `abtravels/travel-office-hisab`, branch **main**
  - Build command: **khali** (koi build step nahi)
  - Deploy command: **`npx wrangler deploy -c wrangler.pricebot.toml`**
  - Root directory: `/`
- Matlab: `main` par har push ke baad Cloudflare khud Worker deploy kar deta he (log: Deployments → build). Haath se code paste/redeploy ki zaroorat nahi.
- Bindings, secrets aur cron `wrangler.pricebot.toml` se aate hain; KV (`KV` → `abtravels-bot`), Durable Object (`WATCH_INDEX_DO`) aur secrets dashboard par waise hi rehte hain.
- Deploy ke baad `https://ab-travels-ignav.umair5075.workers.dev/` par version string check kar lein.

## Meezab: round trip, multi-city aur cabin (v2.88)
- **Masla:** Meezab sirf one-way par chalta tha; round trip aur multi-city ke liye app saaf mana kar deta tha ("Meezab currently supports one-way, Economy").
- **Asli wajah:** portal ke apne search form se request capture ki gayi (Blazor WebAssembly hai, is liye browser ka `fetch`/XHR hook lagaya). Portal `FlightDirection` mein **`Round`** bhejta he (RoundTrip nahi) aur multi-city ke liye `MultiCityArray: [{DepartureDate, FromIATA, ToIATA}, …]` bhejta he. Ab worker bilkul wohi body banata he.
- **Live verify (16 Nov 2026):** KHI–DXB round trip 10→20 Dec = 2,429 options, 2 legs, **88,720 PKR**; KHI–DXB–LHR multi-city = 1,317 options, **96,754 PKR**.
- **Cabin:** portal Economy / PremiumEconomy / Business / First accept karta he, magar fares hamesha Economy class ke aate hain (KHI–DXB aur KHI–LHR par Business/First ki prices bilkul wohi thin). Is liye app choice deta he magar saaf note likhta he ke portal ke fares Economy-class hote hain — jhooti filtering nahi.
- **Worker:** `mezQuery` ab `trip_type` / `return_date` / `legs` / `cabin_class` leta he (4 legs tak), date-order aur From/To validation ke sath. Naye helpers `mezPortalQuery`, `mezTraceId` (16-byte base64), `mezPkNow` (+05:00). Har fare mein `trip_type`, `cabin`, aur `legs[]` (har leg ke apne segments/duration/stops) — top-level fields pehli leg ke, `duration_min` saari legs ka jod. Duplicate fare key ab saari legs dekhti he, is liye same price + different return flight alag rehta he. Reply mein `trip: {type, cabin, legs}`. Cache key `meezab:fare:v2:`.
- **App:** card par har leg alag — **Outbound / Return** (round trip) ya **Leg 1 / Leg 2 …** (multi-city); header mein poora route (`KHI → DXB → LHR`), trip ka naam, dono/teeno dates aur cabin. Adhoori search resume karte waqt trip type, return date, leg 2 aur class bhi wapas set hote hain. Country search pehle ki tarah sirf one-way he.
- **Worker redeploy zaroori:** `npx wrangler deploy -c wrangler.pricebot.toml` (Workers Builds push par khud bhi kar deta he).

## Meezab: poora party (adult + child + infant) ek hi search mein (v2.86)
- Pehle Meezab sirf **1 adult** par chalta tha (worker mein hard block). Ab portal jaisa **poora party**: **10 adult tak, 10 children tak, 10 infants tak** (lap + seat mila kar) — har group ka apna fare bhi aata he.
- **Kya badla:**
  - Worker `mezQuery()` ka 1-adult block gaya; body se `adults` / `children` / `infants_on_lap` / `infants_in_seat` le kar har passenger ka apna object banaya jata he (`AdultClsArray` / `ChildClsArray` / `InfantClsArray`, unique reference IDs ke sath).
  - Hadd se zyada bhejne par saaf error (maslan "Meezab mein adult 1 se 10 tak ho sakte hain").
  - Har fare mein ab **per-person fares** aate hain: `per_adult`, `per_child`, `per_infant`, `party_sum`, aur per-group baggage (`baggage_child`, `baggage_infant`). Reply mein top-level `pax` block bhi.
  - `amount` **poore party ka total** he (portal jaisa) — 1 adult par pehle jaisa hi.
- **App:**
  - Price Lookup ke passenger boxes ab **10 tak** (Adults 1–10, Children 0–10, Infants lap/seat 0–10).
  - Fare card par total + "total · 2 adults + 1 child" label; **"Per-passenger breakdown"** dabane par table khulti he: per person fare × count, group total, baggage. `Per-person fares markup ke baad ke agent fares hain` ka note bhi.
  - Header mein party dikhta he (pehle hardcoded "1 adult" tha). Single adult par card waisa hi simple rehta he — breakdown nahi.
  - Adhoori search resume karte waqt passenger counts bhi wapas set hote hain; country search bhi party ke hisaab se chalti he.
- **Live verify (16 Nov 2026):** 2 adult + 1 child + 1 infant = **186,747 PKR** total, per-person fares ka jod bilkul wohi; 10 adult / 10 child / 10 infant 33 second mein mukammal.
- **Worker redeploy zaroori:** `npx wrangler deploy -c wrangler.pricebot.toml` (Workers Builds push par khud bhi kar deta he).

## Airport dropdown ke 3 bache hue bugs (v2.86)
- **Ek saath do lists:** ek field se doosri par jaate waqt purani list `body` par pari reh jati thi (naya mount hone se uska reference kho jata tha aur wo kabhi band nahi hoti thi). Ab har list par `data-ab-drop` he — naya mount hone se pehle purani hata di jati he, aur doosri field khulte waqt pehli band ho jati he.
- **Tab switch par list float karti rehti thi:** `switchTab()` aur `render()` shuru mein `abDropCloseAll()` — app dobara banne se pehle list saaf.
- **Tez tap par nayi list band ho jati thi:** `blur` ka 200ms timer sirf wohi list band karta he jo us waqt khuli thi (`if(drop === mine)`), is liye nayi khuli list bachi rehti he.

## Meezab budget barha diya: 60 → 150 (v2.85)
- Rozana Meezab budget ab **150 searches/din** he (pehle 60). Counter wahi **00:00 UTC = 05:00 PKT** par reset hota he.
- **Auto-refresh** cap bhi **15 → 40 per din** (per browser), kyunke budget barh gaya he. Manual ↻ par koi cap nahi.
- App help line aur `budget x/150 bache` isi hisaab se update.
- `MEZ_DAILY_CAP` variable se ise aur barha/ghata sakte hain (Settings → Variables), code chhede baghair.
- **Worker redeploy zaroori:** `npx wrangler deploy -c wrangler.pricebot.toml` — warna deployed worker purana 60 ka cap hi rakhega. Settings card ka copy-code bhi v2.85 se sync he.

## Dropdown + Meezab budget: adhoora kaam mukammal (v2.84)
- **Airport suggestion dropdown (v2.84):** ye kaam adhoora chhoda gaya tha — sirf "Airports load ho rahi hain…" wali list bahar tap par band hoti thi, **asli list** (jo matches dikhati he) khuli reh jati thi aur agle box ke neeche chhup jati thi.
- Ab ek hi dropdown manager (`abDropMount`) sab airport fields aur client-name suggestions ke liye: list **`document.body` par `fixed`** banti he, is liye card ke overflow se clip nahi hoti; jagah kam ho to input ke **oper** khulti he, warna neeche; screen ke kinare se chipakti nahi.
- **Bahar tap / scroll / resize:** bahar tap karne par foran band, page scroll ya phone ghumane par input ke sath khud adjust. (Pehle scroll karne par list input se alag ho jati thi.)
- **Keyboard bug fix:** dropdown mein country row pehle aati he, is liye Arrow Down/Up se highlight aur Enter se pick **ek row shift** ho rahe thay (country row ki wajah se). Ab `rowOffset` ke sath sahi row highlight/select hoti he.
- **Meezab ka "search limit reached" (v2.84)** — asal mein Worker ka apna **rozana budget** tha (60 searches/din, v2.85 se **150**), jo pehle pre-check par hi kat jata tha:
  - Cap ab `MEZ_DAILY_CAP` variable se badla ja sakta he (default **150**); counter **00:00 UTC = 05:00 PKT** par reset hota he.
  - **Unit ab search shuru hone par** katta he (portal ne Search ID diya), login/HTTP fail par budget zaya nahi hota.
  - Worker replies mein `budget: {cap, used, left, reset_at}` aata he; app results ke header mein **"budget 41/60 bache"** dikhata he.
  - Limit khatam hone par 429 ka **saaf message + reset waqt** aur country rows mein chhota note; **auto-refresh** khud band reh jata he (429 nahi karta).
  - **Cache 5 → 10 minute** — wohi route dobara search karne par budget kharch nahi hota. Country search har airport par ek search leti he, is liye help line mein likha he.
- **Worker redeploy zaroori:** `npx wrangler deploy -c wrangler.pricebot.toml` (naya budget code + 429 details live karne ke liye). Settings card ka copy-code bhi isi version se sync he.

## Price Lookup compact (v2.83)
- **Lambi hidayat chhup gayi:** tab ke oper wala bara paragraph ab ek chhoti **“Setup / help”** line hai jo tap karne par khulti hai (agar Worker URL set nahi he to wo khud “⚠ Setup baqi he” dikhati hai). Price note, country-search tareeqa aur Ignav ki request-limit wali baat usi ke andar.
- **Market (currency) box hata diya** — search hamesha **PKR** mein hoti hai.
- **Max results box hata diya** — Ignav se jo aayen sab dikhte hain (pehle 15 par kat jate thay). Meezab pehle se hi saari flights laata hai.
- **Chhote boxes:** Trip / Class / Adults / Children / Infants ab compact (34px) aur phone par bhi **3 columns ke grid** mein — From, To aur dates hi bare hain. Pehle ye 6 boxes phone par poori screen le lete thay.
- Trip select dates ki row se nikal kar compact row mein — desktop par date boxes ka overflow bhi theek ho gaya (ab sirf 2 date boxes barabar column mein).
- **⇄ Swap** button — ek tap mein From/To badal jate hain (reverse route search ke liye).
- `faMax` / `faMarket` ka purana saved form data chup chaap ignore hota hai, is liye purani settings kharab nahi hotin.
- Chhoti safai: band (disabled) field ab halka dikhta hai — maslan one-way par "Return date" saaf pata chalta hai ke wo kaam nahi kar raha. Touch par tap ke baad button/summary par blue focus ring chipki nahi rehti.
- Sirf app ka change — Worker redeploy ki zaroorat nahi.

## Tab badalne par search band nahi hoti (v2.82)
- **Masla:** Meezab (ya Ignav) ki search chal rahi ho aur aap doosra tab khol lein, to wapas aane par results ka dabba **khaali** milta tha — search adhoori lagti thi. Wajah: `render()` har tab change par poora page `innerHTML` se dobara banata he, is liye "search chal rahi he" ka card aur error message — jo sirf DOM mein the — mit jate the.
- **Fix:** search ka haal ab DOM ke bajaye app ki state mein rehta he (`MEZ.stage`, `MEZ.stageNote`, `MEZ.error`, `MEZ.busy`). Tab switch par wahi card khud dobara banta he, is liye:
  - search chal rahi ho → **"Search chal rahi he — results aate hi yahin dikhenge"** card wapas dikhta he
  - error aaya ho → wahi error wapas dikhta he
  - country search chal rahi ho → `N/M ho chuke` ke sath list wahi rehti he, rows live update hoti hain
  - button ka haal bhi ek jagah se set hota he (`mezSetBtnBusy`), is liye wapas aane par "search chal rahi he…" sahi dikhta he
- **Adhoori search ka resume:** search ke inputs (from/to/date/non-stop) `sessionStorage` (`ab_mez_pending`) mein rakhe jate hain. Agar search beech mein ruk jaye (tab switch, phone sleep, page reload, ya network timeout), to wapsi par card aata he:
  **"Adhoori search mili — KHI → DXB · 10 Dec 2026"** ke sath **▶ Dobara search karein** button. Ek tap par wahi search chalti he. Search mukammal hone par ye record khud clear ho jata he.
- **Watchdog:** 3.5 minute se zyada koi search latki rahe to button khud chalu ho jata he aur error dikhta he (pehle button hamesha ke liye "search chal rahi he…" par atak sakta tha). Phone jagane par bhi ye check chalta he.
- **Popular routes card hata diya:** Price Lookup se "Popular routes" (KHI→DXB waghera) aur "ya in websites par dekhein" (sasta ticket / Google / Kayak) card nikal diye — form aur Meezab results ab seedha upar aate hain.

## Country search: sirf UAE nahi, saare mulk (v2.81)
- **Dropdown mein country row:** ab **To** ya **From** mein country ka naam likhne par dropdown mein sab se pehle **🌍 <Country> — poore mulk ke fares (N airports)** row aati he, us ke neeche us mulk ke airports. Us row par click karne se poora mulk search ho jata he.
- **Masla kya tha:** airport data (`mwgg/Airports`) mein 236 mulkon mein se **166 mulkon ka naam sirf ISO2 code** ki shakl mein hota he — `AL` (Albania), `CO` (Colombia), `BR` (Brazil), `GS`, `PG` waghera. App ke paas sirf 78 mulkon ke naam the, is liye `Albania`, `Colombia`, `Brazil` likhne par kuch nahi milta tha. `UAE` is liye chalta tha ke us ka naam `AE` ke bajaye seedha "UAE" likha hua he.
- **Fix:** mulkon ka naam ab **240 mulkon** ke liye mojood he, aur purana phone cache (jis mein sirf codes hain) load hote waqt khud naam mein badal diya jata he — user ko kuch clear nahi karna parta.
- **Ab chalta he:** `UAE`, `Saudi Arabia`, `Qatar`, `Pakistan`, `UK`, `USA`, `Albania`, `Colombia`, `Brazil`, `Mexico`, `Greece`, `Thailand`, `Japan`, `Iceland`, `Kosovo`, `Kenya`, `Nigeria`, `Australia`, `Greenland`… — 236 mulk ke 7,918 airports.
- **USA / KSA ka faisla:** ye asal mein airport codes bhi hain (`USA` = Concord, `KSA` = Kassala). Ab pehle country alias dekha jata he, is liye `USA` ya `KSA` likhne par mulk hi khulta he; asli airport chahiye to code ki jagah airport ka naam likhein ya dropdown se chunein.
- Country search pehle ki tarah **8 bade airports** leti he, 3 parallel, price-wise — sirf ab har mulk par.

## Plane ka nishan: seedha Price Lookup (v2.80)
- **Header:** company name (**AB Travels**) ke sath hi ek sunehri ✈ button — ek tap par **Price Lookup** khul jata he. Pehle fares tak pohanchne ke liye ☰ → Price Lookup karna parta tha.
- **Mobile quick bar:** 7 buttons ke beech mein wohi ✈ nishan (gold circle) ubhra hua he — Sales · Invoice · Files · **✈** · Expense · Pending · Menu. Jab Price Lookup khula ho to circle roshan (amber glow) ho jata he.
- Agar Price Lookup pehle se khula he to nishan sirf page ko oper scroll karta he (dobara load nahi karta), is liye typed route/date aur results zaya nahi hote.
- Chhoti screens (400px se kam) par nishan thora chhota ho jata he, taake koi label kate na.
- Sirf UI change — fare logic, worker ya data par koi asar nahi. Worker redeploy ki zaroorat nahi.

## Auto-refresh aur country search (v2.79)
- **Auto-refresh:** Meezab results ke tools mein `Auto refresh` select — `Off` / `Har 3 min` / `Har 5 min` / `Har 10 min`. Timer sirf Price Lookup tab khula aur visible ho tab chalta he; doosre tab par jaane ya browser background mein jaane par ruk jata he, wapsi par foran check hota he. Refresh cache skip karta he (`fresh: true`) taake naye prices aayen. Header mein `auto-refreshed` aur `cached` ka label dikhta he; ↻ button se kabhi bhi manual refresh.
- **Budget guard:** har refresh Meezab ke 60/day quota se ek search leta he, is liye auto-refresh din mein **15** tak mehdood he (per browser counter, header mein "aaj bache hue" dikhta he). Manual ↻ par koi cap nahi.
- **Country search:** **To** mein IATA code ki jagah country/city ka naam likhein — `UAE`, `Saudi Arabia`, `Dubai`, `UK`, `USA`. App apni airport list (`mwgg/Airports`) se us country ke **8 bade airports** chunta he aur har airport ki search alag chalata he, phir sab ko **price-wise** ek list mein dikhata he: airline logo, airport code + city, stops, duration, sab se sasta fare aur fare count.
- **Row click:** kisi bhi airport par click karne se us airport ki **poori fare list** (cards, filters, airline strip, pages) khul jati he; upar country ka chip aur row highlight rehta he, aur ↻/auto-refresh usi airport ko track karta he.
- **Search progress:** sab airports **ek saath 3** chalte hain, is liye 8 UAE airports ~50 second mein poore ho jate hain. `3/8 ho chuke` live dikhta he, fail hone par us airport ki row par wajah likhi aati he — baqi results phir bhi aate hain.

## Meezab fares: platform, baggage filter, airline strip, tab state (v2.77)
- **Platform label:** har fare par chip dikhta he ke woh kis system se aaya — `Travelport`, `Hitit`, `NDC Emirates`, `NDC Flydubai`, `NZFlight`, `OneAPI`, `AirSial`, `Airblue direct`. Worker `EXT_<platform>_*` keys se pehchanta he, warna `Sys_SupplierID` se.
- **Baggage filter:** Sort/Stops panel mein naya `Baggage` select — `Any` / `Checked bag` / `Cabin only`. `0KG-0KG` ka matlab cabin only, khaali field ko kisi filter mein nahi ginte.
- **Airline strip:** results ke upar Meezab portal jaisa horizontal panel — har airline ka logo, naam, **sab se sasta fare** aur fare count. Kisi airline par click karne se list usi airline ki ho jati he, dobara click / "All airlines" se filter hat jata he. Strip stops/baggage filter ke mutabiq update hoti he.
- **Tab switch:** kisi doosre tab par jaane par Price Lookup ka typed text, chuni hui date/pax, Ignav results aur Meezab results **bache rehte hain**; wapsi par wahi scroll position milti he. Meezab search chal rahi ho to wapsi par progress card dikhta he.

## Meezab fares: saari flights, pages, logos (v2.76)
- **Saari flights:** pehle sirf pehla page (100 options) aata tha. Ab worker search ke **saare pages** uthata hai (250 per page, max 1,500 options) — KHI→DXB par 876 options se **863 unique fares**.
- **Page navigation:** har page 10 fares (25/50 bhi), neeche `‹ Prev  1 … 4 5 [6] 7 … 87  Next ›` aur "Page 6 of 87 · showing 51–60 of 863".
- **Sort & filter:** Price (low→high) / Duration / Departure, aur Stops: Any / Non-stop / 1 / 2+.
- **Airline logos:** pehle app ke andar ka `airlines/<code>.png`, warna Wi‑Fi se Kiwi CDN, warna airline code ka badge — network na ho to bhi card toota nahi dikhta.
- **Friendly detail:** depart/arrive time + airport code + city, total duration, `Non-stop` ya `1 stop · AUH`, har leg alag (flight number, aircraft ka naam maslan "Boeing 737 MAX 8", class), layover duration, baggage, refundable/changeable, seats left, overnight aur **Bus connection** chip.
- **Data sanity:** portal kabhi kabhi ghalat PKR amount bhejta he (KHI→DXB par FZ fare `8,077,840`) — sab se saste fare ke 50 guna se zyada wale rows hata diye jaate hain.

## Meezab Air se live fares (v2.75)
- **Naya:** Price Lookup mein Ignav ke saath ek alag button — **“Meezab Air — live PKR fares”**. Wohi route/date use hota hai jo form mein hai.
- Filhaal **one-way, 1 adult, Economy** (Meezab ki search query isi shape mein hai). PKR prices agent rate se aate hain.
- Worker `/meezab/search` khud login karta he (credentials Cloudflare secrets `MEZ_USER` / `MEZ_PASS` mein), 5 minute cache, rozana 60 search ka budget.
- Qareeb ke airport/bus connection jo Meezab lauta de (maslan KHI→AUH + **bus** AUH→Dubai) waise hi dikhte hain aur **Bus connection** label ke saath — fare sasta lagta he lekin asal airport alag hota he.
- Duplicate supplier rows (wahi fare, wahi flights) ek dafa dikhte hain.

## Mobile: naam par tap karne se options foran nazar aayein (v2.74)
- **Masla:** register mein naam par tap karne se neeche wala options menu (Paid/Unpaid, Invoice, Edit, Detail, Date, Delete) khulta hai, lekin phone par page **zoom** ho jaye (double-tap ya pinch) to wo menu "layout screen" ke neeche chala jata tha — sirf title nazar aata aur buttons ke liye neeche scroll karna parta.
- **Fix 1 — double-tap zoom band:** jadwal/buttons/links par `touch-action: manipulation`. Row par jaldi jaldi tap karne se ab page zoom nahi hota (pinch zoom waisa hi chalta hai).
- **Fix 2 — menu dikhne wali screen se chipakta hai:** agar page phir bhi zoom ho, to menu `visualViewport` se naap kar asal visible screen ke neeche pin hota hai aur zoom ke hisaab se chhota ho jata hai; zoom/scroll karne par saath saath khisakta hai.
- **Fix 3 — menu chhota:** phone par buttons ab 3 columns ke grid mein hain (pehle lambi qatar mein 3-4 lines), menu ki ooncha-i 70% screen se zyada nahi hoti.
- Sirf display/touch badla — sales data ya hisaab par koi asar nahi. Worker redeploy ki zaroorat nahi.

## Paid ticket ko dobara Unpaid karna (v2.73)
- **Masla:** Sale ek dafa **✔ Paid** ho jaye to wapas unpaid karne ka koi button hi nahi tha (sirf unpaid par ✔ Paid aata tha).
- **Fix:** Sales register mein paid sale ke `⋯` menu mein ab **↩ Unpaid** button hai. Confirm ke baad sale dobara **Pending Payments** mein aa jati hai (poori raqam ya jitni baqi ho).
- Agar us sale par darj payments poori raqam ke barabar hon (maslan staff ne payment lagayi thi), to unpaid karne ke liye wo payment entries bhi hata di jati hain — confirm dialog mein ye saaf likha aata hai. Warna sale unpaid ho kar bhi 0 baqi dikhti aur Pending mein na aati.
- **✔ Paid** dabane par ab toast aata hai jo batata hai ke ghalti ho to ⋯ → ↩ Unpaid.
- Header ka static badge bhi ab sahi version dikhata hai (pehle pehle frame mein purana number aata tha).

## Default tab: hamesha Sales (v2.72)
- **Har dafa app khulne par Sales tab** khulta hai. Pehle pichhla khula tab yaad rehta tha — kisi ne Expense/Settings par chhor diya ho to dobara wahi khulta tha.
- Tab badalna andar waisa hi hai; sirf nayi opening par shuruaat **Sales** se hoti hai (mobile quick bar ka highlight bhi Sales par aata hai).

## Phone quick bar: Expense button (v2.71)
- Neeche ki quick bar (sirf phones/tablets) ab: **Sales · Invoice · Files · Expense · Pending · ☰ Menu** — Expense Pending se pehle, ek tap door.
- 400px se chhoti screens par icon/label thora chhota kar diya, taake 6 buttons mein kuch kata na jaye.
- Naya tab nahi bana — wahi purana **Expenses** screen khulta hai (`data-tab="exp"`), is liye form, hisaab aur sync par koi asar nahi.

## Modern look (v2.69 / v2.70)
- **Cards:** kone 14px → **16px**, padding 16px, aur layered shadow (oper halki line + neeche narm gehri parchhai). Mouse wale device par card par hover karne se shadow thora ubharta hai.
- **Buttons:** kone 12px, primary/green par halki rangeeli parchhai (glow), dabane par halka "press" effect.
- **Fields:** kone 12px; focus par purana sakht outline hataya — ab **narm ring** (border + 3px halka halo) aata hai, dark aur OLED mein bhi.
- **Stat tiles (Summary/Monthly):** label 11px bold, number 21px tabular figures ke sath — figures ab line par line seedhe rehte hain.
- **Bottom quick bar:** ab **frosted glass** (translucent + blur) — peeche ka content halka dikhta hai, iOS jaisa look. OLED mein pure black frosted.
- **Sidebar:** halka vertical gradient aur active item par gold-tinted gradient (pehle flat grey tha).
- **Scrollbars:** patli, rounded, theme ke rang mein (pehle default moti grey).
- **Chhote touches:** "👁 Show totals" chip ab solid pill (dashed nahi), success banner par hari left accent line, toast rounded + blur, row action sheet ke oper wale kone rounded.
- Sirf **shakl** badli hai — koi button, tab, form ya hisaab ka kaam nahi badla. `prefers-reduced-motion` walon ke liye animation band.
- Poori tarah **CSS-only** change — Worker redeploy ki zaroorat nahi.
- **v2.70 fix:** card ki nayi padding un cards par bhi lag rahi thi jinki apni padding thi — Sales register ka toolbar card ke andar ghus gaya tha (square corners + adhoori line). Ab `sheet-bar` / `sheet-card` / ayat card ki padding waisi hi hai. Drawer ka scrollbar bhi patla aur drawer ke rang mein kar diya (dark/OLED mein patli lakeer jaisi dikh raha tha).

## Notification fixes: ab fail hone par sabab nazar aata hai (v2.68)
- **File add karne par notification na aane ki wajah chhupi hui thi** — app relay ki ghalti chup chaap nigal leti thi (`catch → false`). Ab:
  - fail hone par neeche **toast** aata hai: `⚠ Telegram notification nahi gayi — <sabab>` (maslan `origin`, `no_chats`, `relay 500`).
  - **Settings → 🤖 Team notifications** mein aakhri koshish ka nateeja tareekh ke saath likha hota hai (✓ gayi / ✗ nahi gayi + sabab).
  - Test button bhi ab asal sabab dikhata hai.
- **Purani/galat Chat IDs** ke sabab notification band na hon: agar Worker `no_chats` kahe to app **khud team list** (bot ke allowed chats) par dobara bhej deti hai.
- **Network / Worker 5xx** par ek dafa khud retry (Cloudflare → Telegram kabhi 15–40s leta hai).
- **Paste ki hui file** (clipboard se PDF/image) ab bhi team ko notify karti hai — pehle yeh jaan bujh kar "silent" thi. Sirf note ke dabbe ke andar Ctrl+V karne par notification nahi jati.
- Upload ke baad agar notifications Settings se **off** hain to message mein saaf likha aata hai.
- ⚠ Ek dafa check kar lein: **Settings → Team notifications** mein "Send notifications for new tickets and files" tick hona chahiye.

## Sales register: mouse wheel ab page bhi scroll karta hai (v2.66)
- **Masla:** register par mouse rakh kar wheel ghumane se sirf andar ki list scroll hoti thi aur page upar/neeche nahi hota tha — register se mouse hatana parta tha. Wajah: `.sheet-scroll` par `overscroll-behavior:contain` tha, jo list ke aakhir par bhi scroll ko page tak nahi jane deta.
- **Fix:** ab chaining normal hai (`overscroll-behavior:auto`) — list khatam hone par page khud aage scroll ho jata hai.
- **Chhoti list (maslan November ki kam sales):** agar rows itni kam hain ke andar scroll ki zaroorat hi nahi, to andar ka scroll box **hata diya jata hai** (`fit` class, JS se naapa jata hai) — poora page ek hi scroll mein chalta hai. List lambi ho to frozen header/columns wala box waise hi kaam karta hai.

## Drawer polish (v2.65)
- Drawer khulte hi active tab beech mein aa jata hai — lekin **MENU heading aur ✕ (close) button ab sticky** hain, is liye neeche wale tab (Settings, Monthly Accounts) par bhi band karne ka button hamesha nazar aata hai.
- Quick bar ke active tab ka gold accent bar thora neeche shift kiya taake bar ke top border par crop na ho.

## App ka naya link + origin fix (v2.64)
- **GitHub account ka naam badal gaya hai**, is liye app ka purana link `ali122.github.io/travel-office-hisab/` ab **404** deta hai. Naya live link: **https://abtravels.github.io/travel-office-hisab/** — bookmarks/home-screen icon dobara banayein.
- **Notification relay** (`pricebot-worker.js` ka `/notify`) sirf `ali122.github.io` origin qabool karta tha — naye host se aane wali Telegram notifications 403 ho rahi thin. Ab **dono hosts** (`ali122` aur `abtravels`) allowed hain, aur Telegram ke "📱 Open app" button ka URL naya hai.
- Worker redeploy zaroori hai (`npx wrangler deploy -c wrangler.pricebot.toml`). Redeploy se pehle bhi kaam chalana ho to Cloudflare → Worker → Settings → Variables mein `ALLOWED_ORIGIN = https://abtravels.github.io` set kar dein.
- Hardcoded purane links (`og:image`, company site ke canonical/og/schema URLs, staff portal ka logo, `scrape.js` UA) sab naye host par.
- **Bottom bar ka highlight fix:** Sales/Summary/Settings jaise pages par ab ghalat tab highlight nahi hota (quick bar sirf apne 4 tabs par active dikhati hai).
- Drawer khulte waqt seedha active tab par scroll ho jata hai.
- Invoice ka pehla heading ab **TYPE & AIRLINE** hai (pehle "INVOICE TYPE" heading ke neeche wahi "Invoice type" label dobara aata tha).

## Phone UI — neeche ki quick bar, chhota header, saaf forms (v2.63)
- **Neeche ki quick bar (sirf phones par):** Sales · Invoice · Files · Pending · ☰ Menu. Pehle har tab badalne ke liye ☰ kholna parta tha (2 taps); ab char sab se zyada use hone wale tabs ek tap mein, aur jo tab khula hai wo highlight rehta hai. Menu button wahi purana drawer kholta hai.
- **Header chhota:** phone par verse ki Urdu line ab ek line (tap kar ke poori khulti hai) aur Arabic font thora chhota — screen par ~30px zyada jagah. 410px se chhoti screen par theme/update buttons ab doosri line par nahi girte.
- **Tab badalne par page upar se shuru hota hai** — pehle agla tab beech mein khulta tha (jaise Invoice seedha "Trip type" par).
- **Header ki asli height naapi jati hai** (`--header-h`) — is liye "＋ New sale" jaisa jump target ab header ke neeche chhupta nahi.
- **Sales form ke boxes par labels** (Client name, Contact number, Detail, Cost price, Sale price) — pehle sirf placeholder tha, type karne ke baad box pehchanna mushkil tha.
- **Settings mein search box** — 13-screen lambi Settings mein sirf milte julte cards dikhte hain (khali karein to sab wapas).
- **Invoice form mein section headings** — Invoice type · Passengers · Flight details · Baggage & options.
- **Summary:** backup reminder ab summary ke **neeche** (pehle sab se upar bara button tha).
- **Buttons ka apna look:** bina rang wale `.btn` ab grey UA dabbe nahi (CSV button ka blue-on-grey text khatam); checkbox/radio ka ek hi style; naya focus-friendly accent.
- **Pichhla tab yaad rehta hai** — app dobara kholne par wahi tab khulta hai.
- Mobile ki quick bar aur `main` ka bottom padding safe-area (iPhone home bar) ka khayal rakhte hain.

## GitHub account renamed: Ali122 → abtravels (2026-11-13)
- New links: app **https://abtravels.github.io/travel-office-hisab/** · company website **https://abtravels.github.io/**
- Old `ali122.github.io` links stopped working (GitHub does not redirect Pages sites); repo links on github.com still redirect.
- Updated everywhere in code: price bot relay origin + Telegram "Open app" button, `scrape.js` user agent, staff portal logo URL, app's default GitHub backup repo (`abtravels/travel-office-hisab-backup`), staff portal default `GITHUB_REPO`, and the website's canonical/OG/JSON-LD URLs.

## Company website (2026-11-13)
- Public AB Travels website: **https://abtravels.github.io/** — files live in the separate repo `abtravels/abtravels.github.io` (`index.html`, `style.css`, `main.js`, `assets/logo.png`). Static, free GitHub Pages, no build step or dependencies.
- The old path `/travel-office-hisab/company/` now holds a small redirect page to the root site (query strings are preserved, so shared links keep working).
- **English + اردو** toggle in the header: switches text, `<html lang/dir>` (full RTL), page title, meta description and the prefilled WhatsApp message, then remembers the choice in `localStorage` (`abt-lang`).
- Contact shown: WhatsApp **0314-3176560**, mobile **0314-3176560**, alternate **0310-3311199**, email **ahmedbrothers053@gmail.com**. No street address is published yet.
- The quote form has **no backend**: on submit it validates name/phone and opens `wa.me` with the details prefilled. Nothing is stored on the website.
- Tested 320–1920px, English/Urdu, mobile menu, form validation, all links, no console errors, no horizontal overflow.

## Sales register uses the full laptop width (v2.62)
- On a laptop/desktop the **Sales** tab now stretches to the window instead of sitting in an 820px column, so both side margins are used and the table no longer needs left/right scrolling at 1280px and wider.
- Cell padding is slightly tighter on wide screens so Cost, Sale, Profit, Status, Type, Detail, Pax, Phone and actions all fit in one view.
- Other tabs keep their normal width; phones/tablets below 1000px keep the sideways-scroll grid unchanged.

## Sales register column order (v2.61)
- Columns now run **Cost → Sale → Profit → Status**, then Type, Detail, Pax, Phone and the actions button. The Σ footer row follows the same order.
- CSV export already uses Cost, Sale, Profit, so both views match.

## Sales register — top totals panel removed (v2.60)
- The **Cost / Sale / Profit / Persons** strip above the sales grid is gone. Those figures are already in **Monthly summary** and in the grid's Σ footer row, so the register is now shorter on mobile.
- Nothing else changed: month filter, search, grid columns, row actions and the Σ footer totals still work the same.

## Sales register refinements (v2.59)
- **Month khud current month par khulta hai** — pehle har dafa "All months" aata tha. Agar is mahine koi sale na ho to sab se naya mahina jis mein sales hain khulta hai; sales hi na hon to "All months".
- **Actions ab ek chhota `⋯` button** — us par tap (ya row par tap) se neeche menu khulta hai: ✔ Paid · 🧾 Invoice · ✏ Edit · **📝 Detail** · 📅 Date · ✕ Delete. Row ke andar baqi buttons chhupe rehte hain, is liye **actions ke liye left/right scroll khatam** — ye column hamesha daayen freeze hai (mobile par bhi).
- **Naya sale sab se oper** — pehle ek hi date ki sales naam ke hisab se lag jati thin; ab date ke andar **jo sale baad mein add hui wo pehle** dikhti hai (latest first).
- **Date column mein sirf din** (jab koi mahina chuna ho) — `7`, `9` waghera; "All months" par poori tareekh `07/11/26`. Mahina/year upar filter aur sheet title mein pehle se likha hota hai.
- **Detail ab form se bhi bhar jata hai** — Add New Sale form mein naya **Detail** box (route / PNR / note, e.g. `KHI-DXB EK601`). Purani sale ka detail badalne ke liye row ke `⋯` → **📝 Detail** (khali chhodein to purana rahega, mitane ke liye `-`).

## Sales register — Google Sheets jaisa grid (v2.58)
- **Sales tab** ka list ab **spreadsheet jaisa** hai: row numbers (#), column headers, poori grid lines, aur har sale ek chhoti single-line row mein — lambi cards khatam, is liye neeche scroll kam karna parta hai.
- **Header row aur Date column frozen** hain — 600 sales hon to bhi naam/tareekh samne rehte hain, sirf andar ka hissa scroll hota hai.
- **Khaas columns pehle**: Date · Client · **Sale** · **Profit** · **Status** (Paid/Unpaid + baqi raqam) — phir Cost, Type, Detail, Pax, Phone.
- **Bari screen par Actions column daayen frozen** — scroll karte waqt bhi ✔ Paid / 🧾 Invoice / ✏ Edit / 📅 Date / ✕ Delete samne rehte hain.
- **Kisi bhi row par tap** karein to neeche chhota menu khulta hai: ✔ Paid · 🧾 Invoice · ✏ Edit · 📅 Date · ✕ Delete (mobile par bhi asaan).
- Upar wahi ek patli patti: **Month filter + Search**. Search karte hi **totals bhi update** hote hain (jitni rows nazar aa rahi hain unka Sale/Profit).
- Neeche **Σ totals row** (Cost / Sale / Profit / Persons) — bilkul sheets ke TOTAL jaisa.
- **⬇ CSV** button — jo rows nazar aa rahi hain wo CSV file ban jati hain, Google Sheets ya Excel mein seedha khul jati hain.
- **"＋ New sale"** button form kholta hai; sale save hote hi form band ho kar naya row sheet mein samne aa jata hai.
- "Move sales to another month" aur "Clean up sales" (duplicates / clear all) ab alag chhote collapsed cards mein — main view saaf rehta hai.
- Chhota fix: Pending Payments ke reminder messages par ab **toast** (neeche confirmation) aata hai; pehle `notify` galti se local variable tha.

## Contact number + payment reminders (v2.57)
- **Add New Sale** form mein ab **Contact number** ka box hai. Number sale par save hota hai aur client record mein bhi (purana number khali ho to).
- Sale likhte hi client ka naam likhte hi number bhi auto-fill ho jata hai (client suggestions).
- Sale ka ✏ (edit) par bhi contact number poocha jata hai — purani sales ka number wahin add kar sakte hain.
- **Pending Payments** mein har unpaid sale aur client entry par number dikhta hai, aur teen buttons milte hain:
  - **📞 Call** — phone par seedha call (tel: link).
  - **💬 WhatsApp** — payment reminder message bhar kar WhatsApp khulta hai (naam + raqam + tareekh).
  - **🔔 Remind team** — Telegram par team ko yaad dila deta hai (naam, raqam, number).
- Pending Payments ke top par **"Remind team: all pending"** button — poori pending list (naam + raqam + number) ek message mein team ko bhej deta hai.
- Sales list mein bhi unpaid sale ke saath contact number dikhta hai.

## Telegram reliability (v2.55 / v2.56)
- **"Webhook: timeout"** ka asal reason: status page har baar Telegram API pe wait karta tha, aur Cloudflare → Telegram ki raasta 15–40s leti hai (kabhi block bhi hoti hai). Ab webhook info **KV mein cache** hoti hai (cron har 10 min refresh karta hai) — status page ab foran jawab deta hai aur sach dikhata hai.
- `tg()` mein **ek retry** add hua hai (timeout / network error / flood-control par dobara try), aur timeout 20s → 40s barha hai — Telegram temporarily slow ho to notification drop nahi hoti.
- App ka relay request timeout 30s → 70s (worker ke retry ka intezaar karta hai).
- Worker live: **v2.56** — status page par `Webhook: connected`, relay dono team chats par OK.

## Reminder fixes + UI polish (v2.54)
- **"kal raat 10 bje"** ab **kal** raat 10 baje par lagta hai (pehle aaj raat par lag jata tha).
- **"raat 12 bje"** ab raat 12:00 (midnight) hai — pehle dopahar 12:00 ban jata tha.
- Notification messages mein dobara "PKT PKT" nahi aata (pehle har reminder message mein "PKT PKT" likha tha).
- Reminders ab Durable Object mein store hote hain: do `/remind` ek saath bhejne par dono bachte hain, aur cron ke chalne ke beech naya reminder add karne par purana delete nahi hota.
- Event qareeb ho (lead times nikal chuke hon) to reminder **event ke waqt** par bhi lag jata hai — pehle "waqt guzar chuka hai" error aa jata tha.
- Invoice par "PASSENGERS (3)" likha ho to 3 rows dikhti hain (khali naam/NIC bhi).
- UI: mobile par header ki ayat 2 lines par clamp hoti hai (tap se poori khulti hai), sale form ke "Status / Method / Commission" ke labels ab visible hain, keyboard focus ring add hua hai.
- Checks: `python -m unittest discover -s tests -v` — price bot aur staff worker ke behaviour checks (Node ya headless Chrome se, offline).

## Reminder fixes (v2.52 / v2.53 — dost ka kaam)

## No added-by names anywhere (v2.51)
- Ticket Files and the staff portal no longer show **who uploaded** a file. The "Aap ka naam (uploads par)" box is gone from the app.
- New uploads do not store an uploader name at all; Telegram notifications already carry no added-by name.
- Old files and backups that still contain `uploadedBy` keep working — the field is simply never displayed.
- Staff portal: deploy `staff-worker` again (`npx wrangler deploy` in `staff-worker/`) to get the same change there.

## Sale — number of persons (v2.50)
- The **Add New Sale** form now has a **Number of persons** field (default **1**, 1–99). It is stored on the sale as `persons`.
- It is **informational only**: cost, sale, profit and all monthly totals stay exactly as entered — increasing persons never multiplies them.
- Sales list shows a 👥 badge when persons is above 1, and the Ticket Summary line shows the total person count for the filtered month.
- The sale edit (✏) prompt now also asks for the person count, and creating an invoice from a sale pre-fills the invoice passenger count from it.
- Older sales without the field are treated as 1 person; imports and backups keep working unchanged.

## Passenger IDs stay aligned (v2.49)
- Multi-passenger invoices keep blank lines in the NIC/Passport box, so a passenger with no NIC does not take the next passenger's ID. Applies to the app invoice form and the staff portal form.

## Multi-city proxy (v2.47)
- The price bot Worker forwards `/search` to Ignav's `/fares/search` endpoint, using the existing proxy budget and configuration.
- Run `python -m unittest discover -s tests -v` for the offline release checks. These checks do not exercise live bookings, payments, or Ignav.

## Price alert preview (v2.46)
- Bot price notifications now start with the **route + current price** on the first line (e.g. `KHI → DXB · 15 Dec 2026 · PKR 85,400`), so the phone notification preview shows everything without opening the message.
- Applies to both `alertText` (target/drop alert) and `updateText` (periodic price update); the change details (previous price, target, fare legs) follow on later lines.
- `pricebot-worker.js` v2.46 redeploy karein (`npx wrangler deploy -c wrangler.pricebot.toml`); bindings/secrets wahi rahenge.

## Price Lookup — children & infants (v2.45)
- Price Lookup now supports **adults, children (2–11), infants on lap (<2) and infants in seat**, using Ignav's official request fields (`adults`, `children`, `infants_on_lap`, `infants_in_seat`). Fields are sent only when above zero, so a plain 1-adult search sends exactly the same request as before.
- Validation: one lap infant per adult, and at most 9 seated passengers (adults + children + infants in seat).
- Ignav returns one **party total** per fare (`PriceModel` has amount/currency/status only, no per-person split), so results are labelled "party total".
- **One search = one Ignav request**, regardless of passenger count. The proxy `MAX_DAILY_PROXY` and bot `MAX_DAILY_REQUESTS` budgets count requests, not passengers; failed requests are not billed.
- UI-only `__max` / `__party` fields are stripped before sending (Ignav uses `additionalProperties: false` and rejects unknown fields).

## Setup guide fix (v2.44)
- The app's Telegram price-bot setup card now lists the required `WATCH_INDEX_DO` Durable Object binding (`WatchIndex`, SQLite, migration `watch-index-v1`) and the `npx wrangler deploy -c wrangler.pricebot.toml` path. Pasting only the Worker code is not enough for v2.42+.

## Audit fixes (v2.42)
- Browser notification requests are verified by the HTTPS origin check (the app-side bot token is no longer required; the old token field is optional/legacy). Staff continues to use the shared `NOTIFY_KEY` secret.
- Concurrent watch-index changes use a SQLite Durable Object instead of overwriting one KV array. First use imports existing watch keys from KV, including keys missed by the old index. Cron does not list KV every minute.
- Staff invoices preserve blank passenger ID slots so IDs stay paired with names.
- Price bot deploy: `npx wrangler deploy -c wrangler.pricebot.toml`. Requires `WATCH_INDEX_DO` binding and `watch-index-v1` migration (`WatchIndex`, SQLite); pasting code alone into an unconfigured Worker is insufficient.

Single-file web app for a travel agency's monthly accounts. No build step, no server:
open `index.html` in any browser. The whole UI is in English.

**Live app:** https://abtravels.github.io/travel-office-hisab/

## What it does

- Monthly accounts: income, expenses, ticket profit, net profit
- Tickets / Umrah bookings — paid / unpaid, per-month filter
- Partners: Umair & Sarmad — share earned, withdrawals, balance
- Father (Owner) withdrawals; Waseem commission & salary (Staff)
- Loan tracker, charity at a configurable rate (per-month override possible)
- Client pending payments (bakaya) with per-month filter
- Month-wise import from a Google Sheet (one file per month) via Apps Script web app
- Sync to Google Sheets (`HisabData` cell) so phone and PC stay together
- Excel (CSV) report: one selected month, all months in one file, or one file per month

## Google Sheet sync

1. Put the Apps Script code (shown inside the app: Settings → Google Sheet setup) into
   the Sheet's **Extensions → Apps Script**, then deploy as a **Web app** (execute as: me,
   access: anyone).
2. In the app: Settings → paste the deployment URL + the Sheet **File ID** → Test.
3. Each month has its own Sheet file — change the File ID, then **Import**.

The app keeps data in `localStorage` and pushes a JSON copy to the Sheet.

## Version

Current version is shown in Settings and in the header badge. Bump `APP_VER` on every release.

## Files

- `index.html` — the whole application (HTML + CSS + JS + embedded Apps Script code)
- `logo.png` — AB Travels logo (header + favicon)

## PDF to Word (structured, iLovePDF style)

Settings/PDF-to-Word tab: **Convert mode** -> *iLovePDF style* reads the PDF text layer,
vector lines, embedded images and page geometry directly (no canvas render needed) and
builds an editable .docx with:

- A4 page size + margins taken from the PDF
- real Word tables (detected from ruled grids), headers/footers repeated on every page
- bold/italic/font family/size, alignment and spacing
- embedded images at their original positions
- scanned pages handled via Tesseract OCR word boxes (render-free when a full-page image exists)

*Simple text only* mode keeps the original text/OCR behaviour. Engine libs (pdf.js, docx.js,
Tesseract.js) load from CDN on first use.

## Data-safety notes

- GitHub backup/sync files never contain the PAT (stripped on export, push, snapshot, share).
- Restore paths (syncPull, backup-file restore, Undo snapshot) merge missing sections
  (clients, invoices, bills, airlineIds, ...) from local state, so an older GitHub/backup
  file cannot wipe newer local data. An explicitly empty array on the remote is respected.
- Settings -> GitHub Sync shows a permanent masked-token connection badge that survives reloads.

## Version

Current version: **2.00**. Bump APP_VER and #verBadge on every release.

## PDF to Word - Exact look mode (v2.01)
- Renders every page to a high-res image (logo, shapes, colors, tables, borders) embedded as full-page background
- Adds transparent, floating, absolutely-positioned editable text frames at exact PDF positions (font family, size, bold/italic, align, white/black auto-detected from background)
- Result opens in Word looking exactly like the PDF - click any text and edit it in place. iLovePDF-style mode remains for native, reflowable Word objects (tables/headers/margins).
- The app bundles pdf.worker.min.js (~1 MB, same version as bundled pdf.js) so page rendering does not depend on a CDN worker. Do not delete it.
## Version
Current version: **2.01**. Bump APP_VER and #verBadge on every release.

## Mobile tables (v2.02)
- render() har data table ko .table-wrap (overflow-x:auto) mein wrap karta hai, aur mobile par card-style stacked rows bana deta hai (data-label ke sath) - action icons (edit/unpaid/delete/invoice/date) kabhi clip ya off-screen nahi hote.
- Invoice print preview (#invPrint) ko wrap nahi kiya jata taake PDF capture ka layout barqarar rahe.
## Version
Current version: **2.02**.

## Price Lookup (Amadeus) - v2.03
- Settings -> Amadeus - live flight prices: one-time setup = free developers.amadeus.com account (API Key + Secret) + free Cloudflare Worker proxy (~5 min, no credit card). Worker code is inside the app (copy button). API secrets NEVER reach the app or browser - only the Worker talks to Amadeus; app calls /flights and /health on your Worker URL.
- New nav tab: Price Lookup - enter From/To (IATA codes), date, adults, non-stop filter, currency (PKR/USD/AED/SAR/EUR), class, and see real-time published fares sorted by price (airline, times, stops, duration, seats, fare class, grand total). Copy any fare to clipboard to send to a client. Popular-route presets + sasta ticket/Google Flights/Kayak backup links included. Indicative fares; booking via consolidator/airline portal.
## Version
Current version: **2.03**.

## Version
Current version: **2.31** (Email share opens Gmail compose with recipient prompt; larger ayah/Urdu fonts; staff portal daily ayah; price bot v2.29 quiet hours + updates; invoice share row).

## Price Lookup - Ignav (v2.12) - Cloudflare Worker proxy
- Amadeus Self-Service was decommissioned 17 July 2026 (all free keys disabled) - that integration is removed.
- New provider: Ignav (ignav.com). First 1,000 successful requests are a one-time free allowance (not monthly); after that $2 per 1,000. Failed requests are not billed. API key stays in a Cloudflare Worker proxy (browser calls are blocked by Ignav). Setup: Settings -> Flight prices - Ignav -> copy worker code -> deploy on Cloudflare -> set IGNAV_API_KEY secret -> paste Worker URL.
- Price Lookup tab: one-way, round-trip and multi-city (2 legs), airport autocomplete, adults, cabin class, non-stop, market (PKR/AED/SAR/GBP/USD/INR/QAR), max results; results show airline + flight number, times, duration, stops/via airports and price, with Copy fare and Book/links.
- Security: the Ignav API key is stripped from backup files, GitHub sync payloads, undo snapshots and share links (same treatment as the GitHub PAT); it stays on the device and survives restores.

## Sasta route price snapshots (free)
- `.github/workflows/sasta-prices.yml` runs Playwright Chromium every 30 minutes on a public repo (free Actions minutes) and reads Sasta's public SEO route pages.
- Top 16 routes only; output is `data/sasta/<origin>-<destination>.json` with a route-level `amount`, `observed_at`, `source_url`. It is cached/indicative, not date-specific availability.
- Price Lookup fetches `data/sasta/khi-dxb.json` (etc.) and shows a **Sasta Ticket — route price · External / indicative** card under Ignav results. Missing file / failed scrape = badge hidden, manual Sasta link remains.
- The scraper does not log in, bypass CAPTCHA or book. If Sasta changes markup/WAF, the job fails gracefully and the last good JSON stays.

## Staff portal (v2.16) — separate Cloudflare Worker
- `staff-worker/` is a password-only staff portal at `staff-abtravels.<subdomain>.workers.dev`. No email or OTP; the password is a Worker secret and the browser gets a 12-hour signed `HttpOnly` cookie.
- Staff can add partial payments on receivables and unpaid tickets, view/add/edit clients (no delete), create their own bookings, create ticket/Umrah invoices for any client (save + print), print/share invoices for their own bookings, open/share the shared Ticket Files, and use PNR Lookup. Saved staff invoices appear in the owner app's Invoice tab too.
- Cost, profit, expenses, partners, Father, loans, settings, airline IDs, backups and the GitHub token never reach staff. Staff bookings are saved with `createdBy: "staff"`, `cost: 0` so the owner can add the real cost.
- Setup, secrets and testing: see `staff-worker/README.md`. The Worker writes to the same `HisabData.json`; press **Pull now** in the owner app to see staff changes.


## Price Lookup fix (v2.08): Ignav requires a server proxy
- Cause of 'check connection': Ignav's API is not callable from browser JavaScript (key must stay server-side). Direct calls fail.
- Fix: one-click Cloudflare Worker proxy code inside Settings (free plan). Worker adds the key server-side and exposes /health, /fares, /round-trip, /booking-links with CORS.

## Price Lookup — Kiwi/Tequila (v2.19)
- Second free source alongside Ignav. `KIWI_WORKER_CODE` (Settings → Kiwi prices) deploys a separate Cloudflare Worker that proxies `api.tequila.kiwi.com/v2/search` with the key stored server-side as `TEQUILA_KEY`.
- Setup: tequila.kiwi.com/portal/signup → free key → deploy worker → set secret → paste Worker URL → Save & test.
- One-way searches hit the worker's `/kiwi` endpoint in parallel with Ignav; results are converted to the same itinerary shape and merged into the sorted list with a **Kiwi** badge and a direct "Kiwi par book" deep link. Prices show as *unverified* (indicative).
- Currency follows the Pricing market selector (PKR default). `kiwiProxy` URL is device-specific (stripped from shared state, like `ignavProxy`).
## Kiwi/Tequila removed (v2.21)
- Tequila public signup closed May 2024 (invitation-only per Kiwi.com policy), so the v2.19 Kiwi integration was fully reverted — Ignav is again the only live source in Price Lookup. The v2.19 worker code remains in git history if a Tequila key is ever obtained.
## Telegram price bot (v2.24)
- New Settings card: "Telegram price bot" with a one-click copy of `pricebot-worker.js` (also kept in the repo root).
- One Cloudflare Worker does both jobs: the Ignav proxy for the app and the Telegram bot with a 1-minute cron.
- Bot commands: `/price KHI DXB 01-12-2026` (one-way or `... 15-12-2026` round trip, options `adults=2 cabin=business market=AE nonstop`), `/watch ... target=85000 every=10`, `/urgent 1 60` (every minute for 60 minutes), `/list`, `/stop 1|all`, `/book 1`, `/budget`.
- Alerts on target price hit or a 5%+ drop, max one alert per 10 minutes; only `verified` fares can alert.
- First `/start` claims the bot (owner chat stored in KV); every other chat is refused (`This bot is private`).
- Safety: daily search budget (default 60, `MAX_DAILY_REQUESTS`), reserved before each Ignav call; protects the 1,000 one-time free searches and the KV 1,000 writes/day limit.
- Secrets (`IGNAV_API_KEY`, `TELEGRAM_BOT_TOKEN`, optional `TELEGRAM_WEBHOOK_SECRET`) live only in the Worker; nothing is stored in the app or its backups.
- Setup guide: `PRICEBOT.md`.

## Mobile-friendly price bot (v2.25)
- Natural messages: `DXB to KHI 15 December`, `DXB KHI 15 Dec har 30 minute`, `EK601 DXB KHI 15 December` — Roman Urdu/English, city names or IATA codes, `kal`/`aaj`, `har ghantay`, `har 2 ghantay`.
- Tracking end time (`... kal raat 10 baje tak` or `until=2026-12-14T22:00`, Pakistan time); the watch deletes itself and tells you when time is up.
- Inline buttons on every reply: 1 / 5 / 10 / 15 / 30 / 60 min, Pause, Book, Stop; new `/interval`, `/pause`, `/resume` commands.
- Specific flight filter for both one-off prices and watches (`flight=EK601` / `EK601` in a normal message).
- Every fare and alert shows the check time (PKT) and the source (Ignav, verified only).
- App proxy now has its own best-effort daily counter (`MAX_DAILY_PROXY`, default 200) and an optional `ALLOWED_ORIGIN` check, so the public `/fares` route cannot silently drain the whole Ignav allowance. The Ignav dashboard spending limit remains the hard stop.

## Invoice overnight arrival (v2.26)
- Invoice ab arrival ki apni date dikhata hai. Agar flight raat ko utarti hai (arrival time departure se chhota, e.g. 11:05 PM → 2:05 AM), to arrival `02/12/26 (+1)` — agle din — print hoti hai, departure ki date nahi.

## Shared price bot (v2.27)
- Team access: owner `/share <chat_id>` se member add karta hai (`/unshare` se remove, max 10). Member apna ID `/id` se le sakta hai.
- Ek hi watch list sab members ke liye: koi bhi `/watch`/`/stop`/`/interval` chalaye, sab par asar hota hai.
- Price alerts, budget/end-time messages aur naya-watch notice **tamam allowed chats** ko jate hain.
- Worker status page par owner aur team chats dikhte hain; bot version `v2.27`.

## Ticket Files — shared PDF library (v2.33)
- New nav tab **Ticket Files**. Upload a saved ticket PDF/image from the PC (or drag & drop); it is stored once in the private GitHub backup repo under `tickets/` (20 MB per file, PDF/JPG/PNG).
- The invoice share row's old **LocalSend** button is now **📁 Files**: it saves the generated invoice straight into the shared library, so no download/re-upload or PC→phone transfer is needed.
- Only small metadata (client, PNR, file name, size, uploader, time) goes into `HisabData.json`, so every device that has the app (mobile, Sarmad, staff) sees the list after the normal GitHub sync. Files download on first open and are cached on the device.
- Client and PNR auto-fill from the file name when they match an existing client/ticket/invoice.
- **WhatsApp** button: on a phone the share sheet opens with the PDF already attached (no LocalSend step). On a PC the PDF downloads and WhatsApp Web opens at the client's saved number with a ready caption.
- Staff portal: new **Ticket Files** tab; the Worker proxies downloads through `/api/file?id=...`, so staff never receive the GitHub token.
- Deleting a file in the app removes it from GitHub; other devices drop it on their next sync (or **Refresh** on the tab).
- Staff Worker must be redeployed once after this version for the staff tab to appear.

## Team push notifications (v2.34)
- New Settings card **Team notifications (free push)**. Notifications use [ntfy.sh](https://ntfy.sh) — no account, email or OTP.
- Setup once: press **New topic** → **Save & send test** → install the free **ntfy** app on every phone (Play Store / App Store) → `+` → paste the topic → Subscribe. On a PC, open `https://ntfy.sh/<topic>` and press Subscribe.
- Notifications are sent automatically for: a new sale/ticket in the app, a new Ticket File upload, an invoice saved to Ticket Files, a new staff booking, and a staff payment.
- The topic is a shared secret: anyone who knows it can read the notifications (client names/PNRs are included). Share it only with the team; press **New topic** to rotate it.
- If ntfy.sh is unreachable, the app keeps working; only the notification fails (silently in the background).
- The Worker reads the topic from `HisabData.json`, so staff-originated notifications work without any extra Worker secret.

## Ticket Files: links, notes and pasted documents (v2.35)
- New **Paste link / document** card in Ticket Files:
  - **Link** — e.g. a Google Drive or airline booking URL. Stored as a clickable entry with Open link / Copy / WhatsApp.
  - **Note / document text** — paste a document's text (max 4,000 characters). Stored in the synced data with View / Copy / WhatsApp.
  - **📋 Paste from clipboard** — a PDF/image in the clipboard is uploaded as a file; text/URL fills the form. Pasting a PDF/image into the note box also works.
- **These entries never send a push notification.** Notifications remain only for real ticket-file uploads, new sales, staff bookings and staff payments.
- Links are the cheapest option for big documents: keep the file on Drive and paste the link, so GitHub storage is not used.
- Staff portal shows links with Open/Copy and notes with View/Copy.

## GitHub storage — not unlimited
- GitHub Free is **not unlimited**: recommended repo size is under **1 GB** (soft; GitHub may contact you above it), a single file is capped at **100 MB**, and Git LFS gives 1 GB free (not used here).
- Each Ticket File upload is one commit. Deleting a file removes it from the current tree but the old copy stays in git history, so the repo does not shrink immediately.
- A typical 200 KB ticket PDF ≈ 5,000 files per 1 GB. That is years of normal use, but use Drive links for big documents and delete old ticket files occasionally.
- GitHub Pages (the app itself) is limited to 1 GB site size and 100 GB/month soft bandwidth; the app is under 1 MB.

## Notification server setting (v2.36)
- Team notifications ab **configurable ntfy server** use karti hain. Naya field: **Settings → Team notifications → Notification server** (default `https://ntfy.sh`).
- Kyun: kuch networks/ISPs (jaise ghar ka broadband) `ntfy.sh` ko block kar dete hain — phone par "TLS error" ya "check internet" aata hai, halanki office Wi-Fi par pehle kaam kar raha tha.
- Working public mirrors: `https://ntfy.envs.net`, `https://ntfy.adminforge.de`, `https://ntfy.mzte.de`. Server field mein daal kar **Save & send test** karein, aur phone ke ntfy app mein bhi wahi server add karein.
- **Copy subscribe link** ab usi server ka link deta hai; staff Worker bhi wahi server use karta hai (redeploy zaroori).
- Default waisa hi hai, is liye purane users ka behaviour nahi badla.

## Version
Current version: **4.28** (app) · worker v4.26 — Telegram aur Discord ek saath jate hain; Discord Telegram ke intezar mein nahi rukta.

## Sale/file notification: Discord Telegram ke peeche nahi rukta (worker v4.26)
- **Report:** "Files ka notification aa raha hai, sale ka nahi" — aur v4.25 ke baad kabhi kabhi Telegram aur Discord dono par kuch nazar nahi aata tha.
- **Wajah:** worker `/notify` pehle Telegram bhejta tha (Cloudflare → Telegram kabhi 15-40s leta he ya timeout ho jata he) aur us ke **baad** Discord. Jab tak Telegram khatam na ho, Discord ruka rehta tha; client/page beech mein band ho to Cloudflare poora kaam cancel kar deta he — dono gayab. Files par ye kam mehsoos hota tha kyunke upload ke baad page khula rehta he.
- **Fix (worker v4.26):** Telegram ka kaam `tgJob` (async) mein alag chalta he aur Discord us ke sath **foran** bheja jata he — dono ka intezar `await tgJob` par hota he, phir wahi `tgOk`/`okAll` jawab. `tg_only` retry par Discord dobara nahi jata (wahi v4.25 wala niyam).
- Tests: `tests/telegram_worker_ok_checks.mjs` (Discord Telegram ke intezar mein nahi rukta — pending Telegram ke sath bhi Discord bheja jata he; source + embedded dono check).
- Worker `WORKER_VER` 4.26 — Cloudflare Workers Builds push par deploy karta he. App version same (4.28).

## Telegram notification chhoot gaya, Discord aya (v4.25)
- **Report:** "Sale add ki — Discord par notification aya, Telegram par nahi."
- **Wajah:** worker ka `okAll = (sent.length > 0 && failed.length === 0) || (discord && discord.ok)` tha. Telegram (Cloudflare → Telegram slow/blocked route, timeout) fail ho to bhi Discord ke ok hone par worker `ok:true` bhej deta tha. App usay success samajh kar **failed chats dobara bhejta hi nahi tha** — Discord aata tha, Telegram chup chaap chhoot jata tha. Settings mein bhi "Aakhri notification chali gayi" (sabz) dikhta tha.
- **Fix (worker v4.25):** `ok` ab Telegram ke bina true nahi hota jab Telegram configured ho — `tgOk = failed.length === 0 && (sent.length > 0 || token nahi || koi chat nahi)`, `okAll = tgOk && (sent > 0 || discord ok)`. Status 502 rehta he jab koi chat fail ho. Retry par worker `body.tg_only` dekh kar **Discord dobara nahi bhejta**, sirf Telegram.
- **Fix (app):** `tgRelayWhy` ab `ok:true` ke sath bhi `failed` chats ko error samajhta he (purane worker par bhi kaam karta he), `tgPost` failed chats ke liye hamesha retry karta he (15s / 90s / 180s — har retry phir 2 worker attempts, yani ~5 minute tak Telegram ke liye 8 koshishein) aur retry body mein `tg_only:true` bhejta he. Permanent Telegram errors (Bad Request / Forbidden / Unauthorized) par retry nahi hota.
- Agar Telegram token revoke ho gaya ho ya bot block ho to ab Settings → Team notifications mein **laal** line aur `Telegram: 0 sent, 2 failed (…)` detail nazar aati he (pehle chhupi rehti thi).
- Tests: `tests/telegram_relay_checks.mjs` (tg_only on retries, purane ok:true + failed wala case), `tests/notification_reliability_checks.mjs` (worker tgOk/okAll/discord skip).
- Version bump: `APP_VER`/`#verBadge` v4.25; Worker `WORKER_VER` 4.25 — Cloudflare Workers Builds push par khud deploy karta he.

## Saved invoice Share fix (v4.24)
- **Report:** v4.16 se Saved invoices list mein **Share** button he, magar iPhone par dabaane se kuch hota nazar nahi aata tha.
- **Wajah:** `invDoShare` PDF banti (`invPdfBlob(d)`, 1–2 second) hone ke baad `navigator.share` chalata tha. iPhone Safari share sheet sirf usi tap ke andar allow karta he — der hone par `NotAllowedError` aata tha, aur `shareSavedInvoice` usay `catch` mein **chup** kar jata tha. Har tap par nayi PDF banti thi (cache nahi hoti thi), is liye dobara dabaane par bhi wahi hota tha — bilkul SS share (v3.96) wali ghalti.
- **Fix:** bani hui PDF ab `invPdfCache` (wahi cache jo invoice preview ka share use karta he) mein rehti he. Pehli dafa PDF banti he aur try hoti he; fail hone par saaf message: **"PDF tayyar hai — Share dobara dabayen."** Doosre tap par wohi PDF cache se, usi tap ke andar share sheet kholti he (desktop/Android par pehli dafa hi PDF download + WhatsApp khul jata he).
- PDF build fail ho to alag message ("PDF nahi bani — internet check karein.") — pehle har error ek hi line kehta tha.
- Tests: `tests/invoice_saved_share_checks.mjs` (cache reuse, NotAllowedError message, build error message).
- Version bump: `APP_VER` and `#verBadge` to v4.24. App only — worker unchanged.

## Tracker: price barhne par bhi alert (v3.83)
- **Masla:** worker sirf price **girne** (Rs 1+) ya **target poora** hone par message bhejta tha. Price barhne par jaan bujh kar chup rehta tha — is liye rate barhne ki khabar nahi aati thi.
- **Fix:** ab price **barhne** par bhi alert (Rs 1+): `▲ Price barha — PKR … (+x%)`, purani price ke saath. Wahi rahe to chup, target/girawat pehle jaisa.
- Worker v3.83 redeploy zaroori he; app v3.83 mein Check for Updates. Tracker alert Telegram/Discord par jata he.

## Inputs aur entries CAPITAL (v3.82)
- Har **text input** mein chhote harf likhein to khud CAPITAL ho jate hain (cursor wahi rehta he) — client, route/PNR, detail, settings, file title, notes.
- **Sales register / tables** ki purani chhoti entries bhi CAPITAL dikhti hain (`#app td`).
- Number, date, time, password, email, URL wale boxes waise hi rehte hain.
- Mimd mein uppercase sirf **display** hai; copy/export karte waqt purani data value jaisi thi waisi rehti he (chahein to data bhi asal mein uppercase kar sakte hain).

## Booking expiry reminder — form refresh par bhara rehta he (v3.81)
- **Masla:** tracker list har 30 second mein refresh hoti thi — us ke saath reminder form dobara banta tha aur likha hua client/route/expiry mit jata tha (name aur route bhi).
- **Fix:** form ke fields ka draft render se pehle yaad hota he, aur refresh ke baad wapas bhara jata he. Save ya Cancel par draft saaf hota he (naya reminder khali form se shuru hota he). Edit par purani values wapas aati hain aur button "Reminder update karein" ban jata he.
- Har checked list render/auto-refresh ke liye `tests/expiry_checks.mjs` mein draft test add hua.

## Track this flight — clicked flight hi track hoti he (v3.80)
- **Masla:** ek hi flight number ki do flights ho sakti hain (aaj wali + kal ki delayed jo aaj ki date mein aa gayi). Tracker sirf flight number se search karta tha, is liye same number ki **sab se sasti** flight track ho jati thi — clicked wali nahi.
- **Fix:** fare card ka "Track this flight price" ab clicked fare ka **asal departure/arrival waqt** bhi form mein (chhupa hua) le jata he, worker usi ke qareeb wali flight chunta he (same number, nearest waqt).
- Tracker form mein flight badalne par purana exact waqt khud hat jata he; row par flight ke sath waqt bhi dikhta he (maslan `PA407 · 2:10 pm`).
- Worker v3.80 redeploy zaroori he; app v3.80 mein Check for Updates.

## Tracker price = Price Lookup total (v3.77, v3.78, v3.79)
- **v3.77:** tracker ab **tax per person × party** bhi jodta he. Pehle sirf base fare save hota tha — LHE→KHI, 2 adults: Price Lookup **52,700**, tracker **38,700**. Ab worker tax (app se `tax_per_person`) x passengers jodta he.
- **v3.78:** jo tracker pehle se bana he us mein tax field hi nahi hota. App display mein tax khud jodti he jab tak worker `taxIncluded` na bheje; naya worker purane trackers ko ek dafa tax ke sath save karta he.
- **v3.79 (asli bug):** worker har check par `taxIncluded: true` bhej deta tha, chahe tax 0 ho — is liye app samajhta tha ke tax pehle se shamil he aur phir bhi **38,700** dikhata tha. Ab:
  - worker `taxIncluded` sirf **tax > 0** par lagata he, aur `last.tax` bhi bhejta he;
  - app purane record par (jis mein tax field nahi) tax khud jodti he, aur **Check now** par current tax worker ko bhejti he;
  - naya worker ab tax ke saath alert/target bhi theek karta he.
- Worker version **3.79** — status page sahi version dikhata he.

## Price bot: KV list limit fix (v2.41)
- Cloudflare KV free plan mein **1,000 list requests/day** hoti hain. Bot ka cron har minute `KV.list` chalata tha (1,440/day), is liye ~15 ghante mein 90% usage email aa jati thi.
- Ab watches ek hi `w:index` KV key mein track hoti hain; cron sirf `get` karta hai. Pehli baar index missing ho to ek dafa `KV.list` se migrate hota hai, phir nahi. Cron `*/1 * * * *` hi rehta hai, urgent mode bhi kaam karta hai.
- `pricebot-worker.js` v2.41 redeploy karein; KV binding aur secrets wahi rahenge.

## Notifications: Telegram via Worker relay (v2.39)
- Telegram notifications ab **Worker relay** se jati hain: app → `ab-travels-ignav.umair5075.workers.dev/notify` → `api.telegram.org`.
- Kyun: kuch ISPs ghar ke broadband par `api.telegram.org` bhi block karte hain. Pehle app seedha Telegram par `no-cors` se bhejti thi — fail hone par bhi "Test bhej diya" dikhta tha aur message kahin nahi jata tha.
- Naya Settings field **Notification relay (Worker URL)** (default `https://ab-travels-ignav.umair5075.workers.dev`); khali chhorne par default use hota he.
- Relay Telegram ka response check karta hai; failed requests ko success nahi dikhata. Browser request ke liye device-local bot token zaroori hai.
- `/notify` origin aur token verify karta hai, sirf bot ke allowed team chats ko bhejta hai, aur 120/hour soft cap hai.
- **Staff portal** `PRICEBOT` service binding se relay use karta hai. Dono Workers par same `NOTIFY_KEY` secret set karein. Chat IDs synced settings se aati hain; khali hon to bot ki team use hoti hai.

## Team notifications via Telegram — ntfy removed (v2.37)
- The ntfy system (topic/server settings, ntfy.sh push) is fully removed after repeated mobile delivery problems. Telegram is now the notification channel: reliable push on every phone, no battery settings, no extra app beyond Telegram.
- New Settings card **🤖 Team notifications (Telegram)**: paste the **bot token** (from @BotFather — the same token the price bot uses) and **chat IDs** of every team member (each member messages the bot once, then copies their ID from `https://api.telegram.org/bot<TOKEN>/getUpdates`). Save & send test.
- Sends directly from the browser via the Bot API (`sendMessage`, no-cors GET) — no worker changes needed. Fires on: new sale/ticket, new Ticket Files upload, invoice saved to Ticket Files.
- `tgBotToken` is device-local and stripped from sync/backups (like the PAT and Ignav key). Leftover `ntfyTopic`/`ntfyServer`/`ntfyOn` keys are stripped from sync and deleted locally when the Telegram card is saved — this also silences the staff worker's ntfy calls (its code reads the removed topic key). Staff booking/payment notifications will need a small staff-worker update later if wanted.



## Price bot: sab se sasta indicative fare bhi dikhega (v2.38)
- `/price` replies, watch ke price updates aur alerts mein ab verified best ke ilawa **sab se sasta unverified (indicative) fare** bhi show hota hai: `💡 Sab se sasta (indicative/unverified): PKR … — booking se pehle confirm karein` — sirf tab jab wo verified best se sasta ho.
- Ye aggregator-vs-airline-direct pricing ka farq dikhata hai (masalan airarabia.com ka direct price Ignav ke verified price se sasta ho sakta hai).
- Agar kisi route par koi **verified fare hi na mile**, to `/price` ab blank message ke bajaye indicative cheapest dikhata hai warning ke saath.
- Alerts aur triggers waise hi **verified-only** hain — sirf display/labels badle hain, alert behaviour nahi.
- Worker redeploy zaroori hai: Settings → **Telegram price bot** card se naya code copy karein → Cloudflare Worker → Edit code → paste → **Deploy**.



## Telegram reminders — price bot ab alarm bhi deta hai (v2.52)
- Naya command: `/remind <kaam> <waqt>` — masalan `/remind Air Arabia: Usama ki booking 1 bje expire hogi` → team ko **12:00 aur 12:30 par alarm** (default: 1 ghanta + 30 min pehle).
- Waqt Roman Urdu mein: `1 bje` = 1 PM (1–7 baje, bina subah/raat ke, dopahar), `subah 7 bje`, `raat 11 bje`, `9:30`, `kal 1 bje`, `15 December 1 bje`, `30 min baad`, `2 ghantay baad`.
- Apne lead times: `lead=60,30,10` (comma list; `0` = event ke waqt par). `/reminds` — upcoming list · `/unremind R12` · `/unremind all`.
- Reminders quiet hours (02:00–09:00 PKT) ke doran bhi aate hain — ye explicit alarms hain.
- Storage: ek KV key `reminds`; cron har minute check karta hai, sirf fire par 1 KV write (KV.list bilkul nahi — budget-safe).
- Worker v2.52 redeploy zaroori hai (DO binding ke sath, `wrangler.pricebot.toml` recommended).



## Reminder waqt ab 12-ghantay (am/pm) mein (v2.53)
- `/remind` ke tamam messages (confirmation, alarm, `/reminds` list) ab waqt 12-ghantay ke format mein dikhate hain: `10 Nov 2026 1:00 PM PKT` (date + am/pm dono).
- Sirf display badla — reminders ka kaam waisa hi hai. Worker v2.53 redeploy zaroori hai.



## Sales register: PC par wheel hamesha PAGE scroll karta hai (v2.67)
- Masla: mouse register (Sales register grid) ke upar ho to mouse wheel pehle register ke andar ke scroll box ko pakar leta tha — page upar/neeche nahi jata tha; mouse ko register se bahar le jana parta tha.
- Ab desktop/mouse par register ka andar ka scroll box bilkul nahi banta (`@media (hover:hover) and (pointer:fine)` mein `.sheet-scroll` ka max-height hata diya gaya) — wheel ka matlab hamesha page scroll. Sticky column headers ab page ke header ke neeche chipakte hain (`top:var(--header-h)`).
- Mobile/touch par behavior nahi badla (andar ka scroll waisa hi hai). Sirf display fix — data ya save kaam par asar nahi. Worker redeploy ki zaroorat nahi.
