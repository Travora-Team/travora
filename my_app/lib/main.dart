import 'package:flutter/material.dart';

import 'app/travora_app.dart';
import 'core/services/travora_auth_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await TravoraAuthService.restoreSession();
  runApp(const TravoraApp());
}
