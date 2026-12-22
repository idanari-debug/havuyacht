import UIKit
import WebKit
import AVFoundation

// ניסיון: האם סרטוני טיקטוק ואינסטגרם מתחילים לבד עם קול, אחד אחרי השני, בלי שום נגיעה.
// כל סבב רץ פעמיים: עם המדיניות הרגילה של אפל (ביקורת), ובלי דרישת הנגיעה
let tiktok = ["6718335390845095173", "7527453781764689207", "7527476667770522893"]
let insta = ["DMNbY-TRBlZ", "DdpAtTHkvgk", "De7MnxIgl05"]
struct Round { let name: String; let net: String; let ids: [String]; let open: Bool }
let rounds = [
  Round(name: "tiktok-default", net: "tiktok", ids: tiktok, open: false),
  Round(name: "tiktok-open", net: "tiktok", ids: tiktok, open: true),
  Round(name: "insta-default", net: "insta", ids: insta, open: false),
  Round(name: "insta-open", net: "insta", ids: insta, open: true)
]
let hold = 32.0

// רץ בכל מסגרת: מדווח על מצב הסרטון, ובאינסטגרם גם מפעיל אותו
let probe = """
(() => { let tries = 0, err = '';
  setInterval(() => {
    const vs = [...document.querySelectorAll('video')];
    if (/instagram/.test(location.host)) {
      if (!vs.length && tries++ < 6) { const b = document.querySelector('[role=button][aria-label*=lay], .PlayButtonSprite, .EmbedVideo, a.EmbeddedMedia'); if (b) b.click(); }
      vs.forEach(v => { if (v.paused || v.muted) { v.muted = false; const p = v.play(); p && p.catch(e => { err = e.name; }); } });
    }
    webkit.messageHandlers.log.postMessage({ host: location.host, path: location.pathname.slice(0, 50), top: window === top, title: document.title.slice(0, 60), err,
      text: vs.length || window === top ? '' : (document.body ? document.body.innerText.slice(0, 120) + ' | ' + [...document.querySelectorAll('[role=button],button,a[class],[class*=lay],[class*=ideo]')].slice(0, 12).map(e => e.tagName + '.' + String(e.className.baseVal || e.className).slice(0, 30) + '#' + (e.getAttribute('aria-label') || '')).join(' ') : ''),
      v: vs.map(v => ({ muted: v.muted, vol: v.volume, paused: v.paused, t: +v.currentTime.toFixed(1), audio: v.webkitAudioDecodedByteCount || 0, w: v.videoWidth })) });
  }, 1000); })();
"""

func page(_ r: Round) -> String {
  let urls = r.ids.map { r.net == "tiktok" ? "https://www.tiktok.com/player/v1/\($0)?autoplay=1&rel=0&loop=1" : "https://www.instagram.com/reel/\($0)/embed/" }
  let list = String(data: try! JSONSerialization.data(withJSONObject: urls), encoding: .utf8)!
  return """
  <!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>*{margin:0}body{background:#000;height:100vh}iframe{border:0;width:100vw;height:100vh}</style><script>
  const U = \(list); let f; const say = type => f && f.contentWindow.postMessage({ type, value: undefined, 'x-tiktok-player': true }, '*');
  function go(i) { if (f) f.remove(); f = document.createElement('iframe'); f.allow = 'autoplay; fullscreen; encrypted-media'; f.src = U[i]; document.body.append(f); }
  addEventListener('message', e => { const m = e.data; if (m && m['x-tiktok-player']) { if (m.type !== 'onCurrentTime') webkit.messageHandlers.log.postMessage({ host: 'player-event', type: m.type, value: JSON.stringify(m.value || null) }); if (m.type === 'onPlayerReady') { say('unMute'); say('play'); } if (m.type === 'onStateChange' && m.value === 1) say('unMute'); } });
  </script>
  """
}

func out(_ s: String) { print("LAB " + s); fflush(stdout) }

final class VC: UIViewController, WKScriptMessageHandler {
  var web: WKWebView?; var n = 0, i = 0
  override func viewDidLoad() { super.viewDidLoad(); view.backgroundColor = .black
    try? AVAudioSession.sharedInstance().setCategory(.playback); try? AVAudioSession.sharedInstance().setActive(true)
    out("ios " + UIDevice.current.systemVersion); start() }
  func start() {
    web?.removeFromSuperview(); web = nil
    guard n < rounds.count else { out("DONE"); return }
    let r = rounds[n]; i = 0
    let c = WKWebViewConfiguration(); c.allowsInlineMediaPlayback = true; c.websiteDataStore = .nonPersistent()
    c.mediaTypesRequiringUserActionForPlayback = r.open ? [] : .all
    c.userContentController.add(self, name: "log")
    c.userContentController.addUserScript(WKUserScript(source: probe, injectionTime: .atDocumentEnd, forMainFrameOnly: false))
    let w = WKWebView(frame: view.bounds, configuration: c); w.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    view.addSubview(w); web = w
    w.loadHTMLString(page(r), baseURL: URL(string: "https://idanari-debug.github.io/havuyacht/"))
    DispatchQueue.main.asyncAfter(deadline: .now() + 4) { self.next() }
  }
  func next() {
    let r = rounds[n]
    guard i < r.ids.count else { n += 1; start(); return }
    out("VIDEO \(r.name) \(i + 1)"); web?.evaluateJavaScript("go(\(i))"); i += 1
    DispatchQueue.main.asyncAfter(deadline: .now() + hold) { self.next() }
  }
  func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
    guard let b = m.body as? [String: Any] else { return }
    if (b["top"] as? Bool) == true { return }
    if let d = try? JSONSerialization.data(withJSONObject: b, options: [.sortedKeys]) { out("\(n < rounds.count ? rounds[n].name : "-") #\(i) " + String(data: d, encoding: .utf8)!) }
  }
}
final class App: UIResponder, UIApplicationDelegate { var window: UIWindow?
  func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    window = UIWindow(frame: UIScreen.main.bounds); window?.rootViewController = VC(); window?.makeKeyAndVisible(); return true } }
UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(App.self))
