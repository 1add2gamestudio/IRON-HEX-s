import SwiftUI
import Capacitor

/// Capacitor only auto-registers npm plugins. The local Ads plugin
/// (AdsPlugin.m in the App target) must be registered manually here,
/// otherwise JS calls fail with "plugin is not implemented on ios".
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(AdsPlugin())
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        MainViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
