import AppKit

final class AppDelegate: NSObject, NSApplicationDelegate {
    private var world: PetWorld?
    private var statusItem: NSStatusItem?
    private var pauseItem: NSMenuItem?

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard showConsentIfNeeded() else {
            NSApp.terminate(nil)
            return
        }

        do {
            let assets = try PetAssetCatalog()
            try assets.validate()
            let world = PetWorld(assets: assets)
            self.world = world
            installStatusItem()
            world.start()
            if CommandLine.arguments.contains("--reaction-smoke-test") {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
                    world.runReactionSmokeTest()
                }
            }
        } catch {
            presentFatalError(error)
        }
    }

    func applicationWillTerminate(_ notification: Notification) {
        world?.stop()
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        world?.showAll()
        return true
    }

    private func installStatusItem() {
        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        item.button?.title = "🐒"
        item.button?.toolTip = "__APP_NAME__"

        let menu = NSMenu(title: "__APP_NAME__")
        let showItem = NSMenuItem(title: "显示全部", action: #selector(showPets), keyEquivalent: "")
        showItem.target = self
        menu.addItem(showItem)

        let hideItem = NSMenuItem(title: "隐藏全部", action: #selector(hidePets), keyEquivalent: "")
        hideItem.target = self
        menu.addItem(hideItem)

        let regroupItem = NSMenuItem(title: "全部集合", action: #selector(regroupPets), keyEquivalent: "")
        regroupItem.target = self
        menu.addItem(regroupItem)

        let pause = NSMenuItem(title: "全体暂停", action: #selector(togglePause), keyEquivalent: "")
        pause.target = self
        menu.addItem(pause)
        pauseItem = pause

        menu.addItem(.separator())
        let noticeItem = NSMenuItem(title: "私人使用提醒", action: #selector(showNotice), keyEquivalent: "")
        noticeItem.target = self
        menu.addItem(noticeItem)

        let aboutItem = NSMenuItem(title: "关于 __APP_NAME__", action: #selector(showAbout), keyEquivalent: "")
        aboutItem.target = self
        menu.addItem(aboutItem)

        menu.addItem(.separator())
        let quitItem = NSMenuItem(title: "退出", action: #selector(quitApp), keyEquivalent: "q")
        quitItem.target = self
        menu.addItem(quitItem)

        item.menu = menu
        statusItem = item
    }

    private func showConsentIfNeeded() -> Bool {
        if CommandLine.arguments.contains("--skip-notice") {
            return true
        }
        let defaults = UserDefaults.standard
        if defaults.bool(forKey: "acceptedPrivatePhotoNoticeV1") {
            return true
        }

        NSApp.activate(ignoringOtherApps: true)
        let alert = NSAlert()
        alert.alertStyle = .informational
        alert.messageText = "私人照片使用提醒"
        alert.informativeText = noticeText
        alert.addButton(withTitle: "已取得同意，开始玩")
        alert.addButton(withTitle: "退出")
        if alert.runModal() == .alertFirstButtonReturn {
            defaults.set(true, forKey: "acceptedPrivatePhotoNoticeV1")
            return true
        }
        return false
    }

    private var noticeText: String {
        """
        本应用使用合影中真人的可识别形象生成桌宠，仅供本人和已同意的朋友私下、本机娱乐。

        请勿公开上传、售卖、转发安装包或将任何人的形象用于冒充、骚扰和商业宣传。AI 生成画面可能与本人存在差异。
        """
    }

    @objc private func showPets() {
        world?.showAll()
    }

    @objc private func hidePets() {
        world?.hideAll()
    }

    @objc private func regroupPets() {
        world?.regroup()
    }

    @objc private func togglePause() {
        world?.togglePaused()
        pauseItem?.title = world?.isPaused == true ? "全体继续" : "全体暂停"
    }

    @objc private func showNotice() {
        NSApp.activate(ignoringOtherApps: true)
        let alert = NSAlert()
        alert.messageText = "私人照片使用提醒"
        alert.informativeText = noticeText
        alert.addButton(withTitle: "知道了")
        alert.runModal()
    }

    @objc private func showAbout() {
        NSApp.activate(ignoringOtherApps: true)
        let alert = NSAlert()
        alert.messageText = "__APP_NAME__"
        alert.informativeText = """
        macOS 私人桌宠 Demo 1.0

        合影人物会在桌面爬行、互相避让，并尝试把普通应用窗口当作障碍物。拖动可以换位置，单击人物会切换到正面跪姿并说出配置的反应文字。

        应用离线运行，不上传照片。
        """
        alert.addButton(withTitle: "好")
        alert.runModal()
    }

    @objc private func quitApp() {
        NSApp.terminate(nil)
    }

    private func presentFatalError(_ error: Error) {
        let alert = NSAlert()
        alert.alertStyle = .critical
        alert.messageText = "__APP_NAME__ 无法启动"
        alert.informativeText = error.localizedDescription
        alert.addButton(withTitle: "退出")
        alert.runModal()
        NSApp.terminate(nil)
    }
}
