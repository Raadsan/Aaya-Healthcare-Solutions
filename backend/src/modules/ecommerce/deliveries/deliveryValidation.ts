import { z } from "zod";
import { DELIVERY_STATUSES } from "../../../shared/constants.ts";
import { formBoolean, formDate, formNumber, optionalText } from "../../../shared/formFields.ts";
import { booleanQuery, idParam, pagingQuery, requestSchema } from "../../../shared/schemas.ts";

const driverFields = {
  userId: formNumber({ min: 1, required: true }),
  vehicleType: z.string().trim().min(2).max(32),
  plateNumber: optionalText(32),
  city: optionalText(128),
  notes: optionalText(2000),
  isAvailable: formBoolean,
  status: z.enum(["active", "inactive"]).optional(),
};

export const listDriversSchema = requestSchema({
  query: pagingQuery({
    isAvailable: booleanQuery,
    status: z.enum(["active", "inactive"]).optional(),
  }),
});

export const driverIdSchema = requestSchema({ params: idParam });

export const createDriverSchema = requestSchema({
  body: z.object(driverFields),
});

export const updateDriverSchema = requestSchema({
  body: z
    .object({
      vehicleType: driverFields.vehicleType.optional(),
      plateNumber: driverFields.plateNumber,
      city: driverFields.city,
      notes: driverFields.notes,
      isAvailable: driverFields.isAvailable,
      status: driverFields.status,
    })
    .refine((value) => Object.keys(value).length > 0, { message: "At least one field is required" }),
  params: idParam,
});

export const listAssignmentsSchema = requestSchema({
  query: pagingQuery({
    status: z.enum(DELIVERY_STATUSES).optional(),
    driverId: z.coerce.number().int().positive().optional(),
  }),
});

export const assignOrderSchema = requestSchema({
  body: z.object({
    orderId: formNumber({ min: 1, required: true }),
    driverId: formNumber({ min: 1, required: true }),
    notes: optionalText(2000),
    scheduledPickupAt: formDate(),
  }),
});

export const updateAssignmentSchema = requestSchema({
  body: z.object({
    status: z.enum(DELIVERY_STATUSES),
    notes: optionalText(2000),
    failureReason: optionalText(2000),
  }),
  params: idParam,
});
