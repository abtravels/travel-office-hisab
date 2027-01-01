/* ================= SETTINGS ================= */
function viewSettings(){
  var st = S.settings;
  var html = "";
  // Settings bahut lambi hai — search box se sirf matching cards dikhein
  html += '<div class="card" style="padding-bottom:10px;"><label for="setSearch">Search settings</label>';
  html += '<input type="search" id="setSearch" placeholder="Search settings" autocomplete="off">';
  html += '<div class="set-chips" id="setChips">'
        + [["telegram","Telegram"],["github","GitHub sync"],["backup","Backup"],["appearance","Theme"],
           ["invoice","Invoice"],["flight","Flight prices"],["passcode","Passcode"],["staff","Staff"],["update","Update"]]
            .map(function(c){ return '<button type="button" class="btn small" data-set-q="' + c[0] + '">' + c[1] + '</button>'; }).join("")
        + '<button type="button" class="btn small" data-set-q="">Show all</button>'
        + '</div>';
  html += '<div class="hint" id="setSearchHint"></div></div>';
  html += '<div class="set-group-title">App</div>';
  // Naya version — check for updates
  html += '<div class="card" data-collapse="set-version" data-open="0"><h2>App version (update)</h2>';
  html += '<div class="hint" style="margin-top:0;">Version: <b>v'+esc(APP_VER)+'</b>. Updates are checked automatically when the app opens and every 15 minutes.</div>';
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
  html += '<div class="hint">Defaults: charity 2%, loan 40%.</div>';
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
  html += '<div class="hint" id="fixStatus">Changes save automatically.</div>';
  html += '</div>';

  html += '<div class="set-group-title">Team</div>';
  html += '<div class="card" data-collapse="set-staff" data-open="0"><h2>Staff portal link</h2>'
        + '<label for="setStaffUrl">Staff portal URL</label>'
        + '<input id="setStaffUrl" value="'+esc(st.staffPortalUrl||"")+'" autocomplete="off" style="font-family:monospace;">'
        + '<div class="row" style="margin-top:8px; align-items:center;">'
        +   '<button class="btn small primary" id="saveStaffUrl" style="flex:1.2; margin-top:0;">Save link</button>'
        +   '<button class="btn small" id="openStaffPortal" style="flex:1; margin-top:0;">Open portal</button>'
        +   '<button class="btn small" id="copyStaffUrl" style="flex:1; margin-top:0;">Copy link</button>'
        + '</div>'
        + '<div class="hint" id="staffUrlStatus" style="margin-top:8px; font-weight:600;"></div>'
        + '</div>';

  html += '<div class="card" data-collapse="set-telegram" data-open="0"><h2>Team notifications (Telegram)</h2>'
        + '<label for="setTgRelay">Notification relay (Worker URL)</label>'
        + '<input id="setTgRelay" value="'+esc(st.tgRelay||"")+'" autocomplete="off" style="font-family:monospace;">'
        + '<label style="display:flex; gap:8px; align-items:center; margin-top:8px;"><input type="checkbox" id="setTgLocal" style="width:auto"' + ((function(){ try{ return localStorage.getItem("ab_local_worker") === "1"; }catch(e){ return false; } })() ? ' checked' : '') + '> Use local Worker on this PC (http://127.0.0.1:8787 — no Cloudflare)</label>'
        + '<label for="setTgChats" style="margin-top:8px;">Chat IDs (comma-separated)</label>'
        + '<input id="setTgChats" value="'+esc(st.tgChatIds||"")+'" autocomplete="off" style="font-family:monospace;">'
        + '<label for="setTgDiscord" style="margin-top:8px;">Discord webhook URL (optional)</label>'
        + '<input type="password" id="setTgDiscord" value="'+esc(st.tgDiscord||"")+'" placeholder="https://discord.com/api/webhooks/…" autocomplete="off" style="font-family:monospace;">'
        + (st.tgNotifyOn === false
            ? '<div class="hint" style="color:var(--red); font-weight:600; margin-top:8px;">Notifications are OFF — no alerts will be sent. Tick the box below and press “Save &amp; send test”.</div>'
            : '')
        + '<label for="setTgToken" style="margin-top:8px;">Bot token (optional)</label>'
        + '<input type="password" id="setTgToken" value="'+esc(st.tgBotToken||"")+'" autocomplete="off" style="font-family:monospace;">'
        + '<div class="row" style="margin-top:8px; align-items:center;">'
        +   '<button class="btn small primary" id="tgSave" style="flex:1.2; margin-top:0;">Save &amp; send test</button>'
        +   '<button class="btn small btn-del" id="tgRemove" style="flex:1; margin-top:0;">Remove</button>'
        + '</div>'
        + '<label style="display:flex; gap:8px; align-items:center; margin-top:10px;"><input type="checkbox" id="setTgOn" style="width:auto"'+(st.tgNotifyOn!==false?' checked':'')+'> Notify on new sales, manual expenses and partner withdrawals</label>'
        + '<div class="hint" id="tgStatus" style="margin-top:8px; font-weight:600;">'+tgLastHTML()+'</div>'
        + '<div class="hint">Token, chat IDs and relay URL sync with private GitHub data — visible only to trusted devices with repo access.</div>'
        + '</div>';

  html += '<div class="set-group-title">Sync &amp; backup</div>';
  html += '<div class="card" data-collapse="set-github" data-open="1"><h2>GitHub Sync</h2>'
        + '<label for="setGhPat">GitHub Token (PAT)</label>'
        + '<input type="password" id="setGhPat" value="'+esc(st.githubPat||"")+'" autocomplete="off" style="font-family:monospace;">'
        + ghConnBadgeHTML(st)
        + '<div class="row" style="margin-top:8px;"><div><label for="setGhRepo">Repo</label><input id="setGhRepo" value="'+esc(st.githubRepo||"travel-office-hisab-backup")+'" placeholder="travel-office-hisab-backup"></div></div>'
        + '<div class="row" style="margin-top:8px; align-items:center; gap:8px;">'
        +   '<button class="btn small primary" id="ghSave" style="flex:1.35; margin-top:0;">Save token &amp; sync</button>'
        +   '<button class="btn small" id="ghSyncNow" style="flex:1; margin-top:0;">Push now</button>'
        +   '<button class="btn small" id="ghSyncPull" style="flex:1; margin-top:0;">Pull now</button>'
        + '</div>'
        + '<div class="hint" id="syncStatus" style="margin-top:8px; font-weight:600;"></div>'
        + '<div class="hint">Never share your token; it is never included in backup files.</div>'
        + '<button class="btn small" id="ghSetupLink" style="margin-top:6px">Create password-protected token setup link</button>'
        + '<div id="ghSetupOut" style="display:none; margin-top:8px;">'
        +   '<label for="ghSetupUrl">Setup link — send via WhatsApp / SMS</label>'
        +   '<textarea id="ghSetupUrl" readonly rows="3"></textarea>'
        +   '<button class="btn small primary" id="ghSetupCopy" style="margin-top:6px">Copy setup link</button>'
        +   '<div class="hint">Send the password separately (call/SMS), never with the link. Anyone with both can use the token.</div>'
        + '</div>'
        + '</div>';

  html += '<div class="card" data-collapse="set-sheets" data-open="0"><h2>Google Sheets — monthly imports</h2>';
  html += '<label for="setSyncUrl">Google link (import + auto GitHub setup — trusted people only)</label><input id="setSyncUrl" value="'+esc(st.syncUrl||"")+'" placeholder="https://script.google.com/.../exec">';
  html += '<label for="setOcrKey" style="margin-top:8px;">AI OCR key — OCR.space (optional, better scanned reading)</label><input id="setOcrKey" value="'+esc(st.ocrApiKey||"")+'" autocomplete="off">';
  html += '<div class="row" style="margin-top:6px; align-items:center;"><button class="btn small" id="saveOcrKey" style="flex:0 0 auto; margin-top:0;">Save key</button><span class="hint" id="ocrKeyStatus" style="flex:2; margin-top:0;"></span></div>';
  html += '<div class="hint">Free key from <b>ocr.space/ocrapi</b>. Leave empty to use offline OCR.</div>';
  html += '<label for="setImportId" style="margin-top:8px;">Sheet File ID</label><input id="setImportId" value="'+esc(st.importId||"")+'" placeholder="File ID">';
  html += '<div class="row" style="margin-top:8px; align-items:center;">'
        + '<button class="btn small" id="testSync" style="flex:0 0 auto; margin-top:0;">Test import</button>'
        + '<span class="hint hint-status" id="importStatus" style="flex:2; margin-top:0;"></span>'
        + '</div>';
  html += '<button class="btn small primary" id="importSheet" style="margin-top:10px">Import old Google Sheet data (tickets + expenses + loan)</button>';
  html += '<textarea id="batchIds" rows="3" aria-label="Sheet File IDs, one per line" placeholder="Optional: paste File IDs, one per line" style="margin-top:8px; width:100%; font-size:11px; font-family:monospace; border:1px solid var(--line); border-radius:10px; padding:8px;"></textarea>';
  html += '<button class="btn small" id="importAll" style="margin-top:8px">Re-import all files</button>';
  html += '<button class="btn small" id="copyShare" style="margin-top:8px">Copy sync link (trusted people only)</button>';
  html += '<div class="hint" style="font-weight:600;">Warning: this link grants automatic import + GitHub setup on the device that opens it. Share ONLY with people you fully trust — anyone with the link and your Apps Script URL can get the GitHub token and all app data.</div>';
  html += '<div id="syncReport" class="hint" style="margin-top:10px; line-height:1.7; word-break:break-word; background:var(--field); border:1px solid var(--line); border-radius:10px; padding:10px;"></div>';
  html += '</div>';

  html += '<div class="card" data-collapse="set-gas" data-open="0"><h2>'+esc(T("gascard"))+'</h2>';
  html += '<div class="hint"><b>WARNING:</b> Anyone who has this URL can call the script and receive the GitHub token. Share the link ONLY with people you fully trust.</div>';
  html += '<textarea id="gasCode" readonly aria-label="Google Apps Script code" style="width:100%; height:150px; font-size:11px; font-family:monospace; border:1px solid var(--line); border-radius:10px; padding:8px; margin-top:8px;">'+esc(GAS_CODE)+'</textarea>';
  html += '<button class="btn small primary" id="copyGas" style="margin-top:8px;">Copy code</button>';
  html += '</div>';

  // ===== Ignav — live flight prices (sasta ticket jaisa) =====
  html += '<div class="set-group-title">Flight prices &amp; bots</div>';
  html += '<div class="card" data-collapse="set-ignav" data-open="0"><h2>Flight prices — Ignav API</h2>';
  html += '<textarea id="ignavWorkerCode" readonly aria-label="Cloudflare Worker code" style="width:100%; height:150px; font-size:11px; font-family:monospace; border:1px solid var(--line); border-radius:10px; padding:8px; margin-top:8px;">'+esc(IGNAV_WORKER_CODE)+'</textarea>';
  html += '<button class="btn small" id="copyIgnavCode" style="margin-top:8px;">Copy worker code</button>';
  html += '<label for="setIgnavProxy" style="margin-top:12px;">Worker URL (proxy)</label>';
  html += '<input id="setIgnavProxy" value="'+esc(st.ignavProxy||"")+'" placeholder="https://xxx.workers.dev" autocomplete="off" style="font-family:monospace;">';
  html += '<label for="setIgnavKey" style="margin-top:8px;">Ignav API key (optional — only if not using a proxy)</label>';
  html += '<input type="password" id="setIgnavKey" value="'+esc(st.ignavKey||"")+'" autocomplete="off" style="font-family:monospace;">';
  html += ignavBadgeHTML(st);
  html += '<div class="row" style="margin-top:8px;"><div><label for="setIgnavMarket">Pricing market (currency)</label><select id="setIgnavMarket">'
        + ['PK|Pakistan (PKR)','AE|UAE (AED)','SA|Saudi (SAR)','GB|UK (GBP)','US|USA (USD)','IN|India (INR)','QA|Qatar (QAR)'].map(function(o){
            var p = o.split("|");
            return '<option value="'+p[0]+'"'+((st.ignavMarket||"PK")===p[0]?" selected":"")+'>'+esc(p[1])+'</option>';
          }).join("")
        + '</select></div></div>';
  html += '<button class="btn small primary" id="saveIgnav" style="margin-top:8px">Save &amp; test connection</button>';
  html += '<div class="hint" id="ignavStatus" style="margin-top:6px; font-weight:600;"></div>';
  html += '<div class="hint">Prices are indicative. Each search uses one credit.</div>';
  html += '</div>';

  // ===== Telegram price bot =====
  html += '<div class="card" data-collapse="set-bot" data-open="0"><h2>Telegram price bot</h2>';
  html += '<div class="hint">Use <code>wrangler.pricebot.toml</code> to deploy the worker code.</div>';
  html += '<button class="btn small primary" id="copyBotWorker" style="margin-top:8px;">Copy bot worker code</button>';
  html += '<div class="hint" style="margin-top:6px;">The same Worker also serves as the app proxy — use its URL in the proxy field above.</div>';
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
  html += '<label for="importData" style="margin-top:14px;">'+esc(T("imlbl"))+'</label><input type="file" id="importData" accept=".json">';
  html += '<div class="hint">Data is saved on this device and synced to GitHub. Take a backup every month.</div>';
  html += '</div>';

  html += '<div class="card" data-collapse="set-snapshots" data-open="0"><h2>GitHub backup — manual snapshots</h2>'
        + '<div class="row" style="margin-top:8px; gap:8px;">'
        +   '<button class="btn small primary" id="ghBakNow" style="flex:1.15; margin-top:0;">Save backup on GitHub now</button>'
        +   '<button class="btn small" id="ghBakShow" style="flex:1; margin-top:0;">Show backups…</button>'
        + '</div>'
        + '<select id="ghBakList" aria-label="GitHub backup snapshots" style="margin-top:8px; width:100%; display:none;"></select>'
        + '<button class="btn small" id="ghBakRestore" style="margin-top:8px; display:none">↩ Restore selected backup</button>'
        + '<div class="hint" id="ghStatus" style="margin-top:6px; font-weight:600;"></div>'
        + '<div class="hint">Use a fine-grained PAT with <b>Contents → Read and write</b> permission for repo <code>travel-office-hisab-backup</code>. The token stays on this device and is never included in backup, sync or report files.</div>'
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
  html += '</div>';

  html += '<div class="card" data-collapse="set-appearance" data-open="1"><h2>Appearance</h2>';
  var mode = themeMode();
  html += '<div class="row" style="margin-top:8px;">'
        + '<button class="btn small'+(mode==="light"?' primary':'')+'" id="thLight" style="margin-top:0;">Light</button>'
        + '<button class="btn small'+(mode==="slate"?' primary':'')+'" id="thSlate" style="margin-top:0;">Slate</button>'
        + '<button class="btn small'+(mode==="dark"?' primary':'')+'" id="thDark" style="margin-top:0;">Dark</button>'
        + '<button class="btn small'+(mode==="oled"?' primary':'')+'" id="thOled" style="margin-top:0;">OLED</button>'
        + '</div>';
  html += '<div class="hint">Theme is saved per device.</div>';
  var isSleek = S.settings.btnStyle !== "classic";
  html += '<div class="row" style="margin-top:10px;">'
        + '<button class="btn small'+(isSleek?' primary':'')+'" id="btnStyleSleek" style="margin-top:0;">Sleek (compact)</button>'
        + '<button class="btn small'+(!isSleek?' primary':'')+'" id="btnStyleClassic" style="margin-top:0;">Classic (large)</button>'
        + '</div>';

  html += '</div>';

  html += '<div class="card" data-collapse="set-privacy" data-open="0"><h2>Privacy — Show totals passcode</h2>';
  if(st.totalsPin){
    html += '<div class="hint" style="color:var(--green);">✓ Passcode is set</div>'
          + '<div class="row" style="margin-top:8px;">'
          + '<button class="btn small" id="pinChange" style="margin-top:0;">Change passcode</button>'
          + '<button class="btn btn-del" id="pinRemove">Remove passcode</button>'
          + '</div>';
  } else {
    html += '<div class="hint">No passcode set. You will be asked to set one the first time you press “Show totals”.</div>'
          + '<button class="btn small primary" id="pinSet" style="margin-top:8px;">Set passcode now</button>';
  }
  html += '</div>';

  html += '<div class="card" data-collapse="set-invoice" data-open="0"><h2>Invoice / Ticket settings</h2>';
  html += '<label for="setInvCompany">Company name (printed on the invoice)</label><input id="setInvCompany" maxlength="40" value="'+esc(st.invCompany||"AB Travels")+'">';
  html += '<div class="row" style="margin-top:8px;"><div><label for="setInvPhone1">Phone 1</label><input id="setInvPhone1" value="'+esc(st.invPhone1||"0310-3311199")+'" inputmode="tel"></div>'
        + '<div><label for="setInvPhone2">Phone 2</label><input id="setInvPhone2" value="'+esc(st.invPhone2||"0314-3178560")+'" inputmode="tel"></div></div>';
  html += '<label style="margin-top:8px; display:flex; gap:8px; align-items:center;"><input type="checkbox" id="setInvNR" style="width:auto"'+(st.invNR?' checked':'')+'> NON-REFUNDABLE stamp default on</label>';
  html += '<label style="margin-top:8px; display:flex; gap:8px; align-items:center;"><input type="checkbox" id="setInvBW" style="width:auto"'+(st.invBW?' checked':'')+'> Black &amp; White printer style (print only)</label>';
  html += '<button class="btn primary" id="saveInvSet">Save invoice settings</button>';
  html += '<div class="hint">Company name and numbers are printed on customer invoices.</div>';
  html += '</div>';

  html += '<div class="set-group-title">Danger zone</div>';
  html += '<div class="card" data-collapse="set-reset" data-open="0"><h2>'+esc(T("reseth"))+'</h2>';
  html += '<button class="btn btn-del" id="resetAll">'+esc(T("resetbtn"))+'</button>';
  html += undoBanner();
  html += '</div>';
  html += '<div class="hint">App version: '+esc(APP_VER)+'</div>';
  return html;
}
