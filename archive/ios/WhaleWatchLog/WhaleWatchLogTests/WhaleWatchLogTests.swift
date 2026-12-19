import XCTest
@testable import WhaleWatchLog

final class WhaleWatchLogTests: XCTestCase {
    func testHomeViewRendersBothButtonLabels() throws {
        XCTAssertEqual(HomeView.logTripLabel, "Log a trip")
        XCTAssertEqual(HomeView.reviewLabel, "Review")
    }
}
