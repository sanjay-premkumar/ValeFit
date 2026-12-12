import Foundation
import HealthKit

enum ActivityError: Error { case unavailable, invalidMetric, missingCollection }

final class ActivityReader {
  private let store = HKHealthStore()
  private let types: [String: (HKQuantityTypeIdentifier, HKUnit)] = [
    "Steps": (.stepCount, .count()),
    "Distance": (.distanceWalkingRunning, .meterUnit(with: .kilo)),
    "Energy": (.activeEnergyBurned, .kilocalorie()),
    "Flights": (.flightsClimbed, .count())
  ]

  func available() -> Bool { HKHealthStore.isHealthDataAvailable() }

  @MainActor func request() async throws {
    guard available() else { throw ActivityError.unavailable }
    let read = Set<HKObjectType>(types.values.map { HKQuantityType($0.0) })
    try await store.requestAuthorization(toShare: [], read: read)
    // A completed sheet gives no information about read permission for any type.
  }

  func totals(_ metric: String, at milliseconds: Double) async throws -> [[String: Double]] {
    guard available() else { throw ActivityError.unavailable }
    guard let (id, unit) = types[metric] else { throw ActivityError.invalidMetric }
    let now = Date(timeIntervalSince1970: milliseconds / 1000)
    let calendar = Calendar.current
    let anchor = calendar.startOfDay(for: now)
    let starts = (-6...0).compactMap { calendar.date(byAdding: .day, value: $0, to: anchor) }
    guard starts.count == 7, let first = starts.first else { throw ActivityError.missingCollection }
    let predicate = HKQuery.predicateForSamples(withStart: first, end: now)
    return try await withCheckedThrowingContinuation { continuation in
      let query = HKStatisticsCollectionQuery(quantityType: HKQuantityType(id),
        quantitySamplePredicate: predicate, options: .cumulativeSum,
        anchorDate: anchor, intervalComponents: DateComponents(day: 1))
      query.initialResultsHandler = { _, results, error in
        if let error = error { continuation.resume(throwing: error); return }
        guard let results = results else {
          continuation.resume(throwing: ActivityError.missingCollection); return
        }
        let rows = starts.map { date -> [String: Double] in
          var row: [String: Double] = ["start": date.timeIntervalSince1970 * 1000]
          if let sum = results.statistics(for: date)?.sumQuantity() {
            row["value"] = sum.doubleValue(for: unit)
          }
          return row
        }
        continuation.resume(returning: rows)
      }
      store.execute(query)
    }
  }
}
