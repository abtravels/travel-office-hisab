# Graph Report - webapp  (2026-12-09)

## Corpus Check
- 133 files · ~237,064 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .toml 2, .ttf 1)

## Summary
- 1382 nodes · 3364 edges · 74 communities (66 shown, 8 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Invoice and ticket edits
- App shell, theme and crypto helpers
- Sasta prices workflow (YAML)
- Month calc, charity, statements
- CNIC scan and docx export
- Client ledger and payments
- Meezab UI test harness
- Price bot worker (Meezab fares)
- Staff worker and GitHub HTTP
- Sheet import and backup helpers
- File attachments library
- GitHub backup and merge
- Price trackers and Ignav proxy
- Fare aggregator form
- Test helpers (function extraction)
- Navigation and relay posts
- Telegram bot commands
- Tracker test harness
- Fare card rendering
- City picker and popovers
- Refund statement test
- Invoice HTML and print
- File cache and database
- Tracker scheduling and notifications
- Sync merge test
- Meezab auto budget and country
- Meezab parser test
- Invoice flight block
- Theme and invoice draft
- Reports and CSV export
- Meezab panel UI
- Meezab search form
- Worker behaviour test (Python)
- File sync test
- Repo tooling (Python)
- Fare and invoice flex test
- Worker HTTP and proxy
- Release checks workflow (YAML)
- Airport picker dropdown
- Sync merge state
- Telegram budget and reminders
- Durable Object storage test
- Invoice draft test
- Natural language date parser
- Ticket change test
- Airport list and ranking
- Meezab flexible dates
- Staff worker package config
- File sync pull test
- Expense and draw notification test
- Sale edit test
- Booking expiry test (Python)
- Profit trend chart test
- Portals and recents
- Contrast test
- Revenue test
- Ticket change test (Python)
- Trend and label test (Python)
- Worker test driver (Node)
- Reminders store
- Release workflow steps
- Device theme test
- Expiry test
- Monthly fixes test
- Invoice PDF and share
- Release checks (Python)
- App dialogs
- Update check and alerts
- Password setup dialog
- Invoice print colours
- Jekyll config

## God Nodes (most connected - your core abstractions)
1. `bind()` - 126 edges
2. `esc()` - 76 edges
3. `render()` - 73 edges
4. `dmy()` - 39 edges
5. `money()` - 36 edges
6. `mezRender()` - 35 edges
7. `esc()` - 31 edges
8. `meezabLookup()` - 30 edges
9. `today()` - 29 edges
10. `send()` - 25 edges

## Surprising Connections (you probably didn't know these)
- `mkTicket()` --indirect_call--> `d()`  [INFERRED]
  graphify-out/inline-app.js → tests/invoice_weight_checks.mjs
- `close()` --indirect_call--> `el()`  [INFERRED]
  graphify-out/inline-app.js → tests/refund_statement_checks.mjs

## Import Cycles
- None detected.

## Communities (74 total, 8 thin omitted)

### Community 0 - "Invoice and ticket edits"
Cohesion: 0.07
Nodes (47): addFixesToMonth(), airHash(), airLinkFix(), applyInvDocType(), applyStatPrivacy(), bind(), addItem(), tkAdjNow() (+39 more)

### Community 1 - "App shell, theme and crypto helpers"
Cohesion: 0.07
Nodes (40): autoUpdateCheck(), cardState(), clDaysLeft(), clPassBadge(), ghBytesFromB64(), ghBytesFromUrlB64(), ghBytesToB64(), ghBytesToUrlB64() (+32 more)

### Community 2 - "Sasta prices workflow (YAML)"
Cohesion: 0.05
Nodes (34): concurrency, cancel-in-progress, group, jobs, scrape, name, on, schedule (+26 more)

### Community 3 - "Month calc, charity, statements"
Cohesion: 0.12
Nodes (41): appliedNetFromInfo(), applyMonthNow(), autoDistribute(), tkPrevList(), charityCarry(), charityPaidSum(), clientBalanceText(), clientStatementHtml() (+33 more)

### Community 4 - "CNIC scan and docx export"
Cohesion: 0.07
Nodes (31): clBinarize(), clCnicDetails(), clCropBottom(), clDownscale(), clParseMrzText(), clScanFile(), loadPdfJs(), loadTesseract() (+23 more)

### Community 5 - "Client ledger and payments"
Cohesion: 0.16
Nodes (36): appToast(), askPayDate(), askRupees(), clientKey(), clientLedger(), clientPhoneFor(), clientStats(), closeRowSheet() (+28 more)

### Community 6 - "Meezab UI test harness"
Cohesion: 0.05
Nodes (33): aliasSrc, applied, applyCtx, autoCtx, autoSource, bnBlock, brandBtn, context (+25 more)

### Community 7 - "Price bot worker (Meezab fares)"
Cohesion: 0.08
Nodes (35): CABINS, CITY, MEZ_CABINS, MEZ_PLATFORM_BY_EXT, MEZ_PLATFORM_BY_ID, mezAirlineName(), mezFinishResult(), mezFlightDate() (+27 more)

### Community 8 - "Staff worker and GitHub HTTP"
Cohesion: 0.13
Nodes (35): api(), b64decodeUtf8(), b64encodeUtf8(), b64url(), buckets, bytesFromB64url(), cleanText(), clearCookie() (+27 more)

### Community 9 - "Sheet import and backup helpers"
Cohesion: 0.10
Nodes (33): bkExpBind(), hint(), leadsSet(), leadsSync(), bkExpCard(), ensureClientRecord(), extractFileId(), findKey() (+25 more)

### Community 10 - "File attachments library"
Cohesion: 0.10
Nodes (33): fileAddLinkNote(), fileCleanStoredName(), fileClipboardPaste(), fileDateStamp(), fileGuess(), fileNormalizeUrl(), fileOnPick(), filePasteKindChanged() (+25 more)

### Community 11 - "GitHub backup and merge"
Cohesion: 0.10
Nodes (30): applyBackupData(), blankState(), doPush(), downloadBackup(), ensureSettings(), fileRefreshList(), ghGetTokenSetupParam(), ghRemoveTokenSetupParam() (+22 more)

### Community 12 - "Price trackers and Ignav proxy"
Cohesion: 0.10
Nodes (32): addWatchKey(), alertText(), bestFare(), cheapestFare(), checkAll(), doPrice(), dur(), everyLabel() (+24 more)

### Community 13 - "Fare aggregator form"
Cohesion: 0.09
Nodes (29): faAgeText(), faApplyForm(), faClearResults(), faCopy(), faFieldVal(), faLoadBookingLinks(), faLoadSasta(), faPartyText() (+21 more)

### Community 14 - "Test helpers (function extraction)"
Cohesion: 0.08
Nodes (16): ctx, html, S, src, a, b, ctx, html (+8 more)

### Community 15 - "Navigation and relay posts"
Cohesion: 0.08
Nodes (30): closeNav(), flyGo(), flyMenuClose(), flyMenuKey(), flyMenuOpen(), mezPostSearch(), navAutoLater(), navAutoStop() (+22 more)

### Community 16 - "Telegram bot commands"
Cohesion: 0.20
Nodes (30): allowedChats(), cmdBook(), cmdInterval(), cmdList(), cmdPause(), cmdPrice(), cmdQuiet(), cmdReminds() (+22 more)

### Community 17 - "Tracker test harness"
Cohesion: 0.07
Nodes (19): A, afterCheck, at, calls, checkedIds, env, EXPORTS, fares (+11 more)

### Community 18 - "Fare card rendering"
Cohesion: 0.12
Nodes (28): faAirlineName(), faDateTime(), faDurMins(), faMoney(), faOfferCard(), faTimeOnly(), mezAircraft(), mezBaggageLabel() (+20 more)

### Community 19 - "City picker and popovers"
Cohesion: 0.16
Nodes (25): chooseCity(), cityByCode(), cityLabel(), closeCities(), closePopover(), fromIso(), handleCityInput(), hideNotice() (+17 more)

### Community 20 - "Refund statement test"
Cohesion: 0.07
Nodes (23): close(), ag, card, change, ctx, dash, el(), html (+15 more)

### Community 21 - "Invoice HTML and print"
Cohesion: 0.12
Nodes (25): airNameOpts(), applyAyat(), ayatCard(), ayatPick(), esc(), ghConnBadgeHTML(), ghMaskPat(), ignavBadgeHTML() (+17 more)

### Community 22 - "File cache and database"
Cohesion: 0.13
Nodes (24): bindFilesTab(), fileAddTombstone(), fileBlobFor(), fileCacheDel(), fileCacheGet(), fileCachePut(), fileClientPhone(), fileCopyText() (+16 more)

### Community 23 - "Tracker scheduling and notifications"
Cohesion: 0.17
Nodes (23): checkTrackers(), mezBudgetDo(), mezBudgetError(), mezBudgetKey(), mezBudgetRead(), mezBudgetReset(), mezBudgetResetAt(), mezDailyCap() (+15 more)

### Community 24 - "Sync merge test"
Cohesion: 0.16
Nodes (11): b64(), clone(), device(), dev, html, makeGitHub(), gh, start() (+3 more)

### Community 25 - "Meezab auto budget and country"
Cohesion: 0.14
Nodes (20): absAsset(), mezAirIcon(), mezApply(), mezAutoBudgetLeft(), mezAutoBudgetUse(), mezAutoStart(), mezAutoTick(), mezCabinClass() (+12 more)

### Community 26 - "Meezab parser test"
Cohesion: 0.11
Nodes (18): context, escaped, falsePositive, mcPortal, mcq, merged, normalized, partyNorm (+10 more)

### Community 27 - "Invoice flight block"
Cohesion: 0.16
Nodes (18): airportCity(), airportFind(), airportName(), cacheAirLogos(), invAirLogo(), invArrDateInfo(), invBagForLeg(), invBagKg() (+10 more)

### Community 28 - "Theme and invoice draft"
Cohesion: 0.17
Nodes (17): abDropCloseAll(), applyTheme(), faCaptureForm(), fitSheetScrollers(), invDraftRead(), invDraftSave(), measureHeader(), mezInvoiceFare() (+9 more)

### Community 29 - "Reports and CSV export"
Cohesion: 0.17
Nodes (16): line(), csvVal(), downloadCsv(), downloadReport(), downloadReportEach(), monthAgg(), reportMonthList(), reportRows() (+8 more)

### Community 30 - "Meezab panel UI"
Cohesion: 0.22
Nodes (17): meezabLookup(), mezAbortStage(), mezBindPanel(), mezCancelRun(), mezClearStage(), mezLastSave(), mezLoadingCard(), mezMsg() (+9 more)

### Community 31 - "Meezab search form"
Cohesion: 0.16
Nodes (16): mezAirlineStats(), mezBagState(), mezBagTokens(), mezBase(), mezCabinLabel(), mezFilterNote(), mezFormSummary(), mezGo() (+8 more)

### Community 32 - "Worker behaviour test (Python)"
Cohesion: 0.23
Nodes (8): find_browser(), find_node(), replace_function(), run_with_browser(), run_with_node(), staff_source(), worker_source(), WorkerBehaviourChecks

### Community 33 - "File sync test"
Cohesion: 0.12
Nodes (12): capped, ctx, html, local, many, remote, S, src (+4 more)

### Community 34 - "Repo tooling (Python)"
Cohesion: 0.19
Nodes (3): main(), digest(), main()

### Community 35 - "Fare and invoice flex test"
Cohesion: 0.13
Nodes (10): c2, ctx, fetchSrc, html, k1, k2, k3, pf (+2 more)

### Community 37 - "Worker HTTP and proxy"
Cohesion: 0.21
Nodes (12): cors(), discordSend(), fetch(), jres(), meezabSearch(), mezLogin(), mezPost(), mezStep() (+4 more)

### Community 38 - "Release checks workflow (YAML)"
Cohesion: 0.15
Nodes (12): runs-on, timeout-minutes, jobs, checks, name, on, pull_request, push (+4 more)

### Community 39 - "Airport picker dropdown"
Cohesion: 0.23
Nodes (11): abDropClose(), abDropMount(), airportCountInCountry(), bindAirportField(), closeDrop(), openDrop(), pick(), showInfo() (+3 more)

### Community 40 - "Sync merge state"
Cohesion: 0.29
Nodes (13): fileIdMap(), fileMergeRemote(), fileTombstoneMerge(), fileUnionLists(), syncClone(), syncDedupeAutoQarza(), syncMergeItem(), syncMergeList() (+5 more)

### Community 41 - "Telegram budget and reminders"
Cohesion: 0.19
Nodes (13): budgetCap(), budgetKey(), cachedWebhookInfo(), checkReminders(), cmdBudget(), getQuiet(), page(), parseHHMM() (+5 more)

### Community 42 - "Durable Object storage test"
Cohesion: 0.17
Nodes (5): context, namespace(), source, Storage, trackerCall

### Community 43 - "Invoice draft test"
Cohesion: 0.15
Nodes (10): a, b, blank, c2, { ctx, store }, fields, html, now (+2 more)

### Community 44 - "Natural language date parser"
Cohesion: 0.26
Nodes (12): addDaysIso(), naturalDate(), naturalFlight(), naturalInterval(), naturalRoute(), naturalTarget(), naturalTime(), naturalUntil() (+4 more)

### Community 45 - "Ticket change test"
Cohesion: 0.17
Nodes (11): adv0, adv1, advCh, advFull, advOver, change, ctx, end (+3 more)

### Community 46 - "Airport list and ranking"
Cohesion: 0.22
Nodes (10): airportList(), airportsCache(), airportsNormalize(), countryCandidates(), countryName(), mezAirportScore(), mezAirportsReady(), mezCountryCode() (+2 more)

### Community 47 - "Meezab flexible dates"
Cohesion: 0.36
Nodes (11): mezCheapest(), mezFetchSearch(), mezFlexDay(), mezFlexKey(), mezFlexLabel(), mezFlexNote(), mezFlexRetry(), mezFlexStart() (+3 more)

### Community 49 - "Staff worker package config"
Cohesion: 0.20
Nodes (10): wrangler, description, devDependencies, wrangler@^4.0.0, name, private, scripts, deploy (+2 more)

### Community 50 - "File sync pull test"
Cohesion: 0.25
Nodes (6): b64(), html, makeCtx(), pull(), unb64(), wait()

### Community 51 - "Expense and draw notification test"
Cohesion: 0.20
Nodes (10): abbuBlock, abbuTail, between(), ctx, drawBlock, e, expBlock, fixBlock (+2 more)

### Community 52 - "Sale edit test"
Cohesion: 0.18
Nodes (9): html, local, local2, local3, mctx, nctx, remote, remote2 (+1 more)

### Community 54 - "Profit trend chart test"
Cohesion: 0.18
Nodes (10): ctx, dynamic, end, html, hues, ids, mids, NETS (+2 more)

### Community 55 - "Portals and recents"
Cohesion: 0.29
Nodes (10): addRecent(), bindView(), clean(), go(), portalDefaults(), portals(), portalsCard(), portalsSave() (+2 more)

### Community 56 - "Contrast test"
Cohesion: 0.24
Nodes (8): colourOf(), contrast(), darkGreen, greenOnWhite, html, luminance(), rule(), token

### Community 57 - "Revenue test"
Cohesion: 0.20
Nodes (8): all, card, ctx, fctx, html, msg, nov, S

### Community 60 - "Worker test driver (Node)"
Cohesion: 0.27
Nodes (6): envWithDO(), makeDO(), handle(), makeKV(), pktIsoOf(), show()

### Community 61 - "Reminders store"
Cohesion: 0.53
Nodes (9): addRemind(), claimDueReminders(), cmdRemind(), cmdUnremind(), parseLeads(), readReminds(), remindApi(), remindDoCall() (+1 more)

### Community 62 - "Release workflow steps"
Cohesion: 0.25
Nodes (8): steps, if, name, run, uses, with, node-version, python-version

### Community 63 - "Device theme test"
Cohesion: 0.25
Nodes (6): a, b, html, pc, phone, pick

### Community 64 - "Expiry test"
Cohesion: 0.29
Nodes (6): ctx, html, localIso(), past, plus(), soon

### Community 65 - "Monthly fixes test"
Cohesion: 0.25
Nodes (4): ctx, html, MONTH_NAMES, src

### Community 66 - "Invoice PDF and share"
Cohesion: 0.33
Nodes (7): ensureInvLibs(), invPdfBlob(), invPdfKey(), invShareLabel(), loadScriptOnce(), prepareInvPdf(), shareInvoice()

### Community 68 - "App dialogs"
Cohesion: 0.50
Nodes (5): _appDialogColors(), _appDialogNext(), _appDialogRender(), close(), onKey()

### Community 69 - "Update check and alerts"
Cohesion: 0.67
Nodes (4): appAlert(), appConfirm(), _appDialogPush(), runUpdateCheck()

### Community 70 - "Password setup dialog"
Cohesion: 0.83
Nodes (4): ghShowPasswordDialog(), close(), setErr(), submit()

### Community 71 - "Invoice print colours"
Cohesion: 0.50
Nodes (3): invPrintDarken(), invPrintInk(), lum()

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `d()` connect `Sheet import and backup helpers` to `Test helpers (function extraction)`?**
  _High betweenness centrality (0.155) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `bind()` (e.g. with `refundCliGive()` and `refundSupReceive()`) actually correct?**
  _`bind()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Invoice and ticket edits` be split into smaller, more focused modules?**
  _Cohesion score 0.06711915535444947 - nodes in this community are weakly interconnected._
- **Why does `importFromSheet()` connect `Sheet import and backup helpers` to `Invoice and ticket edits`, `App shell, theme and crypto helpers`, `Month calc, charity, statements`, `Client ledger and payments`, `File attachments library`, `Invoice HTML and print`, `Theme and invoice draft`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._
- **Should `App shell, theme and crypto helpers` be split into smaller, more focused modules?**
  _Cohesion score 0.07020408163265306 - nodes in this community are weakly interconnected._
- **Should `Sasta prices workflow (YAML)` be split into smaller, more focused modules?**
  _Cohesion score 0.04878048780487805 - nodes in this community are weakly interconnected._
- **Should `Month calc, charity, statements` be split into smaller, more focused modules?**
  _Cohesion score 0.12073170731707317 - nodes in this community are weakly interconnected._