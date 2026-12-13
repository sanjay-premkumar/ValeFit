import Foundation
import ExpoModulesCore

public final class ValeHealthModule: Module {
  private let reader = ActivityReader()

  public func definition() -> ModuleDefinition {
    Name("ValeHealth")
    Function("journal") { () throws -> String in try JournalStore.snapshot() }
    Function("saveJournal") { (json:String) throws -> String in try JournalStore.snapshot(json) }
    Function("pending") { UserDefaults.standard.array(forKey:"vf.pending") as? [Double] ?? [] }
    Function("dismissWindow") { UserDefaults.standard.removeObject(forKey:"vf.pending") }
    AsyncFunction("reminder") { (minute:Int) async throws -> Bool in try await JournalStore.reminder(minute) }
    AsyncFunction("askExtras") { () async throws -> Bool in try await self.reader.askExtras(); return true }
    AsyncFunction("samples") { (name:String) async throws -> [[String:Double]] in try await self.reader.samples(name) }
    Function("available") { self.reader.available() }
    AsyncFunction("request") { () async throws -> Bool in
      try await self.reader.request()
      return true
    }
    AsyncFunction("totals") { (metric: String, milliseconds: Double) async throws -> [[String: Double]] in
      try await self.reader.totals(metric, at: milliseconds)
    }
  }
}
