import 'package:flutter/material.dart';
import 'package:my_app/core/core.dart';
import 'package:my_app/features/auth/travora_auth_screen.dart';

class RegisterScreen extends StatelessWidget {
  final Future<TravoraRegisterResult> Function({
    required String fullName,
    required String email,
    required String password,
    String? phoneNumber,
  })? onRegisterOverride;
  final VoidCallback? onLogoTapOverride;

  const RegisterScreen({
    super.key,
    this.onRegisterOverride,
    this.onLogoTapOverride,
  });

  @override
  Widget build(BuildContext context) {
    return TravoraAuthScreen(
      initialMode: TravoraAuthMode.register,
      onRegisterOverride: onRegisterOverride,
      onLogoTapOverride: onLogoTapOverride,
    );
  }
}
