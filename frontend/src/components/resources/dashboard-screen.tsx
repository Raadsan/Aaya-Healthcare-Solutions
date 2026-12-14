"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  Clock,
  DollarSign,
  MessageSquareText,
  MoreHorizontal,
  Package,
  ShoppingBag,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";

import { apiErrorMessage } from "@/api/errors";
import { getData } from "@/api/http";
import { useBranding } from "@/components/brand/branding";
import { count, money, percent } from "@/lib/format";

type RecentOrder = {
  id: number;
  orderNumber: string;
  total: number;
  status: string;
  createdAt: string;
  customer?: { id: number; name: string; phone?: string } | null;
  items?: Array<{ id: number; quantity: number; productName: string }>;
  payments?: Array<{ id: number; status: string; provider: string }>;
};

type TopProduct = {
  productId: number;
  name: string;
  quantity: number;
  revenue: number;
};

type DashboardData = {
  sales: { current: number; previous: number; change: number };
  orders: { current: number; previous: number; change: number };
  pending: number;
  rejected: number;
  totalCustomers?: number;
  totalUsers?: number;
  totalProducts?: number;
  totalOrders?: number;
  totalCustomerRequests?: number;
  series: Array<{ label: string; orders: number; sales: number }>;
  topProducts: TopProduct[];
  recentOrders?: RecentOrder[];
};

