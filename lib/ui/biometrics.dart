// Face ID / Touch ID instead of typing the PIN, and the tap feedback of
// buttons. Both exist only in the iPhone/iPad app.
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/services.dart' show HapticFeedback;

import 'biometrics_io.dart' if (dart.library.js_interop) 'biometrics_web.dart' as impl;

/// 'face', 'touch' or null when the device has neither (or it is not set up).
Future<String?> biometricKind() => impl.kind();

/// Shows the system Face ID / Touch ID window; true when the person passed.
Future<bool> biometricAuth(String reason) => impl.auth(reason);

/// The name iOS uses for [kind].
String biometricName(String kind) => kind == 'touch' ? 'Touch ID' : 'Face ID';

/// «Стиль → Вібровідгук»; set from the saved settings when the app starts.
bool hapticsOn = true;

/// A light tick under the finger for a key or a switch.
void tapFeedback() {
  if (!kIsWeb && hapticsOn) HapticFeedback.selectionClick();
}

/// A slightly stronger one: a record was saved.
void doneFeedback() {
  if (!kIsWeb && hapticsOn) HapticFeedback.lightImpact();
}
