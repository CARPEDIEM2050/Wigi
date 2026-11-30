import XCTest

/// Deleting a completion from the detail's History list, end to end
/// (issue #87).
///
/// The list draws its rows in a `LazyVStack`, and the delete on them
/// was `swipeActions` — which SwiftUI honours only on the rows of a
/// `List`. It compiled, was rewired and described as working, and
/// never fired. Nothing short of the real gesture on the real screen
/// can tell an inert modifier from a working one, so this drives it:
/// the seeded counter habit, a long-press on its newest row, Delete,
/// and a look at what is left.
final class CompletionHistoryTests: KadoUITestCase {

    @MainActor
    func testDeletingARowFromItsLongPressMenuRemovesIt() throws {
        throw XCTSkip("History was removed from habit detail; clear a day from the calendar popover instead.")
    }
}
