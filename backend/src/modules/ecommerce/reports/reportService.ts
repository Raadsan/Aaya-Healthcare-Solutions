import prisma from "../../../../db/prisma.ts";

function range(query: any = {}) {
  const createdAt: Record<string, any> = {};
  if (query.from) createdAt.gte = query.from;
  if (query.to) createdAt.lte = query.to;
  return Object.keys(createdAt).length ? { createdAt } : {};
}

function soldOrderWhere(query) {
  return { status: { not: "reject" }, ...range(query) };
}

export async function userReport() {
  const [total, active, roles] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.role.findMany({
      select: { id: true, name: true, _count: { select: { user: true } } },
      orderBy: { name: "asc" as const },
    }),
  ]);
  return {
    total,
    active,
    inactive: total - active,
    byRole: roles.map((role) => ({ id: role.id, name: role.name, users: role._count.user })),
  };
}

export async function customerReport(query) {
  const where = soldOrderWhere(query);
  const [customers, active, grouped, rated] = await Promise.all([
    prisma.customers.count(),
    prisma.customers.count({ where: { isActive: true } }),
    prisma.order.groupBy({
      by: ["customerId"],
      where,
      _sum: { total: true },
      _count: { _all: true },
    }),
    prisma.order.aggregate({
      where: { ...where, rating: { not: null } },
      _avg: { rating: true },
      _count: { rating: true },
    }),
  ]);

  const ranked = grouped
    .map((row) => ({
      customerId: row.customerId,
      orders: row._count._all,
      revenue: Number(row._sum.total || 0),
    }))
    .sort((a, b) => b.revenue - a.revenue);
  const byOrders = [...ranked].sort((a, b) => b.orders - a.orders).slice(0, query.limit);
  const topIds = [...new Set([...ranked.slice(0, query.limit), ...byOrders].map((row) => row.customerId))];
  const people = await prisma.customers.findMany({
    where: { id: { in: topIds } },
    select: { id: true, name: true, email: true, phone: true, customerCode: true },
  });
  const byId = new Map(people.map((person) => [person.id, person]));
  const topCustomers = ranked.slice(0, query.limit).map((row) => ({ ...row, customer: byId.get(row.customerId) || null }));

  return {
    totalCustomers: customers,
    activeCustomers: active,
    orders: ranked.reduce((sum, row) => sum + row.orders, 0),
    revenue: ranked.reduce((sum, row) => sum + row.revenue, 0),
    averageRating: rated._avg.rating,
    ratingsCount: rated._count.rating,
    topByRevenue: topCustomers,
    topByOrders: byOrders.map((row) => ({
      ...row,
      customer: byId.get(row.customerId) || null,
    })),
  };
}

export async function productReport(query) {
  const items = await prisma.orderitem.findMany({
    where: { order: soldOrderWhere(query) },
    select: {
      quantity: true,
      lineTotal: true,
      productId: true,
      productName: true,
      product: { select: { categoryId: true, category: { select: { id: true, name: true } } } },
    },
  });

  const products = new Map();
  const categories = new Map();
  for (const item of items) {
    const product = products.get(item.productId) || { productId: item.productId, name: item.productName, quantity: 0, revenue: 0 };
    product.quantity += item.quantity;
    product.revenue += Number(item.lineTotal || 0);
    products.set(item.productId, product);

    const category = item.product?.category;
    if (category) {
      const current = categories.get(category.id) || { categoryId: category.id, name: category.name, quantity: 0, revenue: 0 };
      current.quantity += item.quantity;
      current.revenue += Number(item.lineTotal || 0);
      categories.set(category.id, current);
    }
  }

  const sortBy = (rows) => [...rows].sort((a, b) => b.quantity - a.quantity).slice(0, query.limit);
  return {
    topProducts: sortBy(products.values()),
    topCategories: sortBy(categories.values()),
  };
}

export async function categoryReport(query) {
  const report = await productReport(query);
  return { topCategories: report.topCategories };
}

