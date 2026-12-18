import Flutter
import LocalAuthentication
import UIKit
import UniformTypeIdentifiers
import UserNotifications
import WidgetKit

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
    let channel = FlutterMethodChannel(
      name: "pfinance/cloud_folder",
      binaryMessenger: engineBridge.applicationRegistrar.messenger()
    )
    channel.setMethodCallHandler { call, result in CloudFolder.shared.handle(call, result) }
    // Face ID / Touch ID instead of typing the PIN (lib/ui/biometrics_io.dart).
    let biometrics = FlutterMethodChannel(
      name: "pfinance/biometrics",
      binaryMessenger: engineBridge.applicationRegistrar.messenger()
    )
    biometrics.setMethodCallHandler { call, result in
      let context = LAContext()
      var error: NSError?
      let can = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
      switch call.method {
      case "kind":
        guard can else {
          result(nil)
          return
        }
        switch context.biometryType {
        case .faceID: result("face")
        case .touchID: result("touch")
        default: result(nil)
        }
      case "auth":
        guard can else {
          result(false)
          return
        }
        // No «enter passcode» fallback: the app's own PIN pad is right there.
        context.localizedFallbackTitle = ""
        let reason = call.arguments as? String ?? "PFinance"
        context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: reason) { ok, _ in
          DispatchQueue.main.async { result(ok) }
        }
      default:
        result(FlutterMethodNotImplemented)
      }
    }
    // The Home Screen widgets (lib/data/home_widgets_io.dart): the snapshot
    // goes into the App Group shared with ios/PFinanceWidgets, then iOS is
    // asked to draw the widgets again.
    let widgets = FlutterMethodChannel(
      name: "pfinance/widgets",
      binaryMessenger: engineBridge.applicationRegistrar.messenger()
    )
    widgets.setMethodCallHandler { call, result in
      switch call.method {
      case "update":
        if let json = call.arguments as? String,
          let shared = UserDefaults(suiteName: "group.com.northbeamapps.pfinance")
        {
          shared.set(json, forKey: "snapshot")
          WidgetCenter.shared.reloadAllTimelines()
        }
        result(nil)
      default:
        result(FlutterMethodNotImplemented)
      }
    }

    // The daily reminder to enter records (lib/data/reminder_io.dart). The
    // phone shows it by itself at the planned time, the app may be closed.
    let reminder = FlutterMethodChannel(
      name: "pfinance/reminder",
      binaryMessenger: engineBridge.applicationRegistrar.messenger()
    )
    reminder.setMethodCallHandler { call, result in
      let center = UNUserNotificationCenter.current()
      switch call.method {
      case "permission":
        center.requestAuthorization(options: [.alert, .sound]) { ok, _ in
          DispatchQueue.main.async { result(ok) }
        }
      case "plan":
        let args = call.arguments as? [String: Any] ?? [:]
        center.getPendingNotificationRequests { requests in
          // Each call replaces the whole plan.
          let old = requests.map { $0.identifier }.filter { $0.hasPrefix("pf-reminder") }
          center.removePendingNotificationRequests(withIdentifiers: old)
          let content = UNMutableNotificationContent()
          content.title = args["title"] as? String ?? "PFinance"
          content.body = args["body"] as? String ?? ""
          content.sound = .default
          if let times = args["times"] as? [NSNumber] {
            for time in times.prefix(60) {
              let date = Date(timeIntervalSince1970: time.doubleValue / 1000)
              let parts = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: date)
              let trigger = UNCalendarNotificationTrigger(dateMatching: parts, repeats: false)
              center.add(UNNotificationRequest(identifier: "pf-reminder-\(time.int64Value)", content: content, trigger: trigger))
            }
          } else if let minutes = args["minutes"] as? Int {
            var parts = DateComponents()
            parts.hour = minutes / 60
            parts.minute = minutes % 60
            let trigger = UNCalendarNotificationTrigger(dateMatching: parts, repeats: true)
            center.add(UNNotificationRequest(identifier: "pf-reminder-daily", content: content, trigger: trigger))
          }
          DispatchQueue.main.async { result(nil) }
        }
      default:
        result(FlutterMethodNotImplemented)
      }
    }
    // A little extra time when the app goes to the background, so that the
    // automatic backup copy is written to the end (lib/data/background_task_io.dart).
    let background = FlutterMethodChannel(
      name: "pfinance/background",
      binaryMessenger: engineBridge.applicationRegistrar.messenger()
    )
    background.setMethodCallHandler { call, result in
      switch call.method {
      case "begin":
        var task = UIBackgroundTaskIdentifier.invalid
        task = UIApplication.shared.beginBackgroundTask(withName: "PFinance backup") {
          // Time is up: let iOS suspend the app rather than end it.
          UIApplication.shared.endBackgroundTask(task)
        }
        result(task.rawValue)
      case "end":
        if let raw = call.arguments as? Int {
          let task = UIBackgroundTaskIdentifier(rawValue: raw)
          if task != .invalid { UIApplication.shared.endBackgroundTask(task) }
        }
        result(nil)
      default:
        result(FlutterMethodNotImplemented)
      }
    }
    // The icon on the home screen («Стиль → Іконка застосунку»): 0 is the
    // icon the app was built with, 1…5 are AppIcon1…AppIcon5 in Assets.
    let icon = FlutterMethodChannel(
      name: "pfinance/app_icon",
      binaryMessenger: engineBridge.applicationRegistrar.messenger()
    )
    icon.setMethodCallHandler { call, result in
      guard call.method == "set", let index = call.arguments as? Int else {
        result(FlutterMethodNotImplemented)
        return
      }
      let name: String? = index == 0 ? nil : "AppIcon\(index)"
      // iOS shows its «icon changed» window on every call: skip when nothing changes.
      guard UIApplication.shared.supportsAlternateIcons, UIApplication.shared.alternateIconName != name else {
        result(nil)
        return
      }
      UIApplication.shared.setAlternateIconName(name) { error in
        if let error = error {
          result(FlutterError(code: "icon", message: error.localizedDescription, details: nil))
        } else {
          result(nil)
        }
      }
    }
  }
}

