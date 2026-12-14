import { ApiError } from "../../../shared/ApiError.ts";
import { sendEvcPayment } from "./evcPayment.ts";
import { detectProvider, isValidProvider, toPaymentProvider } from "./paymentProviders.ts";
import {
  getWaafiErrorMessage,
  getWaafiTransactionId,
  isWaafiPaymentSuccess,
  sendWaafiPayment,
} from "./waafiPayment.ts";

export async function runGatewayCharge({ provider, phone, amount, description }) {
  const detected = detectProvider(phone);
  const code = String(provider || detected?.code || "").toUpperCase();
  if (!isValidProvider(code)) {
    throw new ApiError(400, "Enter a valid Hormuud, Somtel, or Somnet number");
  }
  if (!(Number(amount) > 0)) throw new ApiError(400, "Payment amount must be greater than zero");

  const transactionId = `TX-${Date.now()}`;
  const accountNo = String(phone || "").replace(/\D/g, "");
  let gatewayResponse;
  try {
    if (code === "EVC") {
      gatewayResponse = await sendEvcPayment({ transactionId, accountNo, amount, description });
    } else {
      gatewayResponse = await sendWaafiPayment({ transactionId, accountNo, amount, description });
    }
  } catch (error: any) {
    gatewayResponse = {
      responseCode: "9999",
      responseMsg: error?.message || "Gateway communication failure",
    };
  }

  const success = isWaafiPaymentSuccess(gatewayResponse);
  return {
    success,
    provider: toPaymentProvider(code),
    phone: accountNo,
    transactionId: getWaafiTransactionId(gatewayResponse, transactionId),
    responseCode: String(gatewayResponse?.responseCode ?? gatewayResponse?.code ?? (success ? "0000" : "9999")),
    message: success ? "Payment processed successfully" : getWaafiErrorMessage(gatewayResponse),
    gatewayResponse,
  };
}