function dayStart(date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function dateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function percentChange(current, previous) {
  if (!previous) return current ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export async function dashboardReport() {
  const today = dayStart(new Date());
  const currentStart = new Date(today);
  currentStart.setDate(currentStart.getDate() - 6);
  const previousStart = new Date(currentStart);
  previousStart.setDate(previousStart.getDate() - 7);

  const [
    orders,
    pending,
    rejected,
    top,
    totalCustomers,
    totalUsers,
    totalProducts,
    totalOrders,
    totalCustomerRequests,
    recentOrders,
  ] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: previousStart } },
      select: { createdAt: true, total: true, status: true },
    }),
    prisma.order.count({ where: { status: "pending" } }),
    prisma.order.count({ where: { status: "reject" } }),
    productReport({ limit: 5 }),
    prisma.customers.count(),
    prisma.user.count(),
    prisma.product.count(),
    prisma.order.count(),
    prisma.customerRequest.count(),
    prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" as const },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        items: true,
        payments: { select: { id: true, status: true, provider: true } },
      },
    }),
  ]);

  const series = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(currentStart);
    day.setDate(currentStart.getDate() + index);
    return {
      date: dateKey(day),
      label: day.toLocaleDateString("en", { weekday: "short" }),
      orders: 0,
      sales: 0,
    };
  });
  const byDate = new Map(series.map((row) => [row.date, row]));
  let currentSales = 0;
  let previousSales = 0;
  let currentOrders = 0;
  let previousOrders = 0;

  for (const order of orders) {
    const sold = order.status !== "reject";
    const created = new Date(order.createdAt);
    const inCurrent = created >= currentStart;
    if (sold) {
      if (inCurrent) {
        currentSales += order.total;
        currentOrders += 1;
      } else {
        previousSales += order.total;
        previousOrders += 1;
      }
    }
    if (!inCurrent) continue;
    const bucket = byDate.get(dateKey(created));
    if (!bucket || !sold) continue;
    bucket.orders += 1;
    bucket.sales += order.total;
  }

  return {
    sales: { current: currentSales, previous: previousSales, change: percentChange(currentSales, previousSales) },
    orders: { current: currentOrders, previous: previousOrders, change: percentChange(currentOrders, previousOrders) },
    pending,
    rejected,
    totalCustomers,
    totalUsers,
    totalProducts,
    totalOrders,
    totalCustomerRequests,
    series,
    topProducts: top.topProducts,
    recentOrders,
  };
}

export async function discountReport() {
  const [totalProductDiscounts, activeProductDiscounts, totalCoupons, usedCoupons, redemptions, discountedOrderItems] =
    await Promise.all([
      prisma.productDiscount.count(),
      prisma.productDiscount.count({ where: { isActive: true } }),
      prisma.discount.count(),
      prisma.discount.count({ where: { isUsed: true } }),
      prisma.discount_redemption.findMany({
        include: {
          customer: { select: { id: true, name: true, email: true, phone: true } },
          order: { select: { id: true, orderNumber: true, total: true } },
          discount: { select: { id: true, code: true, name: true, type: true, value: true } },
        },
        orderBy: { redeemedAt: "desc" as const },
      }),
      prisma.orderitem.findMany({
        where: { discountPercent: { gt: 0 } },
        select: {
          productId: true,
          productName: true,
          quantity: true,
          unitPrice: true,
          discountPercent: true,
          lineTotal: true,
        },
      }),
    ]);

  const totalDiscountSaved = redemptions.reduce((acc, r) => acc + (r.amountSaved || 0), 0);
  const uniqueCustomerIds = new Set(redemptions.map((r) => r.customerId));
  const totalCustomersWithDiscount = uniqueCustomerIds.size;

  const customerSavings: Record<number, any> = {};
  for (const r of redemptions) {
    if (!customerSavings[r.customerId]) {
      customerSavings[r.customerId] = {
        customerId: r.customerId,
        customer: r.customer,
        count: 0,
        totalSaved: 0,
      };
    }
    customerSavings[r.customerId].count += 1;
    customerSavings[r.customerId].totalSaved += r.amountSaved || 0;
  }
  const topDiscountCustomers = Object.values(customerSavings).sort((a, b) => b.totalSaved - a.totalSaved);
  const topCustomer = topDiscountCustomers[0] || null;

  const productStats: Record<number, any> = {};
  for (const item of discountedOrderItems) {
    if (!productStats[item.productId]) {
      productStats[item.productId] = {
        productId: item.productId,
        name: item.productName,
        totalOrders: 0,
        totalQuantity: 0,
        discountPercent: item.discountPercent,
      };
    }
    productStats[item.productId].totalOrders += 1;
    productStats[item.productId].totalQuantity += item.quantity;
  }
  const topDiscountedProducts = Object.values(productStats).sort((a, b) => b.totalQuantity - a.totalQuantity);
  const topProduct = topDiscountedProducts[0] || null;

  return {
    totalProductDiscounts,
    activeProductDiscounts,
    totalCoupons,
    usedCoupons,
    totalDiscountSaved,
    totalCustomersWithDiscount,
    topCustomer,
    topDiscountCustomers: topDiscountCustomers.slice(0, 10),
    topProduct,
    topDiscountedProducts: topDiscountedProducts.slice(0, 10),
    recentRedemptions: redemptions.slice(0, 15),
  };
}

export async function deliveryReport(query) {
  const [drivers, available, grouped, rated] = await Promise.all([
    prisma.delivery_driver.count(),
    prisma.delivery_driver.count({ where: { isAvailable: true, status: "active" } }),
    prisma.delivery_assignment.groupBy({
      by: ["status"],
      where: range(query),
      _count: { _all: true },
    }),
    prisma.order.aggregate({
      where: { ...soldOrderWhere(query), rating: { not: null }, delivery: { isNot: null } },
      _avg: { rating: true },
      _count: { rating: true },
    }),
  ]);
  return {
    drivers,
    availableDrivers: available,
    byStatus: grouped.map((row) => ({ status: row.status, count: row._count._all })),
    averageRating: rated._avg.rating,
    ratingsCount: rated._count.rating,
  };
}
