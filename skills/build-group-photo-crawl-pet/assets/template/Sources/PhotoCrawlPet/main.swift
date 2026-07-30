import AppKit
import Darwin

if CommandLine.arguments.contains("--self-test") {
    do {
        let catalog = try PetAssetCatalog()
        try catalog.validate()
        print("素材自检通过：\(catalog.people.count) 人，每人 2 帧爬行动作 + 1 帧正面跪姿反应")
        exit(EXIT_SUCCESS)
    } catch {
        fputs("素材自检失败：\(error.localizedDescription)\n", stderr)
        exit(EXIT_FAILURE)
    }
}

let application = NSApplication.shared
let appDelegate = AppDelegate()
application.delegate = appDelegate
application.setActivationPolicy(.accessory)
application.run()
