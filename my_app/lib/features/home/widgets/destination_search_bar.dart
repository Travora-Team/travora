import 'package:flutter/material.dart';
import 'package:my_app/features/home/widgets/home_header.dart';

class DestinationSearchBar extends StatelessWidget {
  final VoidCallback onSearchTap;
  final VoidCallback onFilterTap;

  const DestinationSearchBar({
    super.key,
    required this.onSearchTap,
    required this.onFilterTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 54,
      decoration: BoxDecoration(
        color: TravoraHomeColors.surface,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: TravoraHomeColors.border, width: 1.1),
        boxShadow: const [
          BoxShadow(
            color: Color(0x18082F70),
            blurRadius: 24,
            offset: Offset(0, 10),
          ),
        ],
      ),
      child: Row(
        children: [
          Expanded(
            child: InkWell(
              onTap: onSearchTap,
              borderRadius: const BorderRadius.horizontal(
                right: Radius.circular(28),
              ),
              child: const Padding(
                padding: EdgeInsets.symmetric(horizontal: 18),
                child: Row(
                  children: [
                    Icon(
                      Icons.search_rounded,
                      color: TravoraHomeColors.deepNavy,
                      size: 22,
                    ),
                    SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'ابحث عن وجهتك القادمة...',
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: TravoraHomeColors.mutedText,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.only(left: 6),
            child: IconButton(
              tooltip: 'تصفية النتائج',
              onPressed: onFilterTap,
              icon: const Icon(
                Icons.tune_rounded,
                color: TravoraHomeColors.deepNavy,
                size: 21,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
