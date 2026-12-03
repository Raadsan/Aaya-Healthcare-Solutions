import { ApiError, ensureProduct, prisma } from "../shared.ts";
import { buildMeta } from "../../../shared/pagination.ts";

const serialInclude = {
  product: { select: { id: true, name: true } },
  stockMovementSerial_serial: {
    include: {
      movement: {
        include: {
          warehouse: true,
          document: true,
        },
      },
    },
    orderBy: { id: "desc" as const },
  },
};

export async function listSerials(query) {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const search = query.search?.trim();
  const where = {
    ...(query.productId ? { productId: query.productId } : {}),
    ...(search ? { serialNumber: { contains: search } } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.stockSerial.findMany({
      where,
      include: {
        product: { select: { id: true, name: true } },
        _count: { select: { stockMovementSerial_serial: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: "desc" as const },
    }),
    prisma.stockSerial.count({ where }),
  ]);
  return { rows, meta: buildMeta(page, limit, total) };
}

export async function getSerial(id) {
  const serial = await prisma.stockSerial.findUnique({
    where: { id },
    include: serialInclude,
  });
  if (!serial) throw new ApiError(404, "Serial not found");
  return serial;
}

export async function createSerial(body) {
  await ensureProduct(prisma, body.productId);
  return prisma.stockSerial.create({
    data: {
      productId: body.productId,
      serialNumber: body.serialNumber,
    },
    include: { product: { select: { id: true, name: true } } },
  });
}
