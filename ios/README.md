# AB Travel — iPhone app (Swift wrapper)

Native **SwiftUI + WKWebView** wrapper for Travel Office Hisab. App name: **AB Travel**.

- Loads the live Blood app (Classic app copy): `https://abtravels.github.io/travel-office-hisab/blood/`
  (updates to the web app go live immediately; the origin stays `https://abtravels.github.io`, so Worker notifications and GitHub sync work normally).
- Opens external links (WhatsApp, airline sites, etc.) in Safari.
- Handles JavaScript alert / confirm / prompt dialogs.
- Handles file downloads (invoice/ticket PDFs) with the iOS share sheet.
- Supports ticket/invoice photo & file picker; shows an offline error screen with retry.

## Build on Windows/GitHub (no Mac needed)

1. Push this repo to GitHub.
2. GitHub → **Actions** → **Build iOS IPA (AB Travel)** → **Run workflow**.
3. The workflow uses [`ShintoKosei/apple-cross-action`](https://github.com/ShintoKosei/apple-cross-action) (`setup@v2` + `build-xcodeproj@v2`) on `ubuntu-24.04` to compile Swift and package an **unsigned `.ipa`**.
4. Download artifact **`AB-Travel-unsigned-ipa`** (`AB-Travel-unsigned.ipa`).

Tags `ios-v*` also trigger the build. `ios/**` ya workflow file ki push par bhi build khud chalta he, aur tayyar IPA release `ios-ipa-latest` se bhi download hoti he:
`https://github.com/abtravels/travel-office-hisab/releases/download/ios-ipa-latest/AB-Travel-unsigned.ipa`

## Sideload with your Apple ID (Windows)

1. Install **Sideloadly** (or AltStore/SideStore) on Windows and connect your iPhone.
2. Drag `AB-Travel-unsigned.ipa` into Sideloadly.
3. Enter your own Apple ID (password/2FA stays with Sideloadly; never share it in chat or repo).
4. Install, then on iPhone enable **Settings → Privacy & Security → Developer Mode** if prompted and trust the developer profile.
5. Free Apple ID: app expires after **7 days** — re-sideload to renew. Paid Apple Developer account: lasts up to a year.

## Local build on Windows (optional)

The same `apple-cross-action` CLI supports Windows native PowerShell / WSL2:

```powershell
# From an apple-cross-action checkout (bin folder)
.\bin\apple-cross.ps1 --native setup --accept-apple-sdk-license --enable-ios --install-swift
.\bin\apple-cross.ps1 --native xcodebuild `
  --project-path "ios\ABTravel.xcodeproj" `
  --scheme ABTravel `
  --platform ios `
  --configuration Release `
  --bundle-id com.abtravels.abtravel `
  --codesign-identity adhoc `
  --ipa-out dist-ios\AB-Travel-unsigned.ipa
```

## Files

- `ABTravel.xcodeproj/project.pbxproj` — minimal Xcode project (one Swift source target).
- `ABTravel/Sources/ABTravelApp.swift` — SwiftUI + WKWebView host.
- `ABTravel/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png` — app icon.
