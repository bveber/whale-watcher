import SwiftUI

struct HomeView: View {
    static let logTripLabel = "Log a trip"
    static let reviewLabel = "Review"

    var body: some View {
        VStack(spacing: 24) {
            Text("Whale Watch Log")
                .font(.largeTitle)
                .fontWeight(.bold)

            Spacer()

            Button(Self.logTripLabel) {
                // No-op placeholder — navigation added in a future spec.
            }
            .frame(maxWidth: .infinity, minHeight: 44)
            .buttonStyle(.borderedProminent)

            Button(Self.reviewLabel) {
                // No-op placeholder — navigation added in a future spec.
            }
            .frame(maxWidth: .infinity, minHeight: 44)
            .buttonStyle(.bordered)

            Spacer()
        }
        .padding()
    }
}

struct HomeView_Previews: PreviewProvider {
    static var previews: some View {
        HomeView()
    }
}
