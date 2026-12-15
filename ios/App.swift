import UIKit
import WebKit

final class Game: UIViewController, WKNavigationDelegate, WKUIDelegate {
    override var prefersStatusBarHidden: Bool { true }
    override func loadView() {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        let browser = WKWebView(frame: .zero, configuration: config)
        browser.navigationDelegate = self
        browser.uiDelegate = self
        browser.scrollView.bounces = false
        view = browser
        let folder = Bundle.main.bundleURL.appendingPathComponent("Game")
        browser.loadFileURL(folder.appendingPathComponent("index.html"), allowingReadAccessTo: folder)
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let box = UIAlertController(title: "Mochi Escape", message: message, preferredStyle: .alert)
        box.addAction(UIAlertAction(title: "Annulla", style: .cancel) { _ in completionHandler(false) })
        box.addAction(UIAlertAction(title: "Conferma", style: .default) { _ in completionHandler(true) })
        present(box, animated: true)
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        #if targetEnvironment(simulator)
        webView.evaluateJavaScript("(() => { if (!Radura.levels.length) return false; tab('tailor'); const fox = document.querySelector('.fitting-fox'); const first = fox.src; document.querySelector('.turntable').click(); const rotated = fox.src !== first; tab('home'); return rotated && document.getElementById('home').dataset.tab === 'home'; })()") { result, _ in
            if (result as? Bool) == true {
                let url = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("loaded")
                try? "ok".write(to: url, atomically: true, encoding: .utf8)
            }
        }
        #endif
    }
}
@main final class App: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = Game()
        self.window = window
        window.makeKeyAndVisible()
        return true
    }
}
