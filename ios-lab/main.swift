import UIKit
import WebKit
// משחזר את האייפון הרגיל (קול רק אחרי נגיעה) ומודד כמה זמן לוקח לכל סרטון להתחיל לזוז לבד
func out(_ s: String) { print("LAB " + s); fflush(stdout) }
let order = [0, 2, 3]
final class VC: UIViewController {
  var web: WKWebView!; var jobs: [(String, Int)] = []; let kinds = ["warm", "old", "new"]; var k = 0
  override func viewDidLoad() { super.viewDidLoad(); out("ios " + UIDevice.current.systemVersion); next() }
  func next() {
    guard k < kinds.count else { out("DONE"); return }
    let name = kinds[k]; k += 1; web?.removeFromSuperview()
    let c = WKWebViewConfiguration(); c.allowsInlineMediaPlayback = true; c.mediaTypesRequiringUserActionForPlayback = .audio
    web = WKWebView(frame: view.bounds, configuration: c); view.addSubview(web)
    web.load(URLRequest(url: URL(string: "http://localhost:8001/\(name == "warm" ? "new" : name)/lab.html")!))
    DispatchQueue.main.asyncAfter(deadline: .now() + 25) { self.run(name) }
  }
  func run(_ name: String) {
    let js = """
    const wait = ms => new Promise(r => setTimeout(r, ms)), feed = document.querySelector('#feed'), res = []; addEventListener('message', e => { const m = e.data; if (m && m['x-tiktok-player'] && ['onStateChange','onPlayerError','onPlayerReady'].includes(m.type)) ev.push(m.type.slice(2) + ':' + JSON.stringify(m.value ?? null)); }); let ev = [];
    if ("\(name)" === 'warm') return 'ok'; while (!document.querySelector('.tile')) await wait(300); document.querySelectorAll('.tile')[0].click();
    for (const i of \(order)) { ev = []; feed.scrollTo({ top: feed.clientHeight * i }); const t = performance.now(), seen = []; let last = null;
      while (performance.now() - t < 11000) { const p = feed.children[i].querySelector('.pill').textContent; if (p !== last) { last = p; seen.push(((performance.now() - t) / 1000).toFixed(1) + '=' + p); } await wait(100); }
      res.push(i + ' ' + seen.join(' , ') + ' || ' + ev.join(' ')); }
    return res.join('\\n');
    """
    web.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { r in
      switch r { case .success(let v): "\(v)".split(separator: "\n").forEach { out(name + " " + $0) }; case .failure(let e): out(name + " ERR " + "\(e)".prefix(300)) }
      self.next() }
  }
}
final class App: UIResponder, UIApplicationDelegate { var window: UIWindow?
  func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    window = UIWindow(frame: UIScreen.main.bounds); window?.rootViewController = VC(); window?.makeKeyAndVisible(); return true } }
UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(App.self))
