// swift-tools-version: 5.7

import PackageDescription

let package = Package(
    name: "PhotoCrawlPet",
    platforms: [
        .macOS(.v12)
    ],
    products: [
        .executable(name: "PhotoCrawlPet", targets: ["PhotoCrawlPet"])
    ],
    targets: [
        .executableTarget(
            name: "PhotoCrawlPet",
            path: "Sources/PhotoCrawlPet",
            resources: [
                .copy("Assets")
            ]
        )
    ]
)