export function DashboardScreen() {
  const { branding } = useBranding();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const primaryColor = branding?.primaryColor || "#0284c7";
  const secondaryColor =
    branding?.secondaryColor && branding.secondaryColor.toLowerCase() !== "#f4f4f5"
      ? branding.secondaryColor
      : primaryColor;

  useEffect(() => {
    let active = true;
    function load() {
      getData<DashboardData>("/reports/dashboard")
        .then((result) => {
          if (active) setData(result);
        })
        .catch((caught) => {
          if (active) setError(apiErrorMessage(caught));
        });
    }
    load();
    window.addEventListener("shop:order", load);
    return () => {
      active = false;
      window.removeEventListener("shop:order", load);
    };
  }, []);

  if (error) return <p className="text-sm text-destructive">{error}</p>;
  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-sm text-muted-foreground animate-pulse">Loading dashboard analytics...</p>
      </div>
    );
  }

  const statCards = [
    {
      title: "Total Customers",
      value: count(data.totalCustomers ?? 0),
      subtitle: "Registered buyers",
      icon: Users,
      color: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    },
    {
      title: "Total Users",
      value: count(data.totalUsers ?? 0),
      subtitle: "System administrators & staff",
      icon: UserCheck,
      color: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
    },
    {
      title: "Total Products",
      value: count(data.totalProducts ?? 0),
      subtitle: "Inventory catalog items",
      icon: Package,
      color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    },
    {
      title: "Total Orders",
      value: count(data.totalOrders ?? data.orders.current),
      subtitle: `${money(data.sales.current)} sales volume`,
      icon: ShoppingBag,
      color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    },
    {
      title: "Customer Requests",
      value: count(data.totalCustomerRequests ?? 0),
      subtitle: "Inquiries & feedback",
      icon: MessageSquareText,
      color: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* 5 Professional Figma-Style Summary Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.title}
              className="group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-xs transition-all duration-200 hover:shadow-md hover:border-primary/40"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {card.title}
                </span>
                <div className={`flex size-10 items-center justify-center rounded-xl border ${card.color}`}>
                  <Icon className="size-5" />
                </div>
              </div>
              <div className="mt-3">
                <p className="text-2xl font-bold font-heading tracking-tight text-foreground">{card.value}</p>
                <p className="mt-1 text-xs text-muted-foreground flex items-center gap-1">
                  <span>{card.subtitle}</span>
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {/* Sales Overview Banner */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border bg-card p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Sales</p>
            <p className="mt-1 text-2xl font-bold font-heading text-foreground">{money(data.sales.current)}</p>
            <span className="mt-1 inline-flex items-center text-xs font-semibold text-emerald-600">
              <ArrowUpRight className="size-3 mr-0.5" />
              {percent(data.sales.change)} vs last week
            </span>
          </div>
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <DollarSign className="size-6" />
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Weekly Orders</p>
            <p className="mt-1 text-2xl font-bold font-heading text-foreground">{count(data.orders.current)}</p>
            <span className="mt-1 inline-flex items-center text-xs font-semibold text-emerald-600">
              <TrendingUp className="size-3 mr-0.5" />
              {percent(data.orders.change)} growth
            </span>
          </div>
          <div className="flex size-12 items-center justify-center rounded-2xl bg-secondary/80 text-foreground">
            <ShoppingBag className="size-6" />
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pending / Rejected</p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-heading text-amber-600">{count(data.pending)}</span>
              <span className="text-muted-foreground">/</span>
              <span className="text-xl font-bold font-heading text-rose-500">{count(data.rejected)}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Orders awaiting fulfillment</p>
          </div>
          <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
            <Clock className="size-6" />
          </div>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
        <article className="rounded-2xl border bg-card p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold font-heading text-foreground">Sales This Week</h2>
              <p className="text-xs text-muted-foreground">Daily revenue trend over the past 7 days</p>
            </div>
            <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              USD ($)
            </span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.series}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={primaryColor} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={primaryColor} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.15} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} width={45} fontSize={12} />
                <Tooltip
                  formatter={(val: any) => [money(Number(val)), "Revenue"]}
                  contentStyle={{ borderRadius: "0.75rem", border: "1px solid rgba(0,0,0,0.1)" }}
                />
                <Area type="monotone" dataKey="sales" stroke={primaryColor} strokeWidth={2.5} fill="url(#salesGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-2xl border bg-card p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold font-heading text-foreground">Orders Volume</h2>
              <p className="text-xs text-muted-foreground">Order count per day</p>
            </div>
            <span className="rounded-lg bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
              Orders
            </span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.series}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.15} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={30} fontSize={12} />
                <Tooltip
                  formatter={(val: any) => [count(Number(val)), "Orders"]}
                  contentStyle={{ borderRadius: "0.75rem", border: "1px solid rgba(0,0,0,0.1)" }}
                />
                <Bar dataKey="orders" fill={secondaryColor} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>

      {/* Top Products & Recent Orders Sections */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Products Table (matching Image 4 design) */}
        <div className="rounded-2xl border bg-card shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <div>
              <h2 className="text-base font-bold font-heading text-foreground">Top Products</h2>
              <p className="text-xs text-muted-foreground">Best selling products by revenue</p>
            </div>
            <button type="button" className="text-muted-foreground hover:text-foreground">
              <MoreHorizontal className="size-5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-4 py-3 text-center">Quantity Sold</th>
                  <th className="px-5 py-3 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {data.topProducts.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-muted-foreground">
                      No product sales yet.
                    </td>
                  </tr>
                ) : (
                  data.topProducts.map((prod) => (
                    <tr key={prod.productId} className="transition-colors hover:bg-muted/30">
                      <td className="px-5 py-3.5 font-semibold text-foreground">{prod.name}</td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                          {count(prod.quantity)} items
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-foreground">
                        {money(prod.revenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Orders Table (Exact layout from Image 4) */}
        <div className="rounded-2xl border bg-card shadow-xs overflow-hidden">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <div>
              <h2 className="text-base font-bold font-heading text-foreground">Recent Orders</h2>
              <p className="text-xs text-muted-foreground">Latest transactions and fulfillment</p>
            </div>
            <button type="button" className="text-muted-foreground hover:text-foreground">
              <MoreHorizontal className="size-5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 text-[11px] font-bold uppercase tracking-wider text-muted-foreground border-b">
                <tr>
                  <th className="px-4 py-3">No.</th>
                  <th className="px-3 py-3">Customer</th>
                  <th className="px-3 py-3 text-center">Items</th>
                  <th className="px-3 py-3 text-center">Paid</th>
                  <th className="px-3 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {!data.recentOrders || data.recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">
                      No recent orders recorded yet.
                    </td>
                  </tr>
                ) : (
                  data.recentOrders.map((ord) => {
                    const itemCount = ord.items?.reduce((sum, it) => sum + it.quantity, 0) || 1;
                    const hasSuccessfulPayment = ord.payments?.some((p) => p.status === "SUCCESS") || ord.status === "confirm" || ord.status === "delivered";
                    
                    // Status badge style matching Image 4
                    let statusClass = "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300";
                    if (ord.status === "confirm" || ord.status === "delivered" || ord.status === "Complete") {
                      statusClass = "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300";
                    } else if (ord.status === "reject" || ord.status === "Cancel") {
                      statusClass = "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300";
                    } else if (ord.status === "process" || ord.status === "Hold") {
                      statusClass = "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300";
                    }

                    return (
                      <tr key={ord.id} className="transition-colors hover:bg-muted/30">
                        <td className="px-4 py-3.5 font-mono text-[11px] font-bold text-foreground">
                          {ord.orderNumber ? `#${ord.orderNumber.replace(/^ORD-/, "")}` : `#${ord.id}`}
                        </td>
                        <td className="px-3 py-3.5 font-medium text-foreground truncate max-w-[120px]">
                          {ord.customer?.name || "Customer"}
                        </td>
                        <td className="px-3 py-3.5 text-center text-muted-foreground whitespace-nowrap">
                          {itemCount} {itemCount === 1 ? "item" : "items"}
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              hasSuccessfulPayment
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                            }`}
                          >
                            {hasSuccessfulPayment ? "Yes" : "No"}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${statusClass}`}>
                            {ord.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold text-foreground whitespace-nowrap">
                          {money(ord.total)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
