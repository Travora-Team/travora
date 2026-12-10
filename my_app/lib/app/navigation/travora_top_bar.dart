import 'package:flutter/material.dart';

import 'package:my_app/core/core.dart';

class TravoraTopBar extends StatelessWidget implements PreferredSizeWidget {
  final bool canGoBack;

  final VoidCallback onBack;
  final VoidCallback onHome;
  final VoidCallback onSearch;
  final VoidCallback onNotifications;
  final VoidCallback onAccount;

  const TravoraTopBar({
    super.key,
    required this.canGoBack,
    required this.onBack,
    required this.onHome,
    required this.onSearch,
    required this.onNotifications,
    required this.onAccount,
  });

  static const double _height = 68;

  @override
  Size get preferredSize => const Size.fromHeight(_height);

  @override
  Widget build(BuildContext context) {
    return AppBar(
      toolbarHeight: _height,
      automaticallyImplyLeading: false,
      leadingWidth: canGoBack ? 48 : 0,
      leading: canGoBack
          ? IconButton(
              tooltip: 'رجوع',
              onPressed: onBack,
              icon: const BackButtonIcon(),
              color: navy,
              iconSize: 21,
            )
          : null,
      backgroundColor: whiteCard,
      surfaceTintColor: Colors.transparent,
      shadowColor: Colors.transparent,
      elevation: 0,
      scrolledUnderElevation: 0,
      titleSpacing: canGoBack ? 0 : 16,
      centerTitle: false,
      title: InkWell(
        onTap: onHome,
        borderRadius: BorderRadius.circular(12),
        child: const Padding(
          padding: EdgeInsets.symmetric(vertical: 4, horizontal: 2),
          child: TravoraBrandLogo(compact: true),
        ),
      ),
      actions: [
        _TopBarAction(
          tooltip: 'البحث',
          icon: Icons.search_rounded,
          onTap: onSearch,
        ),
        ValueListenableBuilder<List<TravoraNotification>>(
          valueListenable: TravoraNotifications.items,
          builder: (_, notifs, __) {
            final hasUnread = notifs.any((n) => !n.isRead);
            return _TopBarAction(
              tooltip: 'الإشعارات',
              icon: Icons.notifications_none_rounded,
              showBadge: hasUnread,
              onTap: onNotifications,
            );
          },
        ),
        _TopBarAction(
          tooltip: 'حسابي',
          icon: Icons.person_outline_rounded,
          onTap: onAccount,
        ),
        const SizedBox(width: 10),
      ],
    );
  }
}

class _TopBarAction extends StatelessWidget {
  final String tooltip;
  final IconData icon;
  final VoidCallback onTap;
  final bool showBadge;

  const _TopBarAction({
    required this.tooltip,
    required this.icon,
    required this.onTap,
    this.showBadge = false,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsetsDirectional.only(end: 6),
      child: Tooltip(
        message: tooltip,
        child: Material(
          color: lightBlueBg,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(13),
            side: const BorderSide(
              color: lightBorder,
              width: 0.7,
            ),
          ),
          child: InkWell(
            onTap: onTap,
            borderRadius: BorderRadius.circular(13),
            child: SizedBox(
              width: 40,
              height: 40,
              child: Stack(
                alignment: Alignment.center,
                children: [
                  Icon(
                    icon,
                    color: navy,
                    size: 21,
                  ),
                  if (showBadge)
                    Positioned(
                      top: 8,
                      right: 8,
                      child: Container(
                        width: 8,
                        height: 8,
                        decoration: const BoxDecoration(
                          color: Color(0xFFEF3A43),
                          shape: BoxShape.circle,
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
