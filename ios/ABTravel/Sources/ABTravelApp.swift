import SwiftUI
import UIKit
import WebKit

private let abTravelURL = URL(string: "https://abtravels.github.io/travel-office-hisab/blood/")!
private let abTravelHost = "abtravels.github.io"

// Injected into the live web app so the wrapper has a real native iOS shell:
// hide the web header + web bottom nav, and remove their spacing.
private let abNativeScript = """
(function(){
  try{
    if(!document.getElementById('ab-ios-native')){
      var st = document.createElement('style');
      st.id = 'ab-ios-native';
      st.textContent = "header{display:none!important;}#bottomNav{display:none!important;}html{--header-h:0px!important;}main,#app{padding-top:12px!important;padding-bottom:24px!important;}body{padding-bottom:0!important;}::-webkit-scrollbar{display:none!important;}";
      (document.head || document.documentElement).appendChild(st);
    }
  }catch(e){}
  if(window.__abIosHook) return;
  window.__abIosHook = true;
  try{
    var orig = window.showTab;
    if(typeof orig === 'function'){
      window.showTab = function(k){
        try{ window.webkit.messageHandlers.abnav.postMessage(String(k || '')); }catch(e){}
        return orig.apply(this, arguments);
      };
    }
  }catch(e){}
})();
"""

/// Native Swift wrapper around the live Travel Office Hisab web app.
final class ABWebModel: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate, WKScriptMessageHandler {

    @Published var isLoading = true
    @Published var loadError: String?
    @Published var currentTab = "tickets"
    @Published var showSyncHelp = false
    @Published var partnerA = "Partner 1"
    @Published var partnerB = "Partner 2"

    weak var webView: WKWebView?
    private var downloadDestinations: [WKDownload: URL] = [:]
    private var didLoadOnce = false

    func load() {
        loadError = nil
        isLoading = true
        guard let webView = webView else { return }
        webView.load(URLRequest(url: abTravelURL))
    }

    func reload() {
        if let wv = webView, wv.url != nil {
            loadError = nil
            isLoading = true
            wv.reload()
        } else {
            load()
        }
    }

    func openTab(_ id: String) {
        currentTab = id
        guard let webView = webView else { return }
        let safe = id.replacingOccurrences(of: "'", with: "")
        webView.evaluateJavaScript("if(typeof showTab==='function'){showTab('\(safe)');}") { _, _ in }
    }

