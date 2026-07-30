import AppKit

final class PetWorld {
    private(set) var actors: [PetActor] = []
    private let obstacleMonitor = WindowObstacleMonitor()
    private let speaker = NSSpeechSynthesizer()
    private let reactionText: String
    private let speechText: String
    private var timer: Timer?
    private var lastTick = ProcessInfo.processInfo.systemUptime
    private var lastObstacleRefresh: TimeInterval = 0

    private(set) var isPaused = false

    init(assets: PetAssetCatalog) {
        reactionText = assets.reactionText
        speechText = assets.speechText
        actors = assets.people.enumerated().map { index, personAssets in
            PetActor(identifier: index + 1, assets: personAssets, world: self)
        }
    }

    func start() {
        regroup()
        actors.forEach { $0.start() }
        lastTick = ProcessInfo.processInfo.systemUptime

        let timer = Timer(
            timeInterval: 1.0 / 30.0,
            target: self,
            selector: #selector(tick),
            userInfo: nil,
            repeats: true
        )
        timer.tolerance = 0.008
        RunLoop.main.add(timer, forMode: .common)
        self.timer = timer
    }

    func stop() {
        timer?.invalidate()
        timer = nil
        actors.forEach { $0.window.ignoresMouseEvents = true }
    }

    func showAll() {
        actors.forEach { $0.window.orderFrontRegardless() }
    }

    func hideAll() {
        actors.forEach { $0.window.orderOut(nil) }
    }

    func togglePaused() {
        isPaused.toggle()
        for actor in actors {
            actor.view.showMessage(isPaused ? "全体趴好" : "开爬！", duration: 0.9)
        }
    }

    func regroup() {
        guard let visible = NSScreen.main?.visibleFrame else { return }
        let width = PetActor.windowSize.width
        let availableGap = max(8, (visible.width - width * CGFloat(actors.count)) / CGFloat(actors.count + 1))
        let startX = visible.minX + availableGap
        let y = visible.minY + 4

        for (index, actor) in actors.enumerated() {
            let x = startX + CGFloat(index) * (width + availableGap)
            actor.setOrigin(NSPoint(x: x, y: y), movingRight: index.isMultiple(of: 2))
        }
        showAll()
    }

    func react(from actor: PetActor) {
        if speaker.isSpeaking {
            speaker.stopSpeaking()
        }
        actor.kneelAndReact(text: reactionText, duration: 1.8)
        speaker.startSpeaking(speechText)
    }

    func runReactionSmokeTest() {
        guard let first = actors.first else { return }
        react(from: first)
    }

    @objc private func tick() {
        let now = ProcessInfo.processInfo.systemUptime
        let delta = min(0.08, max(0, now - lastTick))
        lastTick = now

        if now - lastObstacleRefresh >= 0.75 {
            obstacleMonitor.refresh()
            lastObstacleRefresh = now
        }

        for actor in actors {
            actor.tick(
                deltaTime: delta,
                now: now,
                isWorldPaused: isPaused,
                obstacles: obstacleMonitor.rectangles
            )
        }

        for leftIndex in actors.indices {
            for rightIndex in actors.indices where rightIndex > leftIndex {
                let left = actors[leftIndex]
                let right = actors[rightIndex]
                if left.frame.insetBy(dx: 26, dy: 20).intersects(right.frame.insetBy(dx: 26, dy: 20)) {
                    left.bounceAway(from: right, now: now)
                    right.bounceAway(from: left, now: now)
                }
            }
        }
    }
}
