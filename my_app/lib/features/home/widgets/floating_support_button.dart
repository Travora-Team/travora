import 'package:flutter/material.dart';
import 'package:my_app/features/home/widgets/home_header.dart';

class FloatingSupportButton extends StatefulWidget {
  final VoidCallback onTap;

  const FloatingSupportButton({super.key, required this.onTap});

  @override
  State<FloatingSupportButton> createState() => _FloatingSupportButtonState();
}

class _FloatingSupportButtonState extends State<FloatingSupportButton>
    with SingleTickerProviderStateMixin {
  late final AnimationController _entryController;
  late final Animation<double> _scaleAnim;

  @override
  void initState() {
    super.initState();
    _entryController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 450),
    );
    _scaleAnim = CurvedAnimation(
      parent: _entryController,
      curve: Curves.easeOutBack,
    );
    _entryController.forward();
  }

  @override
  void dispose() {
    _entryController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final button = Tooltip(
      message: 'الدعم والمساعدة',
      child: Container(
        width: 54,
        height: 54,
        decoration: const BoxDecoration(
          shape: BoxShape.circle,
          gradient: LinearGradient(
            begin: Alignment.topRight,
            end: Alignment.bottomLeft,
            colors: [
              TravoraHomeColors.skyBlue,
              TravoraHomeColors.primaryBlue,
            ],
          ),
          boxShadow: [
            BoxShadow(
              color: Color(0x4D0868D7),
              blurRadius: 16,
              offset: Offset(0, 6),
            ),
          ],
        ),
        child: Material(
          color: Colors.transparent,
          shape: const CircleBorder(),
          child: InkWell(
            onTap: widget.onTap,
            customBorder: const CircleBorder(),
            child: const Icon(
              Icons.headset_mic_rounded,
              color: Colors.white,
              size: 25,
            ),
          ),
        ),
      ),
    );

    if (reduceMotion) return button;
    return ScaleTransition(scale: _scaleAnim, child: button);
  }
}