    // MARK: - Script messages from the web page

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "abnav", let tab = message.body as? String else { return }
        let known = ["tickets", "exp", "invoice", "files", "clients", "bakaya", "lookup", "fares",
                     "tracker", "pdftoword", "month", "dash", "qarza", "abbu", "pA", "pB", "settings"]
        guard known.contains(tab) else { return }
        DispatchQueue.main.async { [weak self] in
            self?.currentTab = tab
        }
    }

    // MARK: - Navigation

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        isLoading = true
        loadError = nil
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        isLoading = false
        didLoadOnce = true
        webView.evaluateJavaScript("(typeof S!=='undefined' && S.settings && S.settings.githubPat) ? '1' : '0')") { [weak self] value, _ in
            DispatchQueue.main.async {
                self?.showSyncHelp = (value as? String) == "0"
            }
        }
        webView.evaluateJavaScript("(typeof S!=='undefined' && S.settings) ? JSON.stringify([S.settings.partnerA||'Partner 1', S.settings.partnerB||'Partner 2']) : ''") { [weak self] value, _ in
            guard let raw = value as? String, let data = raw.data(using: .utf8),
                  let arr = try? JSONSerialization.jsonObject(with: data) as? [String], arr.count >= 2 else { return }
            DispatchQueue.main.async {
                self?.partnerA = arr[0]
                self?.partnerB = arr[1]
            }
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        isLoading = false
        loadError = error.localizedDescription
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        isLoading = false
        loadError = error.localizedDescription
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 preferences: WKWebpagePreferences,
                 decisionHandler: @escaping (WKNavigationActionPolicy, WKWebpagePreferences) -> Void) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.allow, preferences); return
        }
        if navigationAction.shouldPerformDownload {
            decisionHandler(.download, preferences); return
        }
        let scheme = (url.scheme ?? "").lowercased()
        if scheme == "http" || scheme == "https" {
            if let host = url.host, host.lowercased() != abTravelHost,
               navigationAction.navigationType == .linkActivated {
                UIApplication.shared.open(url)
                decisionHandler(.cancel, preferences); return
            }
            decisionHandler(.allow, preferences); return
        }
        if !["about", "data", "blob", "javascript"].contains(scheme) {
            UIApplication.shared.open(url)
            decisionHandler(.cancel, preferences); return
        }
        decisionHandler(.allow, preferences)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(navigationResponse.canShowMIMEType ? .allow : .download)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url {
            if let host = url.host, host.lowercased() == abTravelHost {
                webView.load(navigationAction.request)
            } else {
                UIApplication.shared.open(url)
            }
        }
        return nil
    }

    // MARK: - JS dialogs (app uses alert / confirm / prompt)

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: "AB Travel", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(alert, fallback: completionHandler)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: "AB Travel", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(alert, fallback: { completionHandler(false) })
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String,
                 defaultText: String?, initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping (String?) -> Void) {
        let alert = UIAlertController(title: "AB Travel", message: prompt, preferredStyle: .alert)
        alert.addTextField { field in field.text = defaultText }
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(nil) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { [weak alert] _ in
            completionHandler(alert?.textFields?.first?.text)
        })
        present(alert, fallback: { completionHandler(nil) })
    }

    // MARK: - Downloads (invoice / ticket files -> native share sheet)

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        download.delegate = self
    }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let safeName = suggestedFilename.replacingOccurrences(of: "/", with: "-")
        let destination = FileManager.default.temporaryDirectory
            .appendingPathComponent("abtravel-\(UUID().uuidString)-\(safeName)")
        downloadDestinations[download] = destination
        completionHandler(destination)
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let url = downloadDestinations.removeValue(forKey: download) else { return }
        DispatchQueue.main.async { [weak self] in
            self?.presentShareSheet(for: url)
        }
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        downloadDestinations.removeValue(forKey: download)
        DispatchQueue.main.async { [weak self] in
            self?.loadError = error.localizedDescription
        }
    }

    // MARK: - Presentation helpers

    private func topViewController() -> UIViewController? {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        let window = scenes.flatMap { $0.windows }.first { $0.isKeyWindow } ?? scenes.flatMap { $0.windows }.first
        var top = window?.rootViewController
        while let presented = top?.presentedViewController { top = presented }
        if let nav = top as? UINavigationController { top = nav.visibleViewController ?? nav }
        if let tab = top as? UITabBarController { top = tab.selectedViewController ?? tab }
        return top
    }

    private func present(_ controller: UIViewController, fallback: @escaping () -> Void) {
        DispatchQueue.main.async { [weak self] in
            guard let top = self?.topViewController() else { fallback(); return }
            top.present(controller, animated: true)
        }
    }

    private func presentShareSheet(for url: URL) {
        guard let top = topViewController() else { return }
        let share = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        if let popover = share.popoverPresentationController {
            popover.sourceView = top.view
            popover.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.midY, width: 0, height: 0)
            popover.permittedArrowDirections = []
        }
        top.present(share, animated: true)
    }
}

struct ABWebView: UIViewRepresentable {
    @ObservedObject var model: ABWebModel

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.preferences.javaScriptCanOpenWindowsAutomatically = true
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        config.allowsInlineMediaPlayback = true
        config.userContentController.add(model, name: "abnav")
        config.userContentController.addUserScript(
            WKUserScript(source: abNativeScript, injectionTime: .atDocumentStart, forMainFrameOnly: false)
        )
        config.userContentController.addUserScript(
            WKUserScript(source: abNativeScript, injectionTime: .atDocumentEnd, forMainFrameOnly: true)
        )

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = model
        webView.uiDelegate = model
        webView.allowsBackForwardNavigationGestures = true
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.043, green: 0.071, blue: 0.125, alpha: 1)
        webView.scrollView.backgroundColor = webView.backgroundColor
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.keyboardDismissMode = .interactive
        webView.scrollView.showsVerticalScrollIndicator = false
        webView.scrollView.showsHorizontalScrollIndicator = false
        webView.scrollView.bounces = true
        webView.scrollView.alwaysBounceVertical = true
        model.webView = webView
        model.load()
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

