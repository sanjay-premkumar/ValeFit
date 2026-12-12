import ExpoModulesCore

public final class ValeHealthModule: Module {
  private let reader = ActivityReader()

  public func definition() -> ModuleDefinition {
    Name("ValeHealth")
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
