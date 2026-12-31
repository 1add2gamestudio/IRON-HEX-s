import UIKit
import AVFoundation
import Capacitor

class AppDelegate: NSObject, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Game audio must ignore the silent switch: WKWebView WebAudio
        // defaults to the ambient session category, which the hardware
        // silent switch mutes. .playback keeps BGM/SFX audible.
        // NbSDK ads init first: ad SDKs commonly reset the audio session
        // to .ambient during init, which would undo a .playback set before.
        AdsBootstrap.start(with: application, launchOptions: launchOptions)
        AppDelegate.configureAudioSession()
        // SDK init is partly async; re-assert after it settles.
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) { AppDelegate.configureAudioSession() }
        DispatchQueue.main.asyncAfter(deadline: .now() + 3.0) { AppDelegate.configureAudioSession() }
        return true
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        AppDelegate.configureAudioSession()
        AdsBootstrap.handleDidBecomeActive()
    }

    /// .playback ignores the hardware silent switch (TikTok-style).
    /// No .mixWithOthers: mixing can retain ambient/silent behavior.
    static func configureAudioSession() {
        let session = AVAudioSession.sharedInstance()
        // Re-activating an already-correct session can interrupt WKWebView
        // WebAudio. Only touch it if category drifted (ads SDK reset).
        if session.category == .playback {
            NSLog("[AudioSession] already playback, skip")
            return
        }
        do {
            try session.setCategory(.playback, mode: .default, options: [])
            try session.setActive(true)
            NSLog("[AudioSession] category=%@ active ok", session.category.rawValue)
        } catch {
            NSLog("[AudioSession] FAILED %@", String(describing: error))
        }
    }

    func application(
        _ application: UIApplication,
        configurationForConnecting connectingSceneSession: UISceneSession,
        options: UIScene.ConnectionOptions
    ) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: nil, sessionRole: connectingSceneSession.role)
        configuration.delegateClass = SceneDelegate.self
        return configuration
    }

    func application(
        _ application: UIApplication,
        supportedInterfaceOrientationsFor window: UIWindow?
    ) -> UIInterfaceOrientationMask {
        // Info.plist declares portrait only; Capacitor 8.x has no
        // ApplicationDelegateProxy.application(_:supportedInterfaceOrientationsFor:) forwarding.
        return .portrait
    }
}