// MARK: - Native iOS chrome
// Tuned for current Pro Max screens (points, portrait):
//   iPhone 15 Pro Max: 430 x 932 pt, 1290 x 2796 px, safe top 59 / bottom 34
//   iPhone 17 Pro Max: 440 x 956 pt, 1320 x 2868 px, safe top 62 / bottom 34
// Layout uses flexible widths + SwiftUI safe areas rather than fixed device sizes.

private let abBarTeal = Color(red: 0.059, green: 0.208, blue: 0.259)
private let abBarTealLight = Color(red: 0.11, green: 0.36, blue: 0.43)
private let abSky = Color(red: 0.49, green: 0.83, blue: 0.99)

struct ABMenuTab: Identifiable {
    let id: String
    let label: String
    let icon: String
}

struct ABTopBar: View {
    var partnerA: String
    var partnerB: String
    var onSelect: (String) -> Void
    var onRefresh: () -> Void

    private var menuTabs: [ABMenuTab] {
        [
            ABMenuTab(id: "tickets", label: "Sales", icon: "banknote.fill"),
            ABMenuTab(id: "exp", label: "Expenses", icon: "creditcard.fill"),
            ABMenuTab(id: "invoice", label: "Invoice", icon: "doc.text.fill"),
            ABMenuTab(id: "files", label: "Ticket Files", icon: "folder.fill"),
            ABMenuTab(id: "clients", label: "Clients", icon: "person.2.fill"),
            ABMenuTab(id: "bakaya", label: "Pending Payments", icon: "clock.arrow.circlepath"),
            ABMenuTab(id: "lookup", label: "PNR Lookup", icon: "magnifyingglass"),
            ABMenuTab(id: "fares", label: "Price Lookup", icon: "airplane"),
            ABMenuTab(id: "tracker", label: "Price Tracker", icon: "chart.line.uptrend.xyaxis"),
            ABMenuTab(id: "pdftoword", label: "PDF to Word", icon: "doc.richtext"),
            ABMenuTab(id: "month", label: "Monthly Accounts", icon: "calendar"),
            ABMenuTab(id: "dash", label: "Summary", icon: "chart.bar.fill"),
            ABMenuTab(id: "qarza", label: "Loan", icon: "building.columns.fill"),
            ABMenuTab(id: "abbu", label: "Father (Owner)", icon: "crown.fill"),
            ABMenuTab(id: "pA", label: partnerA, icon: "person.fill"),
            ABMenuTab(id: "pB", label: partnerB, icon: "person.fill"),
            ABMenuTab(id: "settings", label: "Settings", icon: "gearshape.fill")
        ]
    }

    var body: some View {
        HStack(spacing: 10) {
            Menu {
                ForEach(menuTabs) { tab in
                    Button {
                        onSelect(tab.id)
                    } label: {
                        Label(tab.label, systemImage: tab.icon)
                    }
                }
            } label: {
                Image(systemName: "airplane.circle.fill")
                    .font(.system(size: 28, weight: .semibold))
                    .foregroundStyle(.white)
                    .frame(width: 40, height: 40)
                    .contentShape(Rectangle())
            }
            .accessibilityLabel("All sections")
            Text("AB Travel")
                .font(.system(size: 19, weight: .bold))
                .foregroundStyle(.white)
            Spacer(minLength: 8)
            Button {
                onSelect("tickets")
            } label: {
                Image(systemName: "house.fill")
                    .font(.system(size: 16, weight: .semibold))
                    .frame(width: 38, height: 38)
            }
            .accessibilityLabel("Home")
            Button(action: onRefresh) {
                Image(systemName: "arrow.clockwise")
                    .font(.system(size: 16, weight: .semibold))
                    .frame(width: 38, height: 38)
            }
            .accessibilityLabel("Refresh")
        }
        .foregroundStyle(.white)
        .padding(.horizontal, 12)
        .frame(height: 50)
        .background(
            LinearGradient(colors: [abBarTeal, abBarTealLight], startPoint: .leading, endPoint: .trailing)
                .ignoresSafeArea(edges: .top)
        )
    }
}

