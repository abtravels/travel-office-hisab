/* ================= SETTINGS ================= */
function viewSettings(){
  var st = S.settings;
  var html = "";
  // Settings bahut lambi hai — search box se sirf matching cards dikhein
  html += '<div class="card" style="padding-bottom:10px;"><label for="setSearch">Search settings</label>';
  html += '<input type="search" id="setSearch" placeholder="e.g. telegram, github, backup, invoice" autocomplete="off">';
  /* Ek tap par seedha us hisse tak (v3.35) — lambi page scroll nahi karni parti */
  html += '<div class="set-chips" id="setChips">'
        + [["telegram","Telegram"],["github","GitHub sync"],["backup","Backup"],["appearance","Theme"],
           ["invoice","Invoice"],["flight","Flight prices"],["passcode","Passcode"],["staff","Staff"],["update","Update"]]
            .map(function(c){ return '<button type="button" class="btn small" data-set-q="' + c[0] + '">' + c[1] + '</button>'; }).join("")
        + '<button type="button" class="btn small" data-set-q="">Sab dikhayein</button>'
        + '</div>';
  html += '<div class="hint" id="setSearchHint">Ye page lamba hai — type karein to sirf milte julte cards nazar aayenge.</div></div>';
  html += '<div class="set-group-title">App</div>';
  // Naya version — check for updates
  html += '<div class="card" data-collapse="set-version" data-open="0"><h2>App version (update)</h2>';
  html += '<div class="hint" style="margin-top:0;">Your version: <b>v'+esc(APP_VER)+'</b>. The app now checks automatically when it opens, when you return to the tab, and every 15 minutes — if a new version is live you will get an “Update now” prompt. You can also press this button. If it still shows the old number, clear the browser cache (Chrome: Settings → Privacy → Clear browsing data → Cached images and files).</div>';
  html += '<button class="btn small primary" id="checkUpdates" >Check for Updates</button>';
  html += '<div class="hint" id="updStatus"></div></div>';

  html += '<div class="set-group-title">Money &amp; office</div>';
  html += '<div class="card" data-collapse="set-rates" data-open="1"><h2>'+esc(T("seth"))+'</h2>';
  html += '<label for="setA">'+esc(st.partnerA)+'</label><input id="setA" value="'+esc(st.partnerA)+'">';
  html += '<label for="setB" style="margin-top:8px;">'+esc(st.partnerB)+'</label><input id="setB" value="'+esc(st.partnerB)+'">';
  html += '<div class="grid2" style="margin-top:8px;">'
        + '<div><label for="setCharity">'+esc(T("sadqa"))+'</label><input id="setCharity" type="number" min="0" max="50" step="0.5" value="'+esc(st.charityRate)+'"></div>'
        + '<div><label for="setLoan">'+esc(T("qarzap"))+'</label><input id="setLoan" type="number" min="0" max="100" step="1" value="'+esc(st.loanRate)+'"></div>'
        + '</div>';
  html += '<label for="setLoanBal" style="margin-top:8px;">'+esc(T("loanbal"))+'</label><input id="setLoanBal" type="number" inputmode="decimal" value="'+esc(st.loanBalance)+'">';
  html += '<button class="btn primary" id="saveSettings">'+esc(T("saveset"))+'</button>';
  html += '<div class="hint">Default: charity 2%, loan 40%. Set or correct the loan balance here.</div>';
  html += '</div>';

  html += '<div class="card" data-collapse="set-fixes" data-open="1"><h2>'+esc(T("fixkh"))+'</h2>';
  (S.settings.fixes||[]).forEach(function(f){
    html += '<div class="row" style="margin-top:8px; align-items:center;">'
          + '<input class="f-label" data-f-id="'+esc(f.id)+'" aria-label="Fixed expense name — '+esc(f.label)+'" value="'+esc(f.label)+'" placeholder="Name">'
          + '<input class="f-amt" data-f-id="'+esc(f.id)+'" type="number" min="0" inputmode="decimal" aria-label="Monthly amount (Rs) — '+esc(f.label)+'" value="'+esc(f.amount)+'" placeholder="Amount">'
          + '<label style="flex:0 0 auto; display:flex; align-items:center; gap:4px;"><input type="checkbox" class="f-on" data-f-id="'+esc(f.id)+'"'+(f.on?' checked':'')+'> Add</label>'
          + '</div>';
  });
  html += '<div class="row" style="margin-top:8px; gap:8px;">'
        + '<button class="btn small primary" id="saveFixes" style="flex:1; margin-top:0;">Save fixed expenses</button>'
        + '<button class="btn small" id="addFix" style="flex:1; margin-top:0;">'+esc(T("nfix"))+'</button>'
        + '</div>';
  html += '<div class="hint" id="fixStatus">Changes save automatically when you leave a field. To apply a new amount to an existing month, open Monthly Accounts and press &ldquo;Add / fix fixed monthly expenses&rdquo;.</div>';
  html += '</div>';

  html += '<div class="set-group-title">Team</div>';
  html += '<div class="card" data-collapse="set-staff" data-open="0"><h2>Staff portal link</h2>'
        + '<div class="hint" style="margin-top:0;">Waseem jaise staff ke liye alag password-protected portal. Link yahan save karein — Copy link se WhatsApp par bhej dein. Portal ka password yahan nahi rakha jata (wo Cloudflare Worker ke secret me hai).</div>'
        + '<label for="setStaffUrl">Staff portal URL (workers.dev link)</label>'
        + '<input id="setStaffUrl" value="'+esc(st.staffPortalUrl||"")+'" placeholder="https://staff-abtravels.xxx.workers.dev" autocomplete="off" style="font-family:monospace;">'
        + '<div class="row" style="margin-top:8px; align-items:center;">'
        +   '<button class="btn small primary" id="saveStaffUrl" style="flex:1.2; margin-top:0;">Save link</button>'
        +   '<button class="btn small" id="openStaffPortal" style="flex:1; margin-top:0;">Open portal</button>'
        +   '<button class="btn small" id="copyStaffUrl" style="flex:1; margin-top:0;">Copy link</button>'
        + '</div>'
        + '<div class="hint" id="staffUrlStatus" style="margin-top:8px; font-weight:600;"></div>'
        + '<div class="hint">Agar portal abhi deploy nahi hua: computer par <code>staff-worker</code> folder me <code>npm.cmd install</code>, <code>npx.cmd wrangler login</code>, phir secrets (<code>STAFF_PASSWORD</code>, <code>GITHUB_TOKEN</code>) set kar ke <code>npm.cmd run deploy</code> — URL <code>https://staff-abtravels.xxx.workers.dev</code> ban jayega. Details: staff-worker/README.md</div>'
        + '</div>';

  html += '<div class="card" data-collapse="set-telegram" data-open="0"><h2>Team notifications (Telegram)</h2>'
        + '<div class="hint" style="margin-top:0;">Nayi sale, manual kharcha ya partner ki nikasi par team ko <b>Telegram</b> notification aayegi. Worker par <code>DISCORD_WEBHOOK</code> set ho to wohi message <b>Discord</b> par bhi jata he.</div>'
        + '<label for="setTgRelay">Notification relay (Worker URL)</label>'
        + '<input id="setTgRelay" value="'+esc(st.tgRelay||"")+'" placeholder="https://ab-travels-ignav.umair5075.workers.dev" autocomplete="off" style="font-family:monospace;">'
        + '<div class="hint">Message pehle isi Worker ko jata he, phir Worker Telegram par bhejta he — is liye jo network <code>api.telegram.org</code> block karta he us par bhi notification chalti he. Khali chhorein to default Worker use hoga.</div>'
        + '<label for="setTgChats" style="margin-top:8px;">Chat IDs (comma se alag)</label>'
        + '<input id="setTgChats" value="'+esc(st.tgChatIds||"")+'" placeholder="123456789, 987654321" autocomplete="off" style="font-family:monospace;">'
        + '<div class="hint">Price bot par <code>/id</code> bhej kar chat ID lein. Owner <code>/share ID</code> se member add kare. Khali chhorne par bot ki poori team ko notification jayegi.</div>'
        + '<label for="setTgDiscord" style="margin-top:8px;">Discord webhook URL (optional)</label>'
        + '<input type="password" id="setTgDiscord" value="'+esc(st.tgDiscord||"")+'" placeholder="https://discord.com/api/webhooks/…" autocomplete="off" style="font-family:monospace;">'
        + '<div class="hint">Discord channel → Edit Channel → Integrations → Webhooks → New Webhook → Copy Webhook URL. Ye URL Worker ke <code>DISCORD_WEBHOOK</code> secret ka mutabadil bhi hai (Worker redeploy ke baad), aur private settings ke saath sync hoti hai.</div>'
        + (st.tgNotifyOn === false
            ? '<div class="hint" style="color:var(--red); font-weight:600; margin-top:8px;">Notifications abhi OFF hain — nayi sale, kharcha aur nikasi par kuch bhi nahi jayega. Neeche tick laga kar “Save &amp; send test” dabayein.</div>'
            : '')
        + '<label for="setTgToken" style="margin-top:8px;">Bot token (optional)</label>'
        + '<input type="password" id="setTgToken" value="'+esc(st.tgBotToken||"")+'" placeholder="123456:ABC-DEF…" autocomplete="off" style="font-family:monospace;">'
        + '<div class="hint">v2.42+ relay origin check se verify karta hai — token ki zaroorat nahi. Purane devices ke liye save reh sakta hai; khali chhor dein.</div>'
        + '<div class="row" style="margin-top:8px; align-items:center;">'
        +   '<button class="btn small primary" id="tgSave" style="flex:1.2; margin-top:0;">Save &amp; send test</button>'
        +   '<button class="btn small btn-del" id="tgRemove" style="flex:1; margin-top:0;">Remove</button>'
        + '</div>'
        + '<label style="display:flex; gap:8px; align-items:center; margin-top:10px;"><input type="checkbox" id="setTgOn" style="width:auto"'+(st.tgNotifyOn!==false?' checked':'')+'> Notify on new sales, manual expenses and partner withdrawals</label>'
        + '<div class="hint" id="tgStatus" style="margin-top:8px; font-weight:600;">'+tgLastHTML()+'</div>'
        + '<div class="hint">Token, chat IDs aur relay URL private GitHub data ke saath sync hote hain — har device par dobara add nahi karna padega. Sirf trusted devices/repo access walon ko dikh sakte hain.</div>'
        + '</div>';

  html += '<div class="set-group-title">Sync &amp; backup</div>';
  html += '<div class="card" data-collapse="set-github" data-open="1"><h2>GitHub Sync — replaces Google Sheet sync</h2>'
        + '<div class="hint" style="margin-top:0;">Aapka main app data ab aapke private repo ke <code>HisabData.json</code> mein sync hota hai. Token aur repo backup wale same hain; backup snapshots alag <code>backups/</code> folder mein safe rahtay hain. Google Sheet ab sirf monthly imports ke liye reh gayi hai.</div>'
        + '<label for="setGhPat">GitHub Token (PAT)</label>'
        + '<input type="password" id="setGhPat" value="'+esc(st.githubPat||"")+'" placeholder="ghp_… ya github_pat_…" autocomplete="off" style="font-family:monospace;">'
        + ghConnBadgeHTML(st)
        + '<div class="row" style="margin-top:8px;"><div><label for="setGhRepo">Repo</label><input id="setGhRepo" value="'+esc(st.githubRepo||"travel-office-hisab-backup")+'" placeholder="travel-office-hisab-backup"></div></div>'
        + '<div class="row" style="margin-top:8px; align-items:center; gap:8px;">'
        +   '<button class="btn small primary" id="ghSave" style="flex:1.35; margin-top:0;">Save token &amp; sync</button>'
        +   '<button class="btn small" id="ghSyncNow" style="flex:1; margin-top:0;">Push now</button>'
        +   '<button class="btn small" id="ghSyncPull" style="flex:1; margin-top:0;">Pull now</button>'
        + '</div>'
        + '<div class="hint" id="syncStatus" style="margin-top:8px; font-weight:600;"></div>'
        + '<div class="hint">Naya device: app khol kar same token aur repo paste karein, phir &ldquo;Save token &amp; sync&rdquo; — data khud load ho jayega. Token kisi ko bhi mat bhejein; backup file mein token kabhi nahi jata.</div>'
        + '<button class="btn small" id="ghSetupLink" style="margin-top:6px">Create password-protected token setup link</button>'
        + '<div id="ghSetupOut" style="display:none; margin-top:8px;">'
        +   '<label for="ghSetupUrl">Setup link — send via WhatsApp / SMS</label>'
        +   '<textarea id="ghSetupUrl" readonly rows="3"></textarea>'
        +   '<button class="btn small primary" id="ghSetupCopy" style="margin-top:6px">Copy setup link</button>'
        +   '<div class="hint">Password alag bhejein (call/SMS), link ke saath kabhi nahi. Link mein encrypted token hota hai — jiske paas link + password dono hon, wo token use kar sakta hai.</div>'
        + '</div>'
        + '</div>';

  html += '<div class="card" data-collapse="set-sheets" data-open="0"><h2>Google Sheets — only monthly imports</h2>';
  html += '<label for="setSyncUrl">Google link (import + auto GitHub setup — trusted people only)</label><input id="setSyncUrl" value="'+esc(st.syncUrl||"")+'" placeholder="https://script.google.com/.../exec">';
  html += '<label for="setOcrKey" style="margin-top:8px;">AI OCR key — OCR.space (free, behtar scanned reading)</label><input id="setOcrKey" value="'+esc(st.ocrApiKey||"")+'" placeholder="K h… (ocr.space/ocrapi se free key lein)" autocomplete="off">';
  html += '<div class="row" style="margin-top:6px; align-items:center;"><button class="btn small" id="saveOcrKey" style="flex:0 0 auto; margin-top:0;">Save key</button><span class="hint" id="ocrKeyStatus" style="flex:2; margin-top:0;"></span></div>';
  html += '<div class="hint">Ye free key NIC/Passport scan aur scanned PDF ke pages ko AI engine se parhne deti he — offline Tesseract se kafi behtar (Urdu bhi). Free key: <b>ocr.space/ocrapi</b> par email se register karein. Khaali chhorein to offline Tesseract hi chalega.</div>';
  html += '<label for="setImportId" style="margin-top:8px;">Sheet File ID (monthly imports yahan se aate hain)</label><input id="setImportId" value="'+esc(st.importId||"")+'" placeholder="Enter the File ID of the file for each month">';
  html += '<div class="hint">File ID = the long part of the file URL between /d/ and /edit. Enter the <b>January</b> file ID and save, and imports will read from the January file. Main data sync GitHub par hota hai; Google link sirf monthly Google Sheets se ticket/expense/loan import ke liye hai.</div>';
  html += '<div class="row" style="margin-top:8px; align-items:center;">'
        + '<button class="btn small" id="testSync" style="flex:0 0 auto; margin-top:0;">Test import</button>'
        + '<span class="hint hint-status" id="importStatus" style="flex:2; margin-top:0;"></span>'
        + '</div>';
  html += '<button class="btn small primary" id="importSheet" style="margin-top:10px">Import old Google Sheet data (tickets + expenses + loan)</button>';
  html += '<textarea id="batchIds" rows="3" aria-label="Sheet File IDs, one per line" placeholder="Optional: paste File IDs, one per line (leave empty to use the list saved in the app)" style="margin-top:8px; width:100%; font-size:11px; font-family:monospace; border:1px solid var(--line); border-radius:10px; padding:8px;"></textarea>';
  html += '<button class="btn small" id="importAll" style="margin-top:8px">Re-import all files (one click — old rows skipped, new duplicates marked)</button>';
  html += '<button class="btn small" id="copyShare" style="margin-top:8px">Copy sync link (trusted people only)</button>';
  html += '<div class="hint" style="font-weight:600;">Warning: this link grants automatic import + auto GitHub setup on the device that opens it. Share ONLY with people you fully trust — anyone with the link and your Apps Script URL can get the GitHub token and all app data.</div>';
  html += '<div id="syncReport" class="hint" style="margin-top:10px; line-height:1.7; word-break:break-word; background:var(--field); border:1px solid var(--line); border-radius:10px; padding:10px;"></div>';
  html += '<div class="hint">If import fails: (1) the deployment must have <b>Who has access: Anyone</b>, (2) the URL must end with <b>/exec</b> (not …/dev), (3) copy the URL again and paste it. The &ldquo;Test import&rdquo; button will tell you what is wrong. Main sync hamesha GitHub par hota hai.</div>';
  html += '</div>';

  html += '<div class="card" data-collapse="set-gas" data-open="0"><h2>'+esc(T("gascard"))+'</h2>';
  html += '<div class="hint">Main app sync GitHub par hota hai — Google script ab monthly imports ke saath private GitHub credentials bhi trusted devices ko bhejta hai.<br>1) Open the Google Sheet → <b>Extensions → Apps Script</b><br>2) Paste the new code below<br>3) Apps Script → <b>Project Settings → Script Properties</b> → add <b>GITHUB_TOKEN</b> = fine-grained PAT (Contents → Read and write); optional <b>GITHUB_REPO</b><br>4) <b>Deploy → Manage deployments → Edit → New version</b> (same …/exec URL), or <b>New deployment</b> with Execute as: Me, Who has access: Anyone<br>5) Trusted device opens the copied link → GitHub token/repo are saved automatically and latest data loads<br><br><b>WARNING:</b> Anyone who has this URL can call the script and receive the GitHub token. Share the link ONLY with people you fully trust.</div>';
  html += '<textarea id="gasCode" readonly aria-label="Google Apps Script code" style="width:100%; height:150px; font-size:11px; font-family:monospace; border:1px solid var(--line); border-radius:10px; padding:8px; margin-top:8px;">'+esc(GAS_CODE)+'</textarea>';
  html += '<button class="btn small primary" id="copyGas" style="margin-top:8px;">Copy code</button>';
  html += '</div>';

  // ===== Ignav — live flight prices (sasta ticket jaisa) =====
  html += '<div class="set-group-title">Flight prices &amp; bots</div>';
  html += '<div class="card" data-collapse="set-ignav" data-open="0"><h2>Flight prices — Ignav API (first 1,000 requests free)</h2>';
  html += '<div class="hint"><b>Setup (ek dafa, ~5 minute, free):</b><br>'
        + '1) <b>ignav.com/signup</b> → free account, email verify → dashboard se <b>API key</b> copy karein<br>'
        + '2) <b>cloudflare.com</b> → free account → <b>Workers &amp; Pages → Create Worker</b> → neeche diya code paste karein → <b>Deploy</b><br>'
        + '3) Worker → <b>Settings → Variables and Secrets</b> → secret add karein: <code>IGNAV_API_KEY</code> = aap ki Ignav key<br>'
        + '4) Worker URL (<code>https://xxx.workers.dev</code>) neeche paste karein → <b>Save &amp; test connection</b><br><br>'
        + '<b>Kyun proxy?</b> Ignav ki API browser se direct call manta nahi (safer hai) — is liye key server (Worker) par rehti hai aur app sirf proxy se baat karti hai. Key app/backup mein kabhi nahi aati.<br>'
        + '<b>Free:</b> first 1,000 successful requests are a one-time allowance (not monthly); after that $2 per 1,000. Failed requests are not billed.</div>';
  html += '<textarea id="ignavWorkerCode" readonly aria-label="Cloudflare Worker code" style="width:100%; height:150px; font-size:11px; font-family:monospace; border:1px solid var(--line); border-radius:10px; padding:8px; margin-top:8px;">'+esc(IGNAV_WORKER_CODE)+'</textarea>';
  html += '<button class="btn small" id="copyIgnavCode" style="margin-top:8px;">Copy worker code</button>';
  html += '<label for="setIgnavProxy" style="margin-top:12px;">Worker URL (proxy)</label>';
  html += '<input id="setIgnavProxy" value="'+esc(st.ignavProxy||"")+'" placeholder="https://xxx.workers.dev" autocomplete="off" style="font-family:monospace;">';
  html += '<div class="hint">Worker URL private GitHub data ke saath sync hota hai — naye device par Price Lookup khud kaam karegi. Ignav API key Worker par rehti hai, app mein nahi.</div>';
  html += '<label for="setIgnavKey" style="margin-top:8px;">Ignav API key (optional — sirf tab jab proxy use na karein)</label>';
  html += '<input type="password" id="setIgnavKey" value="'+esc(st.ignavKey||"")+'" placeholder="Your Ignav key" autocomplete="off" style="font-family:monospace;">';
  html += ignavBadgeHTML(st);
  html += '<div class="row" style="margin-top:8px;"><div><label for="setIgnavMarket">Pricing market (currency)</label><select id="setIgnavMarket">'
        + ['PK|Pakistan (PKR)','AE|UAE (AED)','SA|Saudi (SAR)','GB|UK (GBP)','US|USA (USD)','IN|India (INR)','QA|Qatar (QAR)'].map(function(o){
            var p = o.split("|");
            return '<option value="'+p[0]+'"'+((st.ignavMarket||"PK")===p[0]?" selected":"")+'>'+esc(p[1])+'</option>';
          }).join("")
        + '</select></div></div>';
  html += '<button class="btn small primary" id="saveIgnav" style="margin-top:8px">Save &amp; test connection</button>';
  html += '<div class="hint" id="ignavStatus" style="margin-top:6px; font-weight:600;"></div>';
  html += '<div class="hint">Prices <b>indicative</b> hain — booking consolidator/airline portal se hoti hai. Har search ek credit use karti hai.</div>';
  html += '</div>';

  // ===== Telegram price bot =====
  html += '<div class="card" data-collapse="set-bot" data-open="0"><h2>Telegram price bot (apna, free)</h2>';
  html += '<div class="hint">Telegram par route bhejein — bot sasta fare wapas bhejta hai. Price girne par khud alert karta hai, aur urgent ticket ke liye <b>har minute</b> check kar sakta hai.<br><br>'
        + '<b>Setup (ek dafa, free):</b><br>'
        + '1) Telegram → <b>@BotFather</b> → <code>/newbot</code> → naam + username → <b>token</b> copy karein<br>'
        + '2) Cloudflare → <b>Workers &amp; Pages → Create Worker</b> → neeche diya code paste → <b>Deploy</b><br>'
        + '3) Worker → <b>Settings → Variables and Secrets</b>: <code>IGNAV_API_KEY</code> aur <code>TELEGRAM_BOT_TOKEN</code> (Secret). Chahein to <code>TELEGRAM_WEBHOOK_SECRET</code> bhi.<br>'
        + '4) Worker → <b>Settings → Bindings</b> → <b>KV namespace</b> banayein, variable name: <code>KV</code><br>'
        + '5) <b>Settings → Bindings → Add → Durable Object namespace</b>: variable <code>WATCH_INDEX_DO</code>, class <code>WatchIndex</code> (SQLite), migration tag <code>watch-index-v1</code>. Is ke baghair <code>/watch</code> aur cron kaam nahi karenge.<br>'
        + '6) Worker → <b>Settings → Triggers → Cron Triggers</b> → <code>*/1 * * * *</code> add karein (har minute)<br>'
        + '7) <code>https://YOUR-WORKER.workers.dev/setup</code> kholein → phir Telegram mein bot ko <code>/start</code> bhejein<br><br>'
        + '<b>Wrangler (recommended):</b> repo ka <code>wrangler.pricebot.toml</code> KV, WATCH_INDEX_DO, migration aur cron sab set karta hai — <code>npx wrangler deploy -c wrangler.pricebot.toml</code>.<br><br>'
        + '<b>Commands:</b> <code>/price KHI DXB 01-12-2026</code> · <code>/watch KHI DXB 01-12-2026 target=85000</code> · <code>/urgent 1 60</code> · <code>/list</code> · <code>/stop 1</code> · <code>/book 1</code> · <code>/budget</code><br>'
        + '<b>Free:</b> Ignav ke 1,000 searches total (monthly nahi). Isi liye bot ka daily budget default <b>60</b> hai — har-minute check 60 searches/hour leta hai. <code>/urgent 1 60</code> sirf 1 ghante ke liye.</div>';
  html += '<button class="btn small primary" id="copyBotWorker" style="margin-top:8px;">Copy bot worker code</button>';
  html += '<div class="hint" style="margin-top:6px;">Yahi Worker app ka proxy bhi chala deta hai — upar wale proxy field mein wahi URL daal dein.</div>';
  html += '</div>';

  html += '<div class="set-group-title">Backups</div>';
  html += '<div class="card" data-collapse="set-backup" data-open="0"><h2>'+esc(T("backuph"))+'</h2>';
  html += '<button class="btn primary" id="exportData">'+esc(T("exbtn"))+'</button>';
  html += '<button class="btn" id="officeHistory">Automatic backup history</button>';
  html += '<label for="repMonth" style="margin-top:14px;">Report month</label>';
  html += '<select id="repMonth"><option value="all">All months (one file)</option>';
  reportMonthList().forEach(function(m){ html += '<option value="'+m+'">'+esc(monthLabel(m))+'</option>'; });
  html += '</select>';
  html += '<button class="btn small" id="repBtn" style="margin-top:8px">Download Excel report (selected month)</button>';
  html += '<button class="btn small" id="repAllBtn" style="margin-top:8px">Download each month separately (one file per month)</button>';
  html += '<div class="hint">Report ab organized ledger ki shakal mein hai: shuru mein Profit &amp; Loss summary, phir har mahine ke alag sections (Income, Expenses, Ticket/Umrah Sales, Withdrawals) sab totals ke saath — tax lawyer ko direct bhejne ke liye tayyar.</div>';
  html += '<label for="importData" style="margin-top:14px;">'+esc(T("imlbl"))+'</label><input type="file" id="importData" accept=".json">';
  html += '<div class="hint">Data is saved on this device, synced to GitHub, and snapshot backups are available. Take a backup every month.</div>';
  html += '</div>';

  html += '<div class="card" data-collapse="set-snapshots" data-open="0"><h2>GitHub backup — manual snapshots</h2>'
        + '<div class="hint" style="margin-top:0;">Same private repo stores separate timestamped backup snapshots in <code>backups/</code>. Live sync runs automatically into <code>HisabData.json</code>; these snapshots are for a known-good restore point.</div>'
        + '<div class="row" style="margin-top:8px; gap:8px;">'
        +   '<button class="btn small primary" id="ghBakNow" style="flex:1.15; margin-top:0;">Save backup on GitHub now</button>'
        +   '<button class="btn small" id="ghBakShow" style="flex:1; margin-top:0;">Show backups…</button>'
        + '</div>'
        + '<select id="ghBakList" aria-label="GitHub backup snapshots" style="margin-top:8px; width:100%; display:none;"></select>'
        + '<button class="btn small" id="ghBakRestore" style="margin-top:8px; display:none">↩ Restore selected backup</button>'
        + '<div class="hint" id="ghStatus" style="margin-top:6px; font-weight:600;"></div>'
        + '<div class="hint">Token kaise banayein: GitHub → Settings → Developer settings → <b>Personal access tokens</b>. <b>Fine-grained</b> PAT — repository <code>travel-office-hisab-backup</code>, permission <b>Contents → Read and write</b>. (Ya classic token with <b>repo</b> scope.) Token is device par hi stored hai — backup/sync/report files mein koi nahi jata.</div>'
        + '</div>';

  html += '<div class="set-group-title">Appearance &amp; invoice</div>';
  html += '<div class="card" data-collapse="set-ayat" data-open="0"><h2>Ayat of the day</h2>';
  var aCur = ayatPick();
  html += '<div class="ayat" style="border-radius:10px; margin-bottom:10px;">'
        + '<div class="ar" dir="rtl" lang="ar">'+esc(aCur.ar)+'</div>'
        + '<div class="tr">&ldquo;'+esc(aCur.tr)+'&rdquo; &mdash; '+esc(aCur.ref)+'</div>'
        + (aCur.ur ? '<div class="ur" dir="rtl" lang="ur">'+esc(aCur.ur)+'</div>' : '')
        + '</div>';
  html += '<div class="row" style="margin-top:8px;">'
        + '<button class="btn small primary" id="ayatNext" style="margin-top:0;">Next ayat</button>'
        + '<button class="btn small" id="ayatReset" style="margin-top:0;">Daily (auto)</button>'
        + '</div>';
  html += '<div class="hint">A new ayat appears at the top every day automatically. Press <b>Next ayat</b> to choose another one, or <b>Daily (auto)</b> to go back to the automatic daily ayat.</div>';
  html += '</div>';

  html += '<div class="card" data-collapse="set-appearance" data-open="1"><h2>Appearance</h2>';
  var mode = themeMode();
  html += '<div class="row" style="margin-top:8px;">'
        + '<button class="btn small'+(mode==="light"?' primary':'')+'" id="thLight" style="margin-top:0;">Light</button>'
        + '<button class="btn small'+(mode==="slate"?' primary':'')+'" id="thSlate" style="margin-top:0;">Slate</button>'
        + '<button class="btn small'+(mode==="dark"?' primary':'')+'" id="thDark" style="margin-top:0;">Dark</button>'
        + '<button class="btn small'+(mode==="oled"?' primary':'')+'" id="thOled" style="margin-top:0;">OLED</button>'
        + '</div>';
  html += '<div class="hint">Light = din ke liye. <b>Slate</b> = soft teal/slate light theme. Dark = aankhon ke liye asaan. <b>OLED</b> = pure black background (sirf black pixels jalte hain — OLED screen par battery bachti hai aur raat ko sab se araam deh). <b>Har device ka apna theme</b> — mobile par OLED aur PC par Light rakh sakte hain, ek badalne se doosra nahi badalta. Top bar ka button teeno modes ke darmiyan badalta hai.</div>';
  var isSleek = S.settings.btnStyle !== "classic";
  html += '<div class="row" style="margin-top:10px;">'
        + '<button class="btn small'+(isSleek?' primary':'')+'" id="btnStyleSleek" style="margin-top:0;">Sleek (compact)</button>'
        + '<button class="btn small'+(!isSleek?' primary':'')+'" id="btnStyleClassic" style="margin-top:0;">Classic (large)</button>'
        + '</div>';
  html += '<div class="hint">Button size across the whole app — Sleek is compact and modern, Classic is the old large style.</div>';
  html += '</div>';

  html += '<div class="card" data-collapse="set-privacy" data-open="0"><h2>Privacy — Show totals passcode</h2>';
  html += '<div class="hint" style="margin-top:0;">Profit / paise wale totals sab jagah chhupe rehte hain. <b>Show totals</b> dabane par passcode poocha jata hai.</div>';
  if(st.totalsPin){
    html += '<div class="hint" style="color:var(--green);">✓ Passcode set hai</div>'
          + '<div class="row" style="margin-top:8px;">'
          + '<button class="btn small" id="pinChange" style="margin-top:0;">Change passcode</button>'
          + '<button class="btn btn-del" id="pinRemove">Remove passcode</button>'
          + '</div>';
  } else {
    html += '<div class="hint">Abhi passcode set nahi hai — pehli baar “Show totals” dabane par set karne ko kaha jayega.</div>'
          + '<button class="btn small primary" id="pinSet" style="margin-top:8px;">Set passcode now</button>';
  }
  html += '</div>';

  html += '<div class="card" data-collapse="set-invoice" data-open="0"><h2>Invoice / Ticket settings</h2>';
  html += '<label for="setInvCompany">Company name (printed on the invoice)</label><input id="setInvCompany" maxlength="40" value="'+esc(st.invCompany||"AB Travels")+'">';
  html += '<div class="row" style="margin-top:8px;"><div><label for="setInvPhone1">Phone 1</label><input id="setInvPhone1" value="'+esc(st.invPhone1||"0310-3311199")+'" inputmode="tel"></div>'
        + '<div><label for="setInvPhone2">Phone 2</label><input id="setInvPhone2" value="'+esc(st.invPhone2||"0314-3178560")+'" inputmode="tel"></div></div>';
  html += '<label style="margin-top:8px; display:flex; gap:8px; align-items:center;"><input type="checkbox" id="setInvNR" style="width:auto"'+(st.invNR?' checked':'')+'> NON-REFUNDABLE stamp default on</label>';
  html += '<label style="margin-top:8px; display:flex; gap:8px; align-items:center;"><input type="checkbox" id="setInvBW" style="width:auto"'+(st.invBW?' checked':'')+'> Black &amp; White printer style (B&amp;W printer ke liye — sirf print par)</label>';
  html += '<button class="btn primary" id="saveInvSet">Save invoice settings</button>';
  html += '<div class="hint">Ye company ka naam aur numbers client wale invoice par chapte hain (Invoice tab). B&amp;W style on ho to print par safed background aur kale nishan bante hain - screen par invoice waise hi colorful dikhta hai.</div>';
  html += '</div>';

  html += '<div class="set-group-title">Danger zone</div>';
  html += '<div class="card" data-collapse="set-reset" data-open="0"><h2>'+esc(T("reseth"))+'</h2>';
  html += '<button class="btn btn-del" id="resetAll">'+esc(T("resetbtn"))+'</button>';
  html += undoBanner();
  html += '</div>';
  html += '<div class="hint">App version: '+esc(APP_VER)+'</div>';
  return html;
}
