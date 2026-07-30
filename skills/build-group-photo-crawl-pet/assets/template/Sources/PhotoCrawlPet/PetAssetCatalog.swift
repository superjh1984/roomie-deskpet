import AppKit

enum PetAssetError: LocalizedError {
    case missingResources
    case invalidManifest
    case missingFrame(person: String, path: String)

    var errorDescription: String? {
        switch self {
        case .missingResources:
            return "应用资源目录不存在。"
        case .invalidManifest:
            return "pet_manifest.json 缺失或格式无效。"
        case .missingFrame(let person, let path):
            return "人物“\(person)”缺少素材：\(path)"
        }
    }
}

struct PetAssetCatalog {
    private struct Manifest: Decodable {
        let reactionText: String
        let speechText: String
        let people: [PersonRecord]
    }

    private struct PersonRecord: Decodable {
        let id: String
        let displayName: String
        let crawlFrames: [String]
        let kneelFrame: String
    }

    struct PersonAssets {
        let id: String
        let displayName: String
        let crawlFrames: [NSImage]
        let kneelFrame: NSImage
    }

    let people: [PersonAssets]
    let reactionText: String
    let speechText: String

    init(bundle: Bundle = .main) throws {
        guard let resourceURL = bundle.resourceURL else {
            throw PetAssetError.missingResources
        }

        let root = resourceURL.appendingPathComponent("Assets", isDirectory: true)
        let manifestURL = root.appendingPathComponent("pet_manifest.json")
        guard let data = try? Data(contentsOf: manifestURL),
              let manifest = try? JSONDecoder().decode(Manifest.self, from: data),
              !manifest.people.isEmpty else {
            throw PetAssetError.invalidManifest
        }
        var loaded: [PersonAssets] = []

        for record in manifest.people {
            var frames: [NSImage] = []
            for path in record.crawlFrames {
                let url = root.appendingPathComponent(path)
                guard let image = NSImage(contentsOf: url) else {
                    throw PetAssetError.missingFrame(person: record.displayName, path: path)
                }
                image.isTemplate = false
                frames.append(image)
            }
            let kneelURL = root.appendingPathComponent(record.kneelFrame)
            guard let kneel = NSImage(contentsOf: kneelURL) else {
                throw PetAssetError.missingFrame(person: record.displayName, path: record.kneelFrame)
            }
            kneel.isTemplate = false
            loaded.append(
                PersonAssets(
                    id: record.id,
                    displayName: record.displayName,
                    crawlFrames: frames,
                    kneelFrame: kneel
                )
            )
        }

        people = loaded
        reactionText = manifest.reactionText
        speechText = manifest.speechText
    }

    func validate() throws {
        guard !people.isEmpty else {
            throw PetAssetError.missingResources
        }
        for assets in people where assets.crawlFrames.count != 2 {
            throw PetAssetError.missingFrame(
                person: assets.displayName,
                path: "crawl frame \(assets.crawlFrames.count + 1)"
            )
        }
    }
}
