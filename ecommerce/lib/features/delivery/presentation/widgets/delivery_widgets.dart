import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/formatters.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/features/delivery/data/models/delivery_assignment.dart';

class DeliveryCard extends StatelessWidget {
  const DeliveryCard({super.key, required this.assignment, required this.onTap});
  final DeliveryAssignment assignment;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final a = assignment;
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    final color = AppColors.forStatus(a.status);
    return SurfaceCard(
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(12)),
                child: Icon(IconlyLight.send, color: color),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(a.orderNumber, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w700)),
                    Text('Assigned ${Fmt.timeAgo(a.assignedAt)}', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: muted, fontSize: 12)),
                  ],
                ),
              ),
              StatusChip(a.status),
            ],
          ),
          const SizedBox(height: 12),
          _line(IconlyLight.profile, a.contactName),
          if (a.contactPhone != null) _line(IconlyLight.call, a.contactPhone!),
          if (a.deliveryAddress != null) _line(IconlyLight.location, a.deliveryAddress!),
          const Divider(height: 20),
          Row(
            children: [
              Text('Order total', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: muted)),
              const Spacer(),
              Text(Fmt.money(a.orderTotal), style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.primary)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _line(IconData icon, String text) => Padding(
        padding: const EdgeInsets.only(bottom: 4),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, size: 16),
            const SizedBox(width: 8),
            Expanded(child: Text(text, maxLines: 2, overflow: TextOverflow.ellipsis)),
          ],
        ),
      );
}
