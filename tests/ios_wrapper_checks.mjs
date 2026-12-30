/* v4.29: AB Travel Swift iOS wrapper (SwiftUI + WKWebView) + zero-Mac IPA workflow.
   Run: node tests/ios_wrapper_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const root = new URL("../", import.meta.url);
const swift = fs.readFileSync(new URL("ios/ABTravel/Sources/ABTravelApp.swift", root), "utf8");
const pbx = fs.readFileSync(new URL("ios/ABTravel.xcodeproj/project.pbxproj", root), "utf8");
const wf = fs.readFileSync(new URL(".github/workflows/ios-build.yml", root), "utf8");
const icon = fs.statSync(new URL("ios/ABTravel/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png", root));

/* Swift app */
assert.ok(swift.includes("import SwiftUI") && swift.includes("import WebKit"), "SwiftUI + WebKit imports missing");
assert.ok(swift.includes("@main") && swift.includes("struct ABTravelApp: App"), "SwiftUI app entry missing");
assert.ok(swift.includes("WKWebView") && swift.includes("WKNavigationDelegate") && swift.includes("WKUIDelegate"), "WKWebView host missing");
assert.ok(swift.includes("https://abtravels.github.io/travel-office-hisab/"), "live app URL missing");
assert.ok(swift.includes("runJavaScriptAlertPanelWithMessage") && swift.includes("runJavaScriptConfirmPanelWithMessage"), "JS dialogs not handled");
assert.ok(swift.includes("WKDownloadDelegate") && swift.includes("UIActivityViewController"), "download/share sheet not handled");
assert.ok(swift.includes("AB Travel"), "app name AB Travel missing in UI");
assert.ok(!/ghp_[A-Za-z0-9]{10,}|github_pat_[A-Za-z0-9_]+/.test(swift), "no hardcoded GitHub tokens should be embedded in the app");
assert.ok(swift.includes("ABTopBar") && swift.includes("ABTabBar"), "native iOS top bar / tab bar missing");
assert.ok(!swift.includes('Text("Travel Office Hisab")'), "subtitle under AB Travel must be removed");
assert.ok(swift.includes('Text("AB Travel")'), "AB Travel title missing");
assert.ok(swift.includes("Menu {") && swift.includes("ABMenuTab") && swift.includes('label: "All sections"') === false, "airplane menu for all sections missing");
assert.ok(swift.includes('menuTabs') && swift.includes('id: "pdftoword"') && swift.includes('id: "tracker"'), "all web sections missing from airplane menu");
assert.ok(/abTabs[\s\S]*?\(\"invoice\"[\s\S]*?\(\"fares\"[\s\S]*?\(\"files\"/.test(swift), "Flights must be the middle bottom tab");
assert.ok(swift.includes("#bottomNav{display:none!important;}") && swift.includes("header{display:none!important;}"), "native shell must hide web header/bottom nav");
assert.ok(swift.includes("showSyncHelp") && swift.includes("Settings → GitHub Sync"), "first-run sync help banner missing");
assert.ok(swift.includes("messageHandlers.abnav"), "web->native tab bridge missing");
assert.ok(swift.includes("ignoresSafeArea(edges: .top)") && swift.includes("ignoresSafeArea(edges: .bottom)"), "safe-area handling for notch/home indicator missing");
assert.ok(swift.includes("iPhone 15 Pro Max") && swift.includes("iPhone 17 Pro Max"), "device size notes missing");
assert.ok(swift.includes("padding(.bottom, 16)") && swift.includes("ignoresSafeArea(.container, edges: .bottom)"), "bottom bar not lowered into safe area");

/* Xcode project */
assert.ok(pbx.includes("ABTravel.xcodeproj") === false, "pbxproj should not self-reference");
assert.ok(pbx.includes("ABTravelApp.swift in Sources"), "Swift source not in Sources phase");
assert.ok(pbx.includes("WebKit.framework") && pbx.includes("SwiftUI.framework"), "frameworks missing");
assert.ok(pbx.includes('INFOPLIST_KEY_CFBundleDisplayName = "AB Travel";'), "display name not AB Travel");
assert.ok(pbx.includes("PRODUCT_BUNDLE_IDENTIFIER = com.abtravels.abtravel;"), "bundle id missing");
assert.ok(pbx.includes('PRODUCT_NAME = "$(TARGET_NAME)";'), "product name missing");
assert.ok(pbx.includes("ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;"), "app icon setting missing");
assert.ok(icon.size > 10000, "app icon PNG missing/empty");

/* Zero-Mac workflow */
assert.ok(wf.includes("workflow_dispatch:"), "workflow not manually dispatchable");
assert.ok(wf.includes("runs-on: ubuntu-24.04"), "workflow runner must be ubuntu (zero Mac)");
assert.ok(wf.includes("ShintoKosei/apple-cross-action/actions/setup@v2"), "apple-cross-action setup missing");
assert.ok(wf.includes("ShintoKosei/apple-cross-action/actions/build-xcodeproj@v2"), "apple-cross-action build missing");
assert.ok(wf.includes('accept-apple-sdk-license: "true"') && wf.includes("enable-ios: \"true\"") && wf.includes("install-swift: \"true\""), "setup inputs missing");
assert.ok(wf.includes("project-path: ios/ABTravel.xcodeproj") && wf.includes("bundle-id: com.abtravels.abtravel"), "workflow project/bundle mismatch");
assert.ok(wf.includes("AB-Travel-unsigned.ipa") && wf.includes("actions/upload-artifact@v4"), "IPA artifact upload missing");
assert.ok(!/PASSWORD|P12|PRIVATE_KEY|SECRET/.test(wf), "workflow must not require secrets for unsigned sideload IPA");

console.log("AB Travel iOS wrapper checks passed (SwiftUI+WKWebView app, AB Travel name, Xcode project, zero-Mac IPA workflow)");
