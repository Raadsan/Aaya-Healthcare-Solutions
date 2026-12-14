"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  DollarSign,
  Package,
  Percent,
  Sparkles,
  Tag,
  Truck,
  UserCheck,
  Users,
} from "lucide-react";

import { apiErrorMessage } from "@/api/errors";
import { getData } from "@/api/http";
import { useBranding } from "@/components/brand/branding";
import { DataTable, PageHeading } from "@/components/data/data-table";
import { useAccess } from "@/components/shell/app-state";
import { count, money } from "@/lib/format";

function ChartCard({
  title,
  data,
  dataKey,
  nameKey,
  color,
}: {
  title: string;
  data: Array<Record<string, unknown>>;
  dataKey: string;
  nameKey: string;
  color?: string;
}) {
  const { branding } = useBranding();
  const barColor = color || branding?.primaryColor || "#0284c7";

  return (
    <article className="rounded-2xl border bg-card p-5 shadow-xs">
      <h2 className="mb-4 text-base font-bold font-heading text-foreground">{title}</h2>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.15} />
            <XAxis dataKey={nameKey} tickLine={false} axisLine={false} fontSize={12} />
            <YAxis tickLine={false} axisLine={false} width={40} fontSize={12} />
            <Tooltip
              contentStyle={{ borderRadius: "0.75rem", border: "1px solid rgba(0,0,0,0.1)" }}
            />
            <Bar dataKey={dataKey} fill={barColor} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}