/// Backup copies in a folder the person picked once in the «Файли» window
/// (usually in iCloud Drive). The app keeps a bookmark of the folder, so it
/// can read and write there later without asking again. See
/// lib/data/cloud_folder_io.dart for the other side of the channel.
final class CloudFolder: NSObject, UIDocumentPickerDelegate {
  static let shared = CloudFolder()

  private let bookmarkKey = "cloudFolderBookmark"
  private var pending: FlutterResult?

  func handle(_ call: FlutterMethodCall, _ result: @escaping FlutterResult) {
    let args = call.arguments as? [String: Any] ?? [:]
    switch call.method {
    case "pick":
      pick(result)
    case "forget":
      UserDefaults.standard.removeObject(forKey: bookmarkKey)
      result(nil)
    case "name":
      result(folder()?.lastPathComponent)
    case "list", "read", "write", "delete":
      // Files in iCloud may have to be downloaded first: never on the main thread.
      DispatchQueue.global(qos: .userInitiated).async {
        let out = self.work(call.method, args)
        DispatchQueue.main.async { result(out) }
      }
    default:
      result(FlutterMethodNotImplemented)
    }
  }

  // MARK: Choosing the folder

  private func pick(_ result: @escaping FlutterResult) {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let window = scenes.flatMap { $0.windows }.first { $0.isKeyWindow } ?? scenes.first?.windows.first
    guard var top = window?.rootViewController else {
      result(FlutterError(code: "no_window", message: "No window to show the folder picker", details: nil))
      return
    }
    while let next = top.presentedViewController { top = next }
    pending?(nil)
    pending = result
    let picker = UIDocumentPickerViewController(forOpeningContentTypes: [UTType.folder])
    picker.delegate = self
    top.present(picker, animated: true)
  }

  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
    let result = pending
    pending = nil
    guard let url = urls.first else {
      result?(nil)
      return
    }
    let scoped = url.startAccessingSecurityScopedResource()
    defer { if scoped { url.stopAccessingSecurityScopedResource() } }
    do {
      let data = try url.bookmarkData(options: [], includingResourceValuesForKeys: nil, relativeTo: nil)
      UserDefaults.standard.set(data, forKey: bookmarkKey)
      result?(url.lastPathComponent)
    } catch {
      result?(FlutterError(code: "bookmark", message: error.localizedDescription, details: nil))
    }
  }

  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
    pending?(nil)
    pending = nil
  }

  /// The chosen folder, nil when none was chosen or it no longer exists.
  private func folder() -> URL? {
    guard let data = UserDefaults.standard.data(forKey: bookmarkKey) else { return nil }
    var stale = false
    guard let url = try? URL(resolvingBookmarkData: data, options: [], relativeTo: nil, bookmarkDataIsStale: &stale) else {
      return nil
    }
    if stale {
      let scoped = url.startAccessingSecurityScopedResource()
      if let fresh = try? url.bookmarkData(options: [], includingResourceValuesForKeys: nil, relativeTo: nil) {
        UserDefaults.standard.set(fresh, forKey: bookmarkKey)
      }
      if scoped { url.stopAccessingSecurityScopedResource() }
    }
    return url
  }

  // MARK: Files

  private func work(_ method: String, _ args: [String: Any]) -> Any? {
    guard let dir = folder() else {
      return FlutterError(code: "no_folder", message: "The folder is not chosen or no longer exists", details: nil)
    }
    let scoped = dir.startAccessingSecurityScopedResource()
    defer { if scoped { dir.stopAccessingSecurityScopedResource() } }

    let name = (args["name"] as? String ?? "").replacingOccurrences(of: "/", with: "_")
    let file = dir.appendingPathComponent(name)
    let coordinator = NSFileCoordinator()
    var coordinationError: NSError?
    var out: Any?
    var failure: Error?

    switch method {
    case "list":
      coordinator.coordinate(readingItemAt: dir, options: [], error: &coordinationError) { url in
        do {
          let keys: [URLResourceKey] = [.contentModificationDateKey, .fileSizeKey]
          let items = try FileManager.default.contentsOfDirectory(at: url, includingPropertiesForKeys: keys, options: [])
          out = items.map { item -> [String: Any] in
            let values = try? item.resourceValues(forKeys: Set(keys))
            return [
              "name": CloudFolder.realName(item.lastPathComponent),
              "at": Int((values?.contentModificationDate ?? Date()).timeIntervalSince1970 * 1000),
              "size": values?.fileSize ?? 0,
            ]
          }
        } catch { failure = error }
      }
    case "read":
      // A copy that is only in iCloud is fetched to the phone first.
      try? FileManager.default.startDownloadingUbiquitousItem(at: file)
      coordinator.coordinate(readingItemAt: file, options: [], error: &coordinationError) { url in
        do { out = FlutterStandardTypedData(bytes: try Data(contentsOf: url)) } catch { failure = error }
      }
    case "write":
      guard let bytes = args["bytes"] as? FlutterStandardTypedData else {
        return FlutterError(code: "args", message: "No bytes", details: nil)
      }
      coordinator.coordinate(writingItemAt: file, options: .forReplacing, error: &coordinationError) { url in
        do {
          try bytes.data.write(to: url, options: .atomic)
          if let at = args["at"] as? NSNumber {
            let date = Date(timeIntervalSince1970: at.doubleValue / 1000)
            try? FileManager.default.setAttributes([.modificationDate: date], ofItemAtPath: url.path)
          }
        } catch { failure = error }
      }
    case "delete":
      coordinator.coordinate(writingItemAt: file, options: .forDeleting, error: &coordinationError) { url in
        do {
          if FileManager.default.fileExists(atPath: url.path) { try FileManager.default.removeItem(at: url) }
        } catch { failure = error }
      }
    default:
      break
    }

    if let error = failure ?? coordinationError {
      return FlutterError(code: "file", message: error.localizedDescription, details: nil)
    }
    return out
  }

  /// A file that is not downloaded yet may be listed as «.name.icloud».
  private static func realName(_ name: String) -> String {
    guard name.hasPrefix("."), name.hasSuffix(".icloud") else { return name }
    return String(name.dropFirst().dropLast(".icloud".count))
  }
}
