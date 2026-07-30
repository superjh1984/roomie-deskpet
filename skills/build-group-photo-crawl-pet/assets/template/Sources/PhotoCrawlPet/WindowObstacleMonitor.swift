import AppKit
import CoreGraphics

final class WindowObstacleMonitor {
    private(set) var rectangles: [NSRect] = []

    func refresh() {
        let options: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
        guard let rawList = CGWindowListCopyWindowInfo(options, kCGNullWindowID),
              let list = rawList as? [[String: Any]] else {
            rectangles = []
            return
        }

        let ownPID = Int(ProcessInfo.processInfo.processIdentifier)
        let desktopTop = NSScreen.screens.map(\.frame.maxY).max() ?? 0
        let screenFrames = NSScreen.screens.map(\.frame)

        rectangles = list.compactMap { entry in
            guard (entry[kCGWindowOwnerPID as String] as? Int) != ownPID,
                  (entry[kCGWindowLayer as String] as? Int) == 0,
                  (entry[kCGWindowAlpha as String] as? Double ?? 1) > 0.05,
                  let bounds = entry[kCGWindowBounds as String] as? NSDictionary,
                  let quartzRect = CGRect(dictionaryRepresentation: bounds) else {
                return nil
            }

            let owner = entry[kCGWindowOwnerName as String] as? String ?? ""
            if ["Dock", "Window Server", "Control Center", "SystemUIServer"].contains(owner) {
                return nil
            }

            let appKitRect = NSRect(
                x: quartzRect.minX,
                y: desktopTop - quartzRect.maxY,
                width: quartzRect.width,
                height: quartzRect.height
            )
            guard appKitRect.width >= 140,
                  appKitRect.height >= 90,
                  screenFrames.contains(where: { $0.intersects(appKitRect) }) else {
                return nil
            }
            return appKitRect
        }
    }
}
