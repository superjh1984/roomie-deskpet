import AppKit

final class PetActor: NSObject, PetViewDelegate {
    static let windowSize = NSSize(width: 272, height: 170)

    let identifier: Int
    let displayName: String
    let window: PetWindow
    let view: PetView
    weak var world: PetWorld?

    private let frames: [NSImage]
    private let kneelFrame: NSImage
    private var frameIndex = 0
    private var animationElapsed: TimeInterval = 0
    private var behaviorDeadline = ProcessInfo.processInfo.systemUptime + Double.random(in: 2.5...5.0)
    private var pauseUntil: TimeInterval = 0
    private var storedVelocity: CGFloat = 60
    private var lastPetCollision: TimeInterval = 0
    private var reactionUntil: TimeInterval = 0

    private(set) var velocityX: CGFloat
    private(set) var isDragging = false
    var isLocallyPaused = false

    init(identifier: Int, assets: PetAssetCatalog.PersonAssets, world: PetWorld) {
        self.identifier = identifier
        displayName = assets.displayName
        frames = assets.crawlFrames
        kneelFrame = assets.kneelFrame
        self.world = world
        velocityX = CGFloat.random(in: 48...78) * (identifier.isMultiple(of: 2) ? -1 : 1)

        window = PetWindow(size: Self.windowSize)
        view = PetView(frame: NSRect(origin: .zero, size: Self.windowSize))
        super.init()

        view.delegate = self
        view.autoresizingMask = [.width, .height]
        view.currentImage = frames.first
        view.isFacingLeft = velocityX < 0
        window.contentView = view
    }

    var frame: NSRect { window.frame }

    func start() {
        window.orderFrontRegardless()
    }

    func setOrigin(_ origin: NSPoint, movingRight: Bool) {
        window.setFrameOrigin(origin)
        let speed = max(48, abs(velocityX))
        velocityX = movingRight ? speed : -speed
        view.isFacingLeft = velocityX < 0
    }

    func tick(
        deltaTime: TimeInterval,
        now: TimeInterval,
        isWorldPaused: Bool,
        obstacles: [NSRect]
    ) {
        updateHitTesting()
        guard window.isVisible, !isDragging, !isWorldPaused, !isLocallyPaused else {
            return
        }

        if reactionUntil > 0 {
            if now < reactionUntil {
                return
            }
            reactionUntil = 0
            view.currentImage = frames[frameIndex]
            view.isFacingLeft = velocityX < 0
        }

        if now >= behaviorDeadline {
            if Double.random(in: 0...1) < 0.22 {
                pauseUntil = now + Double.random(in: 0.65...1.5)
                view.showMessage(["累了", "等会儿", "嘿？"].randomElement() ?? "等会儿", duration: pauseUntil - now)
            }
            behaviorDeadline = now + Double.random(in: 2.5...5.5)
        }
        guard now >= pauseUntil else { return }

        animationElapsed += deltaTime
        if animationElapsed >= 0.19 {
            animationElapsed = 0
            frameIndex = (frameIndex + 1) % frames.count
            view.currentImage = frames[frameIndex]
        }

        let current = window.frame
        var next = current
        next.origin.x += velocityX * CGFloat(deltaTime)
        let screen = screenContaining(current) ?? NSScreen.main

        if let visible = screen?.visibleFrame {
            if next.minX <= visible.minX {
                next.origin.x = visible.minX
                velocityX = abs(velocityX)
            } else if next.maxX >= visible.maxX {
                next.origin.x = visible.maxX - next.width
                velocityX = -abs(velocityX)
            }
        }

        let body = current.insetBy(dx: 20, dy: 18)
        let nextBody = next.insetBy(dx: 20, dy: 18)
        let enteringObstacle = obstacles.contains { obstacle in
            let padded = obstacle.insetBy(dx: -5, dy: -5)
            return !body.intersects(padded) && nextBody.intersects(padded)
        }
        if enteringObstacle {
            velocityX *= -1
            next.origin.x = current.origin.x
            view.showMessage("此路不通", duration: 0.7)
        }

        view.isFacingLeft = velocityX < 0
        window.setFrameOrigin(next.origin)
    }

    func bounceAway(from other: PetActor, now: TimeInterval) {
        guard !isDragging, reactionUntil == 0, now - lastPetCollision > 0.45 else { return }
        lastPetCollision = now
        velocityX = frame.midX < other.frame.midX ? -abs(velocityX) : abs(velocityX)
        view.isFacingLeft = velocityX < 0
    }

    func updateHitTesting() {
        let mouse = NSEvent.mouseLocation
        let point = NSPoint(x: mouse.x - window.frame.minX, y: mouse.y - window.frame.minY)
        let isOpaque = view.containsOpaquePixel(atWindowPoint: point)
        window.ignoresMouseEvents = !isOpaque && !isDragging
    }

    func kneelAndReact(text: String, duration: TimeInterval) {
        reactionUntil = ProcessInfo.processInfo.systemUptime + duration
        view.isFacingLeft = false
        view.currentImage = kneelFrame
        view.showMessage(text, duration: duration)
    }

    private func screenContaining(_ rect: NSRect) -> NSScreen? {
        NSScreen.screens.first(where: { $0.frame.intersects(rect) })
    }

    func petViewDidBeginDrag(_ view: PetView) {
        isDragging = true
        storedVelocity = velocityX
    }

    func petViewDidEndDrag(_ view: PetView, didMove: Bool) {
        isDragging = false
        if didMove {
            velocityX = storedVelocity == 0 ? CGFloat.random(in: 48...78) : storedVelocity
            self.view.showMessage("换条路", duration: 0.8)
        } else {
            world?.react(from: self)
        }
    }

    func petViewDidRequestMenu(_ view: PetView, event: NSEvent) {
        let menu = NSMenu(title: displayName)

        let callItem = NSMenuItem(title: "触发点击反应", action: #selector(triggerReaction), keyEquivalent: "")
        callItem.target = self
        menu.addItem(callItem)

        let pauseItem = NSMenuItem(
            title: isLocallyPaused ? "继续爬" : "原地休息",
            action: #selector(toggleLocalPause),
            keyEquivalent: ""
        )
        pauseItem.target = self
        menu.addItem(pauseItem)

        menu.addItem(.separator())
        let regroupItem = NSMenuItem(title: "全部集合", action: #selector(regroup), keyEquivalent: "")
        regroupItem.target = self
        menu.addItem(regroupItem)

        let hideItem = NSMenuItem(title: "全部隐藏", action: #selector(hideAll), keyEquivalent: "")
        hideItem.target = self
        menu.addItem(hideItem)

        NSMenu.popUpContextMenu(menu, with: event, for: view)
    }

    @objc private func triggerReaction() {
        world?.react(from: self)
    }

    @objc private func toggleLocalPause() {
        isLocallyPaused.toggle()
        view.showMessage(isLocallyPaused ? "趴会儿" : "继续爬", duration: 0.9)
    }

    @objc private func regroup() {
        world?.regroup()
    }

    @objc private func hideAll() {
        world?.hideAll()
    }
}
