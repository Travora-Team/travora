import 'package:flutter/material.dart';
import 'package:my_app/features/auth/travora_auth_screen.dart';

class LoginScreen extends StatelessWidget {
  final Future<void> Function({
    required String email,
    required String password,
    required bool rememberMe,
  })? onLoginOverride;
  final VoidCallback? onLogoTapOverride;

  const LoginScreen({
    super.key,
    this.onLoginOverride,
    this.onLogoTapOverride,
  });

  @override
  Widget build(BuildContext context) {
    return TravoraAuthScreen(
      initialMode: TravoraAuthMode.login,
      onLoginOverride: onLoginOverride,
      onLogoTapOverride: onLogoTapOverride,
    );
  }
}