private let abTabs: [(id: String, label: String, icon: String)] = [
    ("tickets", "Sales", "banknote.fill"),
    ("invoice", "Invoice", "doc.text.fill"),
    ("fares", "Flights", "airplane"),
    ("files", "Files", "folder.fill"),
    ("settings", "Settings", "gearshape.fill")
]

struct ABTabBar: View {
    var selected: String
    var onSelect: (String) -> Void

    var body: some View {
        HStack(spacing: 0) {
            ForEach(abTabs, id: \.id) { tab in
                Button {
                    onSelect(tab.id)
                } label: {
                    VStack(spacing: 2) {
                        Image(systemName: tab.icon)
                            .font(.system(size: 18, weight: .semibold))
                        Text(tab.label)
                            .font(.system(size: 10, weight: .semibold))
                    }
                    .frame(maxWidth: .infinity)
                    .frame(height: 48)
                    .foregroundStyle(selected == tab.id ? abSky : Color.white.opacity(0.62))
                }
                .buttonStyle(.plain)
                .accessibilityLabel(tab.label)
                .accessibilityValue(selected == tab.id ? "Selected" : "")
            }
        }
        .padding(.bottom, 16)
        .background(
            Color(red: 0.047, green: 0.176, blue: 0.22)
                .ignoresSafeArea(edges: .bottom)
        )
        .overlay(alignment: .top) {
            Rectangle()
                .fill(Color.white.opacity(0.12))
                .frame(height: 0.5)
        }
    }
}

struct ABTravelRootView: View {
    @StateObject private var model = ABWebModel()

    var body: some View {
        VStack(spacing: 0) {
            ABTopBar(
                partnerA: model.partnerA,
                partnerB: model.partnerB,
                onSelect: { id in model.openTab(id) },
                onRefresh: { model.reload() }
            )
            ZStack(alignment: .top) {
                ABWebView(model: model)
                    .ignoresSafeArea(.keyboard)
                if model.isLoading {
                    ProgressView()
                        .progressViewStyle(.circular)
                        .tint(.white)
                }
                if model.showSyncHelp && !model.isLoading {
                    HStack(spacing: 8) {
                        Image(systemName: "exclamationmark.triangle.fill")
                            .foregroundStyle(.orange)
                        Text("Sync data is empty. Settings → GitHub Sync mein token paste karke Save karein.")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(.white)
                            .fixedSize(horizontal: false, vertical: true)
                        Spacer(minLength: 4)
                        Button("Settings") {
                            model.openTab("settings")
                            model.showSyncHelp = false
                        }
                        .font(.system(size: 12, weight: .bold))
                        .foregroundStyle(abSky)
                        Button {
                            model.showSyncHelp = false
                        } label: {
                            Image(systemName: "xmark")
                                .font(.system(size: 11, weight: .bold))
                                .foregroundStyle(.white.opacity(0.8))
                                .frame(width: 28, height: 28)
                        }
                        .accessibilityLabel("Dismiss")
                    }
                    .padding(.horizontal, 12)
                    .padding(.vertical, 9)
                    .background(Color(red: 0.06, green: 0.16, blue: 0.2).opacity(0.97))
                    .overlay(alignment: .bottom) {
                        Rectangle().fill(Color.white.opacity(0.12)).frame(height: 0.5)
                    }
                }
                if let error = model.loadError {
                    VStack(spacing: 14) {
                        Image(systemName: "wifi.exclamationmark")
                            .font(.system(size: 40, weight: .semibold))
                        Text("AB Travel")
                            .font(.headline)
                        Text("Internet check karein aur dobara koshish karein.\n\(error)")
                            .font(.footnote)
                            .multilineTextAlignment(.center)
                            .foregroundStyle(.secondary)
                        Button("Try again") { model.reload() }
                            .buttonStyle(.borderedProminent)
                    }
                    .padding(24)
                    .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 18))
                    .padding(24)
                }
            }
            ABTabBar(selected: model.currentTab) { id in
                model.openTab(id)
            }
        }
        .ignoresSafeArea(.container, edges: .bottom)
        .background(Color(red: 0.043, green: 0.071, blue: 0.125).ignoresSafeArea())
        .preferredColorScheme(.dark)
    }
}

@main
struct ABTravelApp: App {
    var body: some Scene {
        WindowGroup {
            ABTravelRootView()
        }
    }
}
