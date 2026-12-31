import UIKit

// SwiftUI owns the window; this exists so per-scene UIKit APIs that SwiftUI
// does not surface have somewhere to go. ATT must be requested from
// sceneDidBecomeActive: with the scene lifecycle the app-delegate
// become-active callback may never fire (Potion Sort lesson).
// AdsBootstrap guards on ATT status + a pending flag, so no double prompt.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    func sceneDidBecomeActive(_ scene: UIScene) {
        AppDelegate.configureAudioSession()
        AdsBootstrap.handleDidBecomeActive()
    }
}
