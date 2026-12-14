import { z } from "zod";
import { optionalText } from "../../../shared/formFields.ts";
import { requestSchema } from "../../../shared/schemas.ts";

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters and include a letter and a number")
  .max(72)
  .regex(/[A-Za-z]/, "Password must be at least 8 characters and include a letter and a number")
  .regex(/[0-9]/, "Password must be at least 8 characters and include a letter and a number");

export const registerSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email("Enter a valid email").transform((value) => value.toLowerCase()),
    password: passwordSchema,
    phone: z.preprocess(
      (value) => (value === "" || value === undefined || value === null ? undefined : value),
      z.string().trim().max(30).optional(),
    ),
  }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email("Enter a valid email").transform((value) => value.toLowerCase()),
    password: z.string().min(1, "Password is required"),
  }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: passwordSchema,
  }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const updateProfileSchema = z.object({
  body: z
    .object({
      fullName: z.string().trim().min(2).max(120).optional(),
      phone: optionalText(30),
      profileImage: optionalText(2048),
    })
    .refine((value) => Object.keys(value).length > 0, {
      message: "At least one field is required to update",
    }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

const emailField = z.string().trim().email("Enter a valid email").transform((value) => value.toLowerCase());
const codeField = z.string().trim().regex(/^[0-9]{6}$/, "Enter the 6-digit code");

export const forgotPasswordSchema = z.object({
  body: z.object({ email: emailField }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const verifyResetCodeSchema = z.object({
  body: z.object({ email: emailField, code: codeField }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const resetPasswordSchema = z.object({
  body: z.object({ email: emailField, code: codeField, password: passwordSchema }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export { passwordSchema };

const socialEmail = z.string().trim().email("Enter a valid email").transform((value) => value.toLowerCase());

export const googleLoginSchema = requestSchema({
  body: z.object({
    email: socialEmail,
    name: optionalText(120),
    image: optionalText(2048),
    googleId: optionalText(128),
    isGoogleLogin: z.boolean().optional(),
    phone: optionalText(30),
  }),
});

export const appleLoginSchema = requestSchema({
  body: z.object({
    email: z
      .string()
      .trim()
      .email("Enter a valid email")
      .transform((value) => value.toLowerCase())
      .optional()
      .nullable(),
    name: optionalText(120),
    appleId: optionalText(128),
    isAppleLogin: z.boolean().optional(),
    phone: optionalText(30),
  }),
});