export function ReportsScreen({ kind = "overview" }: { kind?: string }) {
  const { branding } = useBranding();
  const primaryColor = branding?.primaryColor || "#0284c7";
  const secondaryColor =
    branding?.secondaryColor && branding.secondaryColor.toLowerCase() !== "#f4f4f5"
      ? branding.secondaryColor
      : primaryColor;

  const users = useAccess("reports", "reports-users");
  const customers = useAccess("reports", "reports-customers");
  const products = useAccess("reports", "reports-products");
  const deliveries = useAccess("reports", "reports-deliveries");
  const discounts = useAccess("reports", "reports-discounts");
  const allowed =
    kind === "users"
      ? users.canView
      : kind === "customers"
      ? customers.canView
      : kind === "products"
      ? products.canView
      : kind === "deliveries"
      ? deliveries.canView
      : kind === "discounts"
      ? discounts.canView
      : users.canView || customers.canView || products.canView || deliveries.canView || discounts.canView;

  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const path =
      kind === "users"
        ? "/reports/users"
        : kind === "customers"
        ? "/reports/customers"
        : kind === "products"
        ? "/reports/products"
        : kind === "deliveries"
        ? "/reports/deliveries"
        : kind === "discounts"
        ? "/reports/discounts"
        : null;
    if (!path || !allowed) return;
    getData<Record<string, unknown>>(path)
      .then(setData)
      .catch((caught) => setError(apiErrorMessage(caught)));
  }, [allowed, kind]);

  const reportTabs = [
    { label: "Overview", href: "/ecommerce/reports", key: "overview", show: allowed },
    { label: "Discounts & Promos", href: "/ecommerce/reports/discounts", key: "discounts", icon: Percent, show: discounts.canView },
    { label: "Products", href: "/ecommerce/reports/products", key: "products", icon: Package, show: products.canView },
    { label: "Customers", href: "/ecommerce/reports/customers", key: "customers", icon: Users, show: customers.canView },
    { label: "Users", href: "/ecommerce/reports/users", key: "users", icon: UserCheck, show: users.canView },
    { label: "Deliveries", href: "/ecommerce/reports/deliveries", key: "deliveries", icon: Truck, show: deliveries.canView },
  ].filter((tab) => tab.show);

  if (!allowed) return <p className="text-sm text-muted-foreground">You do not have access to this report.</p>;

  return (
    <div className="space-y-6 pb-12">
      {/* Report Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b pb-2">
        {reportTabs.map((tab) => {
          const isActive = kind === tab.key;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {tab.icon ? <tab.icon className="size-3.5" /> : null}
              {tab.label}
            </Link>
          );
        })}
      </div>

      {kind === "overview" && (
        <section className="space-y-6">
          <PageHeading
            title="Reports & Analytics"
            description="Select a report category above or from the cards below to view live data and performance metrics."
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link
              href="/reports/discounts"
              className="group rounded-2xl border bg-card p-6 shadow-xs transition-all hover:border-primary/50 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Percent className="size-6" />
                </div>
                <span className="text-xs font-bold text-primary group-hover:underline">View Report &rarr;</span>
              </div>
              <h3 className="mt-4 text-lg font-bold font-heading text-foreground">Discount & Promotion Report</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Total product discounts, coupons used, top customer savings, and most discounted products.
              </p>
            </Link>

            <Link
              href="/reports/products"
              className="group rounded-2xl border bg-card p-6 shadow-xs transition-all hover:border-primary/50 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
                  <Package className="size-6" />
                </div>
                <span className="text-xs font-bold text-primary group-hover:underline">View Report &rarr;</span>
              </div>
              <h3 className="mt-4 text-lg font-bold font-heading text-foreground">Product Sales Report</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Revenue by product, volume trends, and top performing product categories.
              </p>
            </Link>

            <Link
              href="/reports/customers"
              className="group rounded-2xl border bg-card p-6 shadow-xs transition-all hover:border-primary/50 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex size-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600">
                  <Users className="size-6" />
                </div>
                <span className="text-xs font-bold text-primary group-hover:underline">View Report &rarr;</span>
              </div>
              <h3 className="mt-4 text-lg font-bold font-heading text-foreground">Customer Insights</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Customer spending behavior, repeat purchase frequency, and lifetime revenue rankings.
              </p>
            </Link>
          </div>
        </section>
      )}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {!data && kind !== "overview" ? <p className="text-sm text-muted-foreground animate-pulse">Loading report data...</p> : null}

      {/* 1. DISCOUNT & PROMOTION REPORT */}
      {kind === "discounts" && data && (
        <section className="space-y-6">
          <PageHeading
            title="Discount & Promotion Report"
            description={`Total discount saved: ${money(Number(data.totalDiscountSaved || 0))} across ${count(Number(data.totalCustomersWithDiscount || 0))} customers`}
          />

          {/* 4 Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border bg-card p-5 shadow-xs">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Product Discounts
              </span>
              <p className="mt-2 text-2xl font-bold font-heading text-foreground">
                {count(Number(data.totalProductDiscounts || 0))}
              </p>
              <p className="mt-1 text-xs font-medium text-emerald-600">
                {count(Number(data.activeProductDiscounts || 0))} currently active
              </p>
            </div>

            <div className="rounded-2xl border bg-card p-5 shadow-xs">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Coupons & Vouchers
              </span>
              <p className="mt-2 text-2xl font-bold font-heading text-foreground">
                {count(Number(data.totalCoupons || 0))}
              </p>
              <p className="mt-1 text-xs font-medium text-primary">
                {count(Number(data.usedCoupons || 0))} redeemed & expired
              </p>
            </div>

            <div className="rounded-2xl border bg-card p-5 shadow-xs">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Saved by Buyers
              </span>
              <p className="mt-2 text-2xl font-bold font-heading text-emerald-600">
                {money(Number(data.totalDiscountSaved || 0))}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Gross customer discount value</p>
            </div>

            <div className="rounded-2xl border bg-card p-5 shadow-xs">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Customers with Discount
              </span>
              <p className="mt-2 text-2xl font-bold font-heading text-foreground">
                {count(Number(data.totalCustomersWithDiscount || 0))}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Unique redeemed buyers</p>
            </div>
          </div>

          {/* Spotlights: Top Customer & Top Product */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Top Customer Spotlight */}
            <div className="rounded-2xl border bg-card p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold font-heading text-foreground">
                  Top Customer by Discount Benefit
                </h3>
                <Sparkles className="size-5 text-primary" />
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Customer who has benefited the most from discounts
              </p>
              {data.topCustomer ? (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-1.5">
                  <p className="text-lg font-bold text-foreground">
                    {(data.topCustomer as any).customer?.name || "Customer"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {(data.topCustomer as any).customer?.phone || (data.topCustomer as any).customer?.email || "No contact"}
                  </p>
                  <div className="pt-2 flex gap-4 text-xs font-semibold border-t border-primary/10">
                    <span className="text-foreground">Redemptions: {count((data.topCustomer as any).count)}</span>
                    <span className="text-emerald-600">Total Saved: {money((data.topCustomer as any).totalSaved)}</span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground py-4 text-center">No customer redemptions recorded yet.</p>
              )}
            </div>

            {/* Top Product Spotlight */}
            <div className="rounded-2xl border bg-card p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold font-heading text-foreground">
                  Most Discounted Product
                </h3>
                <Tag className="size-5 text-primary" />
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Product with the highest quantity sold through discounts
              </p>
              {data.topProduct ? (
                <div className="rounded-xl border border-secondary bg-muted/40 p-4 space-y-1.5">
                  <p className="text-lg font-bold text-foreground">{(data.topProduct as any).name}</p>
                  <div className="pt-2 flex gap-4 text-xs font-semibold border-t border-border/40">
                    <span className="text-foreground">
                      Units Sold with Discount: {count((data.topProduct as any).totalQuantity)}
                    </span>
                    <span className="text-primary font-bold">
                      Discount: {(data.topProduct as any).discountPercent}%
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground py-4 text-center">No discounted product sales yet.</p>
              )}
            </div>
          </div>

          {/* Tables */}
          <div className="space-y-3">
            <h3 className="text-base font-bold font-heading text-foreground">Top Customers Benefiting from Discounts</h3>
            <DataTable
              rows={((data.topDiscountCustomers as Array<any>) || []).map((item, idx) => ({ id: idx + 1, ...item }))}
              columns={[
                { key: "name", header: "Customer Name", render: (row) => row.customer?.name || "Customer" },
                { key: "phone", header: "Phone", render: (row) => row.customer?.phone || "—" },
                { key: "count", header: "Redemptions", render: (row) => count(row.count) },
                { key: "totalSaved", header: "Total Saved", render: (row) => money(row.totalSaved) },
              ]}
              empty="No customer discount redemptions yet."
            />
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-bold font-heading text-foreground">Top Discounted Products</h3>
            <DataTable
              rows={((data.topDiscountedProducts as Array<any>) || []).map((item, idx) => ({ id: idx + 1, ...item }))}
              columns={[
                { key: "name", header: "Product Name", render: (row) => row.name },
                { key: "totalQuantity", header: "Units Sold", render: (row) => count(row.totalQuantity) },
                { key: "discountPercent", header: "Discount %", render: (row) => `${row.discountPercent}%` },
              ]}
              empty="No discounted products sold yet."
            />
          </div>
        </section>
      )}

      {/* 2. USERS REPORT */}
      {kind === "users" && data && (
        <section className="space-y-4">
          <PageHeading
            title="User Report"
            description={`${count(Number(data.total))} users, ${count(Number(data.active))} active`}
          />
          <ChartCard
            title="Users by role"
            data={((data.byRole as Array<{ id: number; name: string; users: number }>) ?? []).map((item) => ({ ...item }))}
            nameKey="name"
            dataKey="users"
            color={primaryColor}
          />
        </section>
      )}

      {/* 3. CUSTOMERS REPORT */}
      {kind === "customers" && data && (
        <section className="space-y-4">
          <PageHeading
            title="Customer Report"
            description={`Revenue ${money(Number(data.revenue))} from ${count(Number(data.orders))} orders`}
          />
          <DataTable
            rows={(
              (data.topByRevenue as Array<{ customerId: number; revenue: number; orders: number; customer?: { name?: string } }>) ?? []
            ).map((item) => ({
              id: item.customerId,
              name: item.customer?.name ?? "Customer",
              revenue: item.revenue,
              orders: item.orders,
            }))}
            columns={[
              { key: "name", header: "Customer", render: (row) => row.name },
              { key: "orders", header: "Orders", render: (row) => count(row.orders) },
              { key: "revenue", header: "Revenue", render: (row) => money(row.revenue) },
            ]}
          />
        </section>
      )}

      {/* 4. PRODUCTS REPORT */}
      {kind === "products" && data && (
        <section className="space-y-4">
          <PageHeading title="Product Report" />
          <ChartCard
            title="Top products by sales quantity"
            data={((data.topProducts as Array<{ productId: number; name: string; quantity: number; revenue: number }>) ?? []).map((item) => ({
              id: item.productId,
              ...item,
            }))}
            nameKey="name"
            dataKey="quantity"
            color={secondaryColor}
          />
          <DataTable
            rows={((data.topCategories as Array<{ categoryId: number; name: string; quantity: number }>) ?? []).map((item) => ({
              ...item,
              id: item.categoryId,
            }))}
            columns={[
              { key: "name", header: "Category", render: (row) => row.name },
              { key: "quantity", header: "Quantity", render: (row) => count(row.quantity) },
            ]}
          />
        </section>
      )}

      {/* 5. DELIVERIES REPORT */}
      {kind === "deliveries" && data && (
        <section className="space-y-4">
          <PageHeading
            title="Delivery Report"
            description={`${count(Number(data.drivers))} drivers, ${count(Number(data.availableDrivers))} available`}
          />
          <ChartCard
            title="Assignments by status"
            data={((data.byStatus as Array<{ status: string; count: number }>) ?? []).map((item, index) => ({
              id: index + 1,
              ...item,
            }))}
            nameKey="status"
            dataKey="count"
          />
        </section>
      )}
    </div>
  );
}
