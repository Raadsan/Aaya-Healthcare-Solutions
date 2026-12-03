import { z } from "zod";
import { passwordSchema } from "../auth/authValidation.ts";
import { formBoolean, formNumber, optionalText } from "../../../shared/formFields.ts";

const userFields = {
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email("Enter a valid email").transform((value) => value.toLowerCase()),
  phone: optionalText(30),
  profileImage: optionalText(2048),
  roleId: formNumber({ min: 1, required: true }),
  isActive: formBoolean,
  isVerified: formBoolean,
};

export const listUsersSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    search: z.string().trim().max(100).optional(),
    roleId: z.coerce.number().int().positive().optional(),
    isActive: z
      .enum(["true", "false"])
      .optional()
      .transform((value) => (value === undefined ? undefined : value === "true")),
  }),
});

export const userIdSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const createUserSchema = z.object({
  body: z.object({
    ...userFields,
    password: passwordSchema,
  }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const updateUserSchema = z.object({
  body: z
    .object({
      fullName: userFields.fullName.optional(),
      email: userFields.email.optional(),
      password: passwordSchema.optional(),
      phone: userFields.phone,
      profileImage: userFields.profileImage,
      roleId: userFields.roleId.optional(),
      isActive: userFields.isActive,
      isVerified: userFields.isVerified,
    })
    .refine((value) => Object.keys(value).length > 0, {
      message: "At least one field is required",
    }),
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});
