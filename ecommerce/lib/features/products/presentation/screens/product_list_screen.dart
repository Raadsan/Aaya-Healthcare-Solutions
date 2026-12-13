import 'package:flutter/material.dart';
import 'package:ecommerce/core/theme/fonts.dart';

import 'package:ecommerce/core/theme/app_colors.dart';
import 'package:ecommerce/core/utils/responsive.dart';
import 'package:ecommerce/features/products/presentation/widgets/product_browser.dart';
import 'package:ecommerce/features/categories/data/models/category.dart';

/// "See all" list for a home section or a category.
class ProductListScreen extends StatefulWidget {
  const ProductListScreen({
    super.key,
    required this.title,
    this.featured,
    this.onSale,
    this.sort,
    this.categoryId,
    this.category,
    this.search,
  });

  final String title;
  final bool? featured;
  final bool? onSale;
  final String? sort;
  final int? categoryId;
  final Category? category;
  final String? search;

  @override
  State<ProductListScreen> createState() => _ProductListScreenState();
}

class _ProductListScreenState extends State<ProductListScreen> {
  late ProductQuery _query = ProductQuery(
    featured: widget.featured,
    onSale: widget.onSale,
    sort: widget.sort ?? 'newest',
    categoryId: widget.categoryId,
    search: widget.search,
  );

  @override
  Widget build(BuildContext context) {
    final pad = Responsive.horizontalPadding(context);
    final subs = widget.category?.subcategories ?? const <Subcategory>[];
    return Scaffold(
      appBar: AppBar(
        leading:IconButton(onPressed: () => Navigator.of(context).maybePop(), icon: Icon(Icons.arrow_back_ios_new_rounded,size: 18,color: AppColors.primary,),),
        title: Text(widget.title,style: TextStyle(color: AppColors.primary,fontFamily: AppFonts.family,fontSize: 18,fontWeight: AppFonts.body),),
        
      ),
      body: MaxWidth(
        child: ProductBrowser(
          query: _query,
          header: [
            if (subs.isNotEmpty)
              SliverToBoxAdapter(
                child: SizedBox(
                  height: 48,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    padding: EdgeInsets.fromLTRB(pad, 4, pad, 4),
                    children: [
                      _chip('All', _query.subcategoryId == null,
                          () => setState(() => _query = _query.copyWith(clearSubcategory: true))),
                      for (final s in subs)
                        _chip(s.name, _query.subcategoryId == s.id,
                            () => setState(() => _query = _query.copyWith(subcategoryId: s.id))),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _chip(String label, bool selected, VoidCallback onTap) => Padding(
        padding: const EdgeInsets.only(right: 8),
        child: ChoiceChip(
          label: Text(label),
          selected: selected,
          showCheckmark: false,
          onSelected: (_) => onTap(),
          labelStyle: TextStyle(fontFamily: AppFonts.family, fontStyle: FontStyle.normal, fontSize: 14, color: selected ? AppColors.onPrimary : null),
        ),
      );
}
