import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';
import 'package:provider/provider.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/core/utils/validators.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/shared/widgets/shimmers.dart';
import 'package:ecommerce/features/auth/presentation/view_models/auth_provider.dart';
import 'package:ecommerce/features/checkout/data/models/address.dart';
import 'package:ecommerce/core/di/app_graph.dart';

class AddressesScreen extends StatefulWidget {
  const AddressesScreen({super.key});

  @override
  State<AddressesScreen> createState() => _AddressesScreenState();
}

class _AddressesScreenState extends State<AddressesScreen> {
  List<Address> _items = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool force = false}) async {
    if (_items.isEmpty) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }
    try {
      final list = await context.graph.addresses.list();
      if (mounted) setState(() => _items = list);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    }
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _edit([Address? address]) async {
    final saved = await UI.push<Address>(context, AddressFormScreen(address: address));
    if (saved != null) _load();
  }

  Future<void> _delete(Address address) async {
    final ok = await UI.confirm(context,
        title: 'Delete address', message: 'Delete "${address.name}"?', confirmText: 'Delete', destructive: true);
    if (!ok || !mounted) return;
    final addresses = context.graph.addresses;
    try {
      await addresses.delete(address.id);
      _load();
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    return Scaffold(
      appBar: AppBar(title: const Text('My addresses')),
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'add-address',
        onPressed: () => _edit(),
        icon: const Icon(IconlyLight.plus),
        label: const Text('Add address'),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      ),
      body: _loading
          ? const ListShimmer(count: 3, leadingSize: 44, itemHeight: 80)
          : _error != null
              ? ErrorState(message: _error!, onRetry: () => _load(force: true))
              : ShimmerPull(
                  onRefresh: () => _load(force: true),
                  shimmer: const ListShimmer(count: 3, leadingSize: 44, itemHeight: 80),
                  child: _items.isEmpty
                      ? ListView(
                          physics: const AlwaysScrollableScrollPhysics(),
                          children: [
                            SizedBox(
                              height: MediaQuery.sizeOf(context).height * 0.55,
                              child: const EmptyState(
                                icon: IconlyLight.location,
                                title: 'No addresses yet',
                                message: 'Add an address to receive your orders.',
                              ),
                            ),
                          ],
                        )
                      : MaxWidth(
                      maxWidth: 760,
                      child: ListView.separated(
                        physics: const AlwaysScrollableScrollPhysics(),
                        padding: EdgeInsets.fromLTRB(pad, pad, pad, 100),
                        itemCount: _items.length,
                        separatorBuilder: (_, _) => const SizedBox(height: 10),
                        itemBuilder: (_, i) {
                          final a = _items[i];
                          return SurfaceCard(
                            onTap: () => _edit(a),
                            child: Row(
                              children: [
                                CircleAvatar(
                                  backgroundColor: AppColors.primaryLight,
                                  child: Icon(IconlyLight.location, color: AppColors.primary),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(children: [
                                        Flexible(child: Text(a.name, style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w600))),
                                        if (a.isDefault) ...[const SizedBox(width: 8), const StatusChip('accept', label: 'Default')],
                                      ]),
                                      const SizedBox(height: 4),
                                      Text(a.fullAddress),
                                      Text(a.phone, style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: Theme.of(context).colorScheme.onSurfaceVariant)),
                                    ],
                                  ),
                                ),
                                IconButton(
                                  onPressed: () => _delete(a),
                                  icon: const Icon(IconlyLight.delete, color: AppColors.error),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
                    ),
                ),
    );
  }
}

/// Create or edit an address. Pops with the saved [Address].
class AddressFormScreen extends StatefulWidget {
  const AddressFormScreen({super.key, this.address});
  final Address? address;

  @override
  State<AddressFormScreen> createState() => _AddressFormScreenState();
}

class _AddressFormScreenState extends State<AddressFormScreen> {
  final _form = GlobalKey<FormState>();
  late final _name = TextEditingController(text: widget.address?.name ?? '');
  late final _city = TextEditingController(text: widget.address?.city ?? '');
  late final _district = TextEditingController(text: widget.address?.district ?? '');
  late final _street = TextEditingController(text: widget.address?.street ?? '');
  late final _phone = TextEditingController(text: widget.address?.phone ?? '');
  late bool _isDefault = widget.address?.isDefault ?? false;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    if (widget.address != null) return;
    final user = context.read<AuthProvider>().user;
    if (_name.text.isEmpty) _name.text = user?.fullName ?? '';
    if (_phone.text.isEmpty) _phone.text = user?.phone ?? '';
  }

  @override
  void dispose() {
    for (final c in [_name, _city, _district, _street, _phone]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _save() async {
    if (!_form.currentState!.validate()) return;
    setState(() => _saving = true);
    try {
      final saved = await context.graph.addresses.save(
        id: widget.address?.id,
        name: _name.text.trim(),
        city: _city.text.trim(),
        district: _district.text.trim(),
        street: _street.text.trim(),
        phone: _phone.text.trim(),
        isDefault: _isDefault,
      );
      if (mounted) Navigator.pop(context, saved);
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => _saving = false);
  }

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    return Scaffold(
      appBar: AppBar(title: Text(widget.address == null ? 'New address' : 'Edit address')),
      body: MaxWidth(
        maxWidth: 600,
        child: Form(
          key: _form,
          child: ListView(
            padding: EdgeInsets.all(pad),
            children: [
              TextFormField(
                controller: _name,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(labelText: 'Full name', hintText: 'Your name'),
                validator: (v) => Validators.minLength(v, 2, 'Name'),
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _city,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(labelText: 'City (optional)'),
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _district,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(labelText: 'District'),
                validator: (v) => Validators.minLength(v, 2, 'District'),
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _street,
                textCapitalization: TextCapitalization.sentences,
                decoration: const InputDecoration(labelText: 'Street / landmark'),
                validator: (v) => Validators.minLength(v, 2, 'Street'),
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _phone,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(labelText: 'Phone'),
                validator: Validators.phone,
              ),
              const SizedBox(height: 8),
              SwitchListTile(
                value: _isDefault,
                onChanged: (v) => setState(() => _isDefault = v),
                title: const Text('Use as default address'),
                contentPadding: EdgeInsets.zero,
              ),
              const SizedBox(height: 16),
              AppButton(label: 'Save address', loading: _saving, loadingLabel: 'Saving...', onPressed: _save),
            ],
          ),
        ),
      ),
    );
  }
}
