import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:flutter/services.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/features/profile/presentation/view_models/app_provider.dart';
import 'package:ecommerce/shared/widgets/common.dart';

/// FAQs plus the store's contact details from the server settings.
class HelpCenterScreen extends StatelessWidget {
  const HelpCenterScreen({super.key, this.forDelivery = false});
  final bool forDelivery;

  static const _customerFaq = [
    ('How do I place an order?', 'Add products to your cart, open the Cart tab and tap Checkout. Choose a delivery address and place the order.'),
    ('How can I pay?', 'Pay with mobile money (Waafi, EVC Plus or e-Dahab) right after checkout or from the order page, or pay cash on delivery.'),
    ('Can I cancel an order?', 'Yes, while the order is still Pending. Open the order and tap Cancel order.'),
    ("What if I can't find a product?", 'Tap the + button at the bottom right and send us photos and a description. We will reply to your request.'),
    ('How do I track my delivery?', 'Open Orders and tap your order to see its status and driver details.'),
    ('How do I reset my password?', 'On the sign-in screen tap "Forgot password?" and follow the code sent to your email.'),
  ];

  static const _deliveryFaq = [
    ('Where are my deliveries?', 'The Deliveries tab lists every order assigned to you. Use the tabs to filter by status.'),
    ('How do I update a delivery?', 'Open a delivery and use the buttons: Picked up → On the way → Delivered. Mark it Failed with a reason if it cannot be delivered.'),
    ('The customer is not answering', 'Add a note to the delivery and contact the store using the numbers below.'),
  ];

  void _copy(BuildContext context, String value) {
    Clipboard.setData(ClipboardData(text: value));
    UI.toast(context, 'Copied: $value');
  }

  @override
  Widget build(BuildContext context) {
    final settings = context.watch<AppProvider>().settings;
    final pad = Responsive.horizontalPadding(context);
    final faq = forDelivery ? _deliveryFaq : _customerFaq;
    return Scaffold(
      appBar: AppBar(title: const Text('Help center')),
      body: MaxWidth(
        maxWidth: 800,
        child: ListView(
          padding: EdgeInsets.all(pad),
          children: [
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(20),
                gradient: LinearGradient(colors: [AppColors.primary, AppColors.primary.withValues(alpha: 0.75)]),
              ),
              child: Row(
                children: [
                  Icon(IconlyBold.chat, color: AppColors.onPrimary, size: 40),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('How can we help?',
                            style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: AppColors.onPrimary, fontWeight: FontWeight.w700, fontSize: 18)),
                        const SizedBox(height: 4),
                        Text('Find answers below or contact ${AppColors.companyName}.',
                            style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: AppColors.onPrimary.withValues(alpha: 0.9))),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),
            const SectionHeader(title: 'Frequently asked questions'),
            const SizedBox(height: 8),
            SurfaceCard(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  for (final (q, a) in faq)
                    ExpansionTile(
                      shape: const Border(),
                      title: Text(q, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w600)),
                      childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                      expandedAlignment: Alignment.centerLeft,
                      children: [Text(a, style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: Theme.of(context).colorScheme.onSurfaceVariant))],
                    ),
                ],
              ),
            ),
            const SizedBox(height: 20),
            const SectionHeader(title: 'Contact us'),
            const SizedBox(height: 8),
            SurfaceCard(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  for (final p in settings?.phones ?? const <({String label, String number})>[])
                    ListTile(
                      leading: Icon(IconlyLight.call, color: AppColors.primary),
                      title: Text(p.number),
                      subtitle: p.label.isEmpty ? null : Text(p.label),
                      trailing: const Icon(Icons.copy_rounded, size: 18),
                      onTap: () => _copy(context, p.number),
                    ),
                  if (settings?.email != null)
                    ListTile(
                      leading: Icon(IconlyLight.message, color: AppColors.primary),
                      title: Text(settings!.email!),
                      subtitle: const Text('Email'),
                      trailing: const Icon(Icons.copy_rounded, size: 18),
                      onTap: () => _copy(context, settings.email!),
                    ),
                  if (settings?.address != null)
                    ListTile(
                      leading: Icon(IconlyLight.location, color: AppColors.primary),
                      title: Text(settings!.address!),
                      subtitle: const Text('Address'),
                    ),
                  if (settings == null)
                    const ListTile(title: Text('Contact details are not available right now.')),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
