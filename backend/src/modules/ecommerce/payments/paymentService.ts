import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { transitionStatus } from "../orders/orderService.ts";
import { buildMeta } from "../../../shared/pagination.ts";
import { getActivePaymentProviders, isValidProvider, toPaymentProvider } from "./paymentProviders.ts";
import { sendEvcPayment } from "./evcPayment.ts";
import {
  getWaafiErrorMessage,
  getWaafiTransactionId,
  isWaafiPaymentSuccess,
  sendWaafiPayment,
} from "./waafiPayment.ts";

export async function getSupportedProviders() {
  return getActivePaymentProviders();
}

export async function initiatePayment(body, actor) {
  const { orderId, provider, phone, accountNo, description } = body;

  if (!isValidProvider(provider)) {
    throw new ApiError(400, `Unsupported payment provider: ${provider}`);
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      customer: true,
      payments: {
        where: { status: "SUCCESS" },
      },
    },
  });

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  if (order.payments.length > 0) {
    throw new ApiError(400, "This order has already been paid for");
  }

  const amount = Number(order.total || 0);
  if (amount <= 0) {
    throw new ApiError(400, "Order amount must be greater than zero");
  }

  const targetAccount = accountNo || phone;
  const transactionId = `TX-${orderId}-${Date.now()}`;
  const paymentDesc = description || `Payment for Order #${order.orderNumber}`;

  // Create PENDING payment record
  const initialPayment = await prisma.payment.create({
    data: {
      orderId,
      amount,
      provider: toPaymentProvider(provider),
      phone,
      accountNo: targetAccount,
      transactionId,
      referenceId: transactionId,
      status: "PENDING",
      description: paymentDesc,
    },
  });

  let gatewayResponse;
  try {
    if (provider === "WAAFI") {
      gatewayResponse = await sendWaafiPayment({
        transactionId,
        accountNo: targetAccount,
        amount,
        description: paymentDesc,
      });
    } else if (provider === "EVC") {
      gatewayResponse = await sendEvcPayment({
        transactionId,
        accountNo: targetAccount,
        amount,
        description: paymentDesc,
      });
    } else {
      // Future provider (e.g. SOMTEL)
      gatewayResponse = await sendWaafiPayment({
        transactionId,
        accountNo: targetAccount,
        amount,
        description: paymentDesc,
      });
    }
  } catch (error) {
    gatewayResponse = {
      responseCode: "9999",
      responseMsg: error.message || "Gateway communication failure",
    };
  }

  const isSuccess = isWaafiPaymentSuccess(gatewayResponse);
  const actualTxId = getWaafiTransactionId(gatewayResponse, transactionId);
  const responseMsg = isSuccess
    ? "Payment processed successfully"
    : getWaafiErrorMessage(gatewayResponse);
  const responseCode = String(
    gatewayResponse?.responseCode ?? gatewayResponse?.code ?? (isSuccess ? "0000" : "9999")
  );

  const updatedPayment = await prisma.payment.update({
    where: { id: initialPayment.id },
    data: {
      status: isSuccess ? "SUCCESS" : "FAILED",
      paidAt: isSuccess ? new Date() : null,
      transactionId: actualTxId,
      responseCode,
      responseMsg,
      rawResponse: JSON.stringify(gatewayResponse),
    },
  });

  if (isSuccess) {
    await transitionStatus(orderId, "process");
  } else {
    await transitionStatus(orderId, "reject");
  }

  return {
    success: isSuccess,
    message: responseMsg,
    payment: updatedPayment,
    gatewayResponse,
  };
}

export async function listPayments(query) {
  const where = {
    ...(query.orderId ? { orderId: query.orderId } : {}),
    ...(query.provider ? { provider: query.provider } : {}),
    ...(query.status ? { status: query.status } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            total: true,
            status: true,
            customer: {
              select: { id: true, name: true, phone: true },
            },
          },
        },
      },
      orderBy: { id: "desc" as const },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.payment.count({ where }),
  ]);

  return {
    items,
    meta: buildMeta(query.page, query.limit, total),
  };
}

export async function getPayment(id) {
  const payment = await prisma.payment.findUnique({
    where: { id },
    include: {
      order: {
        include: {
          customer: true,
          items: true,
        },
      },
    },
  });

  if (!payment) {
    throw new ApiError(404, "Payment record not found");
  }

  return payment;
}
