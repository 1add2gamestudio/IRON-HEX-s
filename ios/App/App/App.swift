import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            CapacitorView()
                .ignoresSafeArea()
                .onOpenURL { url in
                    // Forward to NbSDK (ad-network callbacks), then Capacitor.
                    _ = AdsBootstrap.handleOpen(url, options: [:])
                    // Capacitor 8.x equivalent of Capacitor 9's SceneDelegateProxy.handle(openURL:)
                    _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
                }
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    // Capacitor 8.x equivalent of Capacitor 9's SceneDelegateProxy.handle(userActivity:)
                    _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, continue: activity, restorationHandler: { _ in })
                }
        }
    }
}
