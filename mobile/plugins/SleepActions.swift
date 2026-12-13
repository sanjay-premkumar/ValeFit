// ValeFit Sleep Shortcuts
import AppIntents

struct StartValeFitNight: AppIntent {
  static var title: LocalizedStringResource = "Start ValeFit sleep window"
  static var description = IntentDescription("Mark the start of a bedtime window for later review.")
  func perform() async throws -> some IntentResult {
    let defaults = UserDefaults.standard
    let now = Date().timeIntervalSince1970
    let prior = defaults.double(forKey: "vf.start")
    if prior <= 0 || now - prior > 86400 {
      defaults.set(now, forKey: "vf.start")
    }
    return .result()
  }
}

struct EndValeFitNight: AppIntent {
  static var title: LocalizedStringResource = "End ValeFit sleep window"
  static var description = IntentDescription("Save a suggested time in bed. Confirm it in ValeFit.")
  func perform() async throws -> some IntentResult {
    let defaults = UserDefaults.standard
    let start = defaults.double(forKey: "vf.start")
    let end = Date().timeIntervalSince1970
    if start > 0 && end > start && end - start < 86400 {
      defaults.set([start * 1000, end * 1000], forKey: "vf.pending")
    }
    defaults.removeObject(forKey: "vf.start")
    return .result()
  }
}

struct ValeFitShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: StartValeFitNight(),
      phrases: ["Start my sleep window in \(.applicationName)"],
      shortTitle: "Start ValeFit sleep window",
      systemImageName: "moon.stars.fill"
    )
    AppShortcut(
      intent: EndValeFitNight(),
      phrases: ["End my sleep window in \(.applicationName)"],
      shortTitle: "End ValeFit sleep window",
      systemImageName: "sunrise.fill"
    )
  }
}
