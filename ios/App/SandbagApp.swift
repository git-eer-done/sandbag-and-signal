// A thin app around the web game. It adds what a web page is not told or not allowed: real heat, battery and Low Power Mode,
// speech saved as a file, translation on the device, and haptics. The game itself is the same one that is online.
import SwiftUI
import WebKit
import AVFoundation
import Translation

@main struct SandbagApp: App {
    var body: some Scene { WindowGroup { GameView().ignoresSafeArea().background(Color(red: 0.14, green: 0.145, blue: 0.11)).statusBarHidden().persistentSystemOverlays(.hidden).defersSystemGestures(on: .all) } }
}

struct GameView: UIViewRepresentable {
    static let home = URL(string: "https://git-eer-done.github.io/sandbag-and-signal/")!
    // For development only: start the app with the argument -url http://localhost:8734/
    static var start: URL {
        #if DEBUG
        if let s = UserDefaults.standard.string(forKey: "url"), let u = URL(string: s), u.host == "localhost" { return u }
        #endif
        return home
    }
    func makeCoordinator() -> Bridge { Bridge() }
    func makeUIView(context: Context) -> WKWebView {
        let c = WKWebViewConfiguration()
        c.limitsNavigationsToAppBoundDomains = true   // lets the game keep its offline copy
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "native")
        let v = WKWebView(frame: .zero, configuration: c)
        v.scrollView.contentInsetAdjustmentBehavior = .never
        v.scrollView.isScrollEnabled = false
        v.isOpaque = false; v.backgroundColor = .black
        v.navigationDelegate = context.coordinator; v.uiDelegate = context.coordinator
        #if DEBUG
        v.isInspectable = true
        #endif
        context.coordinator.watch(v)
        v.load(URLRequest(url: Self.start))
        return v
    }
    func updateUIView(_ v: WKWebView, context: Context) {}
}

@MainActor final class Bridge: NSObject, WKScriptMessageHandlerWithReply, WKNavigationDelegate, WKUIDelegate {
    private weak var view: WKWebView?
    private let voice = AVSpeechSynthesizer()
    private let soft = UIImpactFeedbackGenerator(style: .light), hard = UIImpactFeedbackGenerator(style: .heavy), note = UINotificationFeedbackGenerator()

    // MARK: heat and power
    func watch(_ v: WKWebView) {
        view = v
        UIDevice.current.isBatteryMonitoringEnabled = true
        for n in [ProcessInfo.thermalStateDidChangeNotification, .NSProcessInfoPowerStateDidChange, UIDevice.batteryStateDidChangeNotification, UIDevice.batteryLevelDidChangeNotification] {
            NotificationCenter.default.addObserver(forName: n, object: nil, queue: .main) { [weak self] _ in MainActor.assumeIsolated { self?.tell() } }
        }
    }
    private var state: [String: Any] {
        let d = UIDevice.current, p = ProcessInfo.processInfo
        return ["heat": p.thermalState.rawValue, "low": p.isLowPowerModeEnabled, "plug": d.batteryState == .charging || d.batteryState == .full, "known": d.batteryState != .unknown, "level": Double(d.batteryLevel), "hz": view?.window?.screen.maximumFramesPerSecond ?? 60]
    }
    private func tell() {
        guard let j = try? JSONSerialization.data(withJSONObject: state), let s = String(data: j, encoding: .utf8) else { return }
        view?.evaluateJavaScript("window.ssNative && ssNative(\(s))")
    }

    // MARK: requests from the game
    private func ours(_ host: String) -> Bool { host == GameView.home.host || host == GameView.start.host }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
        guard m.frameInfo.isMainFrame, ours(m.frameInfo.securityOrigin.host), let b = m.body as? [String: Any], let k = b["k"] as? String else { return (nil, "refused") }
        switch k {
        case "state": return (state, nil)
        case "tap":
            switch b["kind"] as? String { case "hit": hard.impactOccurred(); case "no": note.notificationOccurred(.warning); default: soft.impactOccurred() }
            return (true, nil)
        case "speak":
            guard let t = b["text"] as? String, t.count < 6000 else { return (nil, "too long") }
            do { return (try await record(t).base64EncodedString(), nil) } catch { return (nil, error.localizedDescription) }
        case "translate":
            guard let t = b["text"] as? String, t.count < 2000, let to = b["to"] as? String, ["es", "fr", "de"].contains(to) else { return (nil, "refused") }
            do { return (try await translate(t, to), nil) } catch { return (nil, error.localizedDescription) }
        default: return (nil, "unknown")
        }
    }
    private func record(_ text: String) async throws -> Data {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("briefing.wav"); try? FileManager.default.removeItem(at: url)
        let u = AVSpeechUtterance(string: text); u.voice = AVSpeechSynthesisVoice(language: "en-US"); u.rate = 0.48
        var file: AVAudioFile?; var done = false
        try await withCheckedThrowingContinuation { (go: CheckedContinuation<Void, Error>) in
            voice.write(u) { b in
                guard !done, let p = b as? AVAudioPCMBuffer else { return }
                if p.frameLength == 0 { done = true; go.resume(); return }
                do { if file == nil { file = try AVAudioFile(forWriting: url, settings: p.format.settings.merging([AVFormatIDKey: kAudioFormatLinearPCM]) { $1 }, commonFormat: p.format.commonFormat, interleaved: p.format.isInterleaved) }; try file?.write(from: p) } catch { done = true; go.resume(throwing: error) }
            }
        }
        file = nil
        return try Data(contentsOf: url)
    }
    private var sessions: [String: TranslationSession] = [:]
    private func translate(_ t: String, _ to: String) async throws -> String {
        guard #available(iOS 26.0, *) else { throw CocoaError(.featureUnsupported) }
        let s = sessions[to] ?? TranslationSession(installedSource: Locale.Language(identifier: "en"), target: Locale.Language(identifier: to)); sessions[to] = s
        return try await s.translate(t).targetText
    }

    // MARK: links
    // Links that leave the game open in Safari.
    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let u = a.request.url else { return .cancel }
        if u.scheme == "blob" || u.scheme == "about" || u.scheme == "data" { return .allow }
        if let h = u.host, ours(h) { return .allow }
        if a.targetFrame?.isMainFrame != false, ["https", "http"].contains(u.scheme) { await UIApplication.shared.open(u) }
        return .cancel
    }
    func webView(_ v: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url, ["https", "http"].contains(u.scheme) { UIApplication.shared.open(u) }; return nil
    }
    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { v.reload() }   // the game offers its recovery point when it is back
    func webView(_ v: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
        v.loadHTMLString("<meta name=viewport content='width=device-width'><body style='background:#23251c;color:#f3ecd8;font:600 19px system-ui;display:grid;place-items:center;height:100vh;margin:0;text-align:center'><p>The first start needs a connection.<br>After that the game also plays offline.<br><br><a style='color:#ff6a3d' href='\(GameView.home.absoluteString)'>Try again</a>", baseURL: nil)
    }
}
