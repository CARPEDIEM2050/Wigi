import Foundation
import Testing
@testable import Kado

/// Pins the names Siri and the Home Screen use for this app.
@Suite("App spoken name")
struct AppSpokenNameTests {

    private var info: [String: Any] { Bundle.main.infoDictionary ?? [:] }

    @Test("The display name is WIGI")
    func displayNameIsWigi() {
        #expect(info["CFBundleDisplayName"] as? String == "WIGI")
    }

    @Test("The spoken name matches the display name and is ASCII")
    func spokenNameIsFolded() throws {
        let spoken = try #require(info["CFBundleSpokenName"] as? String)
        #expect(spoken == "WIGI")
        #expect(spoken.allSatisfy { $0.isASCII })
    }

    @Test("An alternative app name is WIGI")
    func alternativeNameIsFolded() throws {
        let entries = try #require(info["INAlternativeAppNames"] as? [[String: Any]])
        let names = entries.compactMap { $0["INAlternativeAppName"] as? String }
        #expect(names.contains("WIGI"))
        #expect(names.allSatisfy { name in name.allSatisfy { $0.isASCII } })
    }
}
