import { z } from "zod";
import { optionalText } from "../../../shared/formFields.ts";

const hexColor = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a color like #3c9a62");

const phoneRow = z.object({
  label: z.string().trim().max(40).optional().default(""),
  number: z.string().trim().min(3).max(40),
});

export const updateSettingsSchema = z.object({
  body: z.object({
    companyName: z.string().trim().min(2).max(80).optional(),
    primaryColor: hexColor.optional(),
    secondaryColor: hexColor.optional(),
    vatNumber: optionalText(80),
    address: optionalText(500),
    phones: z.union([z.array(phoneRow), z.string()]).optional(),
    footerMessage: optionalText(500),
    receiptEmail: z.string().trim().email().max(160).optional().or(z.literal("")),
  }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});
