import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';
import 'package:iconly/iconly.dart';
import 'package:image_picker/image_picker.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/core/utils/ui.dart';
import 'package:ecommerce/shared/widgets/common.dart';
import 'package:ecommerce/features/requests/presentation/screens/requests_screen.dart';
import 'package:ecommerce/core/di/app_graph.dart';

/// Customer request: send photos of a product you need and describe it;
/// the store reviews it and accepts or rejects it.
class CreateRequestScreen extends StatefulWidget {
  const CreateRequestScreen({super.key});

  @override
  State<CreateRequestScreen> createState() => _CreateRequestScreenState();
}

class _CreateRequestScreenState extends State<CreateRequestScreen> {
  static const _maxImages = 8;
  static const _maxBytes = 2 * 1024 * 1024; // server limit per image

  final _form = GlobalKey<FormState>();
  final _description = TextEditingController();
  final _picker = ImagePicker();
  final List<XFile> _images = [];
  bool _sending = false;

  @override
  void dispose() {
    _description.dispose();
    super.dispose();
  }

  Future<void> _pick(ImageSource source) async {
    try {
      final remaining = _maxImages - _images.length;
      if (remaining <= 0) return;
      final picked = source == ImageSource.camera
          ? [?await _picker.pickImage(source: source, imageQuality: 75, maxWidth: 1600)]
          : await _picker.pickMultiImage(imageQuality: 75, maxWidth: 1600, limit: remaining > 1 ? remaining : null);
      final accepted = <XFile>[];
      for (final file in picked.take(remaining)) {
        if (await file.length() > _maxBytes) {
          if (mounted) UI.toast(context, '${file.name} is larger than 2MB', error: true);
          continue;
        }
        accepted.add(file);
      }
      if (mounted) setState(() => _images.addAll(accepted));
    } catch (e) {
      if (mounted) UI.toast(context, 'Could not open images: $e', error: true);
    }
  }

  void _chooseSource() {
    if (kIsWeb) {
      _pick(ImageSource.gallery);
      return;
    }
    showModalBottomSheet(
      context: context,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(IconlyLight.camera),
              title: const Text('Take a photo'),
              onTap: () {
                Navigator.pop(ctx);
                _pick(ImageSource.camera);
              },
            ),
            ListTile(
              leading: const Icon(IconlyLight.image),
              title: const Text('Choose from gallery'),
              onTap: () {
                Navigator.pop(ctx);
                _pick(ImageSource.gallery);
              },
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _submit() async {
    if (_images.isEmpty) {
      UI.toast(context, 'Add at least one photo', error: true);
      return;
    }
    if (!_form.currentState!.validate()) return;
    setState(() => _sending = true);
    try {
      await context.graph.requests.create(
        images: _images,
        description: _description.text.trim(),
      );
      if (!mounted) return;
      UI.toast(context, 'Request sent. We will get back to you soon.');
      Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const RequestsScreen()));
    } catch (e) {
      if (mounted) UI.toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => _sending = false);
  }

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Scaffold(
      appBar: AppBar(
        leading:IconButton(onPressed: () => Navigator.of(context).maybePop(), icon: Icon(Icons.arrow_back_ios_new_rounded,size: 18,color: AppColors.primary,),),
        title: const Text('Create request',style: TextStyle(color: AppColors.primary,fontFamily: AppFonts.family,fontSize: 18,fontWeight: AppFonts.body),),
        actions: [
          TextButton.icon(
            onPressed: () => UI.push(context, const RequestsScreen()),
            icon: const Icon(IconlyLight.paper, size: 18,color: Colors.black,),
            label: const Text('My requests',style: TextStyle(color: Colors.black,fontFamily: AppFonts.family,fontSize: 14,fontWeight: AppFonts.body),),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: MaxWidth(
        maxWidth: 720,
        child: Form(
          key: _form,
          child: ListView(
            padding: EdgeInsets.all(pad),
            children: [
              Container(
                padding: const EdgeInsets.all(14),
                child: Text('Have Something in Mind? Were Here to Help!Looking for a medicine, healthcare product, or a specific service? Simply upload a photo of the product or item youre looking for, add a short description, and submit your request.Our team will review your request and get back to you as quickly as possible with the information and assistance you need.Its simple: Upload a Photo · Add Details · Submit Your Request Were always happy to help you find what you need!',
                textAlign: TextAlign.justify,
                style: TextStyle( fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14,fontWeight: FontWeight.w300, color: Colors.grey),),
              ),
              const SizedBox(height: 20),
              Text('Photos (${_images.length}/$_maxImages)', style: const TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, fontWeight: FontWeight.w500)),
              const SizedBox(height: 10),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  for (var i = 0; i < _images.length; i++)
                    Stack(
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(14),
                          child: _Thumb(file: _images[i]),
                        ),
                        Positioned(
                          right: 4,
                          top: 4,
                          child: InkWell(
                            onTap: () => setState(() => _images.removeAt(i)),
                            child: const CircleAvatar(
                              radius: 12,
                              backgroundColor: AppColors.error,
                              child: Icon(Icons.close_rounded, size: 14, color: AppColors.white),
                            ),
                          ),
                        ),
                      ],
                    ),
                  if (_images.length < _maxImages)
                    InkWell(
                      onTap: _chooseSource,
                      borderRadius: BorderRadius.circular(14),
                      child: Container(
                        width: 96,
                        height: 96,
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: AppColors.primary, width: 1.4),
                          color: AppColors.primaryLight,
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(IconlyLight.camera, color: AppColors.primary),
                            const SizedBox(height: 6),
                            Text('Add photo', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: AppColors.primary, fontSize: 12)),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 6),
              Text('Up to $_maxImages images, 2MB each.', style: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, color: muted, fontSize: 12)),
              const SizedBox(height: 20),
              TextFormField(
                controller: _description,
                maxLines: 4,
                maxLength: 5000,
                decoration: const InputDecoration(
                  labelText: 'Description',
                  hintText: 'Product name, size, quantity, brand...',
                  alignLabelWithHint: true,
                ),
                validator: (v) => (v == null || v.trim().length < 3) ? 'Describe what you need (at least 3 characters)' : null,
              ),
              const SizedBox(height: 16),
              AppButton(label: 'Send request', icon: IconlyLight.send, loading: _sending, loadingLabel: 'Uploading...', onPressed: _submit),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }
}

/// Picked image preview that works on mobile, desktop and web.
class _Thumb extends StatelessWidget {
  const _Thumb({required this.file});
  final XFile file;

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Uint8List>(
      future: file.readAsBytes(),
      builder: (_, snap) => snap.hasData
          ? Image.memory(snap.data!, width: 96, height: 96, fit: BoxFit.cover)
          : const AppImage(null, width: 96, height: 96),
    );
  }
}
