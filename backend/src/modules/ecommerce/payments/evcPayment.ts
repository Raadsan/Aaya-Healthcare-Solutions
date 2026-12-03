import { isWaafiPaymentSuccess, sendWaafiPayment } from "./waafiPayment.ts";

/**
 * EVC Plus payment adapter.
 * Uses WaafiPay Hormuud m-wallet / EVC Gateway endpoint.
 */
export const sendEvcPayment = async ({ transactionId, accountNo, amount, description }) => {
  // EVC Plus uses the same Waafi backend infrastructure for Hormuud accounts
  return sendWaafiPayment({
    transactionId,
    accountNo,
    amount,
    description: description || "EVC Plus Payment",
  });
};

export const isEvcPaymentSuccess = isWaafiPaymentSuccess;
