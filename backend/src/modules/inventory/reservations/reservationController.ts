import { asyncHandler } from "../../../shared/asyncHandler.ts";
import { sendSuccess } from "../../../shared/response.ts";
import * as reservations from "./reservationService.ts";

export const listReservations = asyncHandler(async (req, res) => {
  const result = await reservations.listReservations(req.validated.query);
  return sendSuccess(res, "Reservations fetched", result.rows, 200, result.meta);
});
