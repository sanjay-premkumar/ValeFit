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

import SQLite3
import UserNotifications

// One atomic journal snapshot. HealthKit results are never passed to this store.
enum JournalStore {
  enum Failure: Error { case storage, invalidTime }
  static func snapshot(_ value: String? = nil) throws -> String {
    var folder = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
      appropriateFor: nil, create: true).appendingPathComponent("ValeFitJournal", isDirectory: true)
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true,
      attributes: [.protectionKey: FileProtectionType.complete])
    var flags = URLResourceValues()
    flags.isExcludedFromBackup = true
    try folder.setResourceValues(flags)
    var db: OpaquePointer?
    defer { sqlite3_close(db) }
    guard sqlite3_open(folder.appendingPathComponent("journal.sqlite").path, &db) == SQLITE_OK,
      sqlite3_exec(db, "CREATE TABLE IF NOT EXISTS journal(id INTEGER PRIMARY KEY, data TEXT NOT NULL)", nil,nil,nil) == SQLITE_OK else { throw Failure.storage }
    var statement: OpaquePointer?
    defer { sqlite3_finalize(statement) }
    if let value = value {
      guard sqlite3_prepare_v2(db,"INSERT OR REPLACE INTO journal VALUES(1,?)",-1,&statement,nil) == SQLITE_OK,
        sqlite3_bind_text(statement,1,value,-1,unsafeBitCast(-1, to: sqlite3_destructor_type.self)) == SQLITE_OK,
        sqlite3_step(statement) == SQLITE_DONE else { throw Failure.storage }
      return value
    }
    guard sqlite3_prepare_v2(db,"SELECT data FROM journal WHERE id=1",-1,&statement,nil) == SQLITE_OK else {throw Failure.storage}
    let status = sqlite3_step(statement)
    if status == SQLITE_DONE { return "{}" }
    guard status == SQLITE_ROW, let text = sqlite3_column_text(statement,0) else {throw Failure.storage}
    return String(cString:text)
  }

  static func reminder(_ minute: Int) async throws -> Bool {
    let center = UNUserNotificationCenter.current()
    let id = "valefit.water"
    if minute == -1 {center.removePendingNotificationRequests(withIdentifiers:[id]); return true}
    guard (0..<1440).contains(minute) else {throw Failure.invalidTime}
    guard try await center.requestAuthorization(options:[.alert,.sound]) else {return false}
    let content = UNMutableNotificationContent()
    content.title = "ValeFit"
    content.body = "Time for your water check-in."
    content.sound = .default
    let date = DateComponents(hour: minute/60, minute: minute%60)
    try await center.add(UNNotificationRequest(identifier:id,content:content,trigger:UNCalendarNotificationTrigger(dateMatching:date,repeats:true)))
    return true
  }
}

extension ActivityReader {
  private var extras: [HKQuantityTypeIdentifier:HKUnit] {
    [.heartRate: HKUnit.count().unitDivided(by:.minute()), .restingHeartRate: HKUnit.count().unitDivided(by:.minute()),
     .heartRateVariabilitySDNN:.secondUnit(with:.milli), .dietaryWater:.literUnit(with:.milli)]
  }
  @MainActor func askExtras() async throws {
    guard available() else { throw ActivityError.unavailable }
    var read = Set<HKObjectType>(extras.keys.map {HKQuantityType($0)})
    read.insert(HKCategoryType(.sleepAnalysis))
    try await store.requestAuthorization(toShare:[],read:read)
  }
  func samples(_ metric:String) async throws -> [[String:Double]] {
    let now = Date()
    let ids:[String:HKQuantityTypeIdentifier] = ["Water":.dietaryWater,"Pulse":.heartRate,"Resting":.restingHeartRate,"HRV":.heartRateVariabilitySDNN]
    let type: HKSampleType
    var unit: HKUnit?
    if let id = ids[metric] { type = HKQuantityType(id);unit = extras[id] }
    else if metric == "Sleep" { type = HKCategoryType(.sleepAnalysis) }
    else { throw ActivityError.invalidMetric }
    let measure = unit
    let begin = Calendar.current.date(byAdding:.day,value:-32,to:now)
    let predicate = HKQuery.predicateForSamples(withStart:begin,end:now,options:.strictEndDate)
    return try await withCheckedThrowingContinuation { continuation in
      let query = HKSampleQuery(sampleType:type,predicate:predicate,
        limit:metric=="Water" || metric=="Sleep" ? HKObjectQueryNoLimit : 1,
        sortDescriptors:[NSSortDescriptor(key:HKSampleSortIdentifierEndDate, ascending:false)]) { _, samples, error in
        if let error = error { continuation.resume(throwing:error); return }
        let rows = (samples ?? []).compactMap { sample -> [String:Double]? in
          let value:Double
          if let s = sample as? HKCategorySample { value = Double(s.value) }
          else if let s = sample as? HKQuantitySample, let u = measure { value = s.quantity.doubleValue(for:u) }
          else { return nil }
          return ["start":sample.startDate.timeIntervalSince1970*1000,"end":sample.endDate.timeIntervalSince1970*1000,"value":value]
        }
        continuation.resume(returning:rows)
      }
      store.execute(query)
    }
  }
}
