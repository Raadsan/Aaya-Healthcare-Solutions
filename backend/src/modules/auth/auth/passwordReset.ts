import crypto from "node:crypto";
import prisma from "../../../../db/prisma.ts";
import { ApiError } from "../../../shared/ApiError.ts";
import { sendMail } from "../../../shared/mailer.ts";
import { hashPassword } from "../../../shared/password.ts";

// A reset code is valid for the window it was issued in plus the next one (15–30 minutes).
const WINDOW_MS = 15 * 60 * 1000;

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value) throw new ApiError(500, "JWT_SECRET is not configured");
  return value;
}

/**
 * The code is derived from the user's id, current password hash and time window, so it
 * needs no storage and stops working as soon as the password changes.
 */
function codeFor(user: { id: number; password: string }, window: number) {
  const digest = crypto
    .createHmac("sha256", secret())
    .update(`reset:${user.id}:${user.password}:${window}`)
    .digest();
  return String(digest.readUInt32BE(0) % 1_000_000).padStart(6, "0");
}

function codeMatches(user: { id: number; password: string }, code: string) {
  const window = Math.floor(Date.now() / WINDOW_MS);
  const given = Buffer.from(String(code).trim());
  return [window, window - 1].some((w) => {
    const expected = Buffer.from(codeFor(user, w));
    return expected.length === given.length && crypto.timingSafeEqual(expected, given);
  });
}

async function findActiveUser(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  return user && user.isActive ? user : null;
}

export async function requestPasswordReset(email: string) {
  const user = await findActiveUser(email);
  // Same answer whether or not the email exists, so accounts cannot be discovered.
  if (!user) return;

  const code = codeFor(user, Math.floor(Date.now() / WINDOW_MS));
  const settings = await prisma.setting.findUnique({ where: { id: 1 } }).catch(() => null);
  const company = settings?.companyName || "Ecommerce";

  await sendMail({
    to: user.email,
    subject: `${company} password reset code`,
    text: `Hello ${user.fullName},\n\nYour password reset code is ${code}.\nIt expires in 15 minutes. If you did not ask for this, ignore this email.\n\n${company}`,
    html: `<p>Hello ${user.fullName},</p><p>Your password reset code is</p><h2 style="letter-spacing:6px">${code}</h2><p>It expires in 15 minutes. If you did not ask for this, ignore this email.</p><p>${company}</p>`,
  });
}

export async function verifyResetCode(email: string, code: string) {
  const user = await findActiveUser(email);
  if (!user || !codeMatches(user, code)) {
    throw new ApiError(400, "The code is invalid or has expired");
  }
  return user;
}

export async function resetPassword(email: string, code: string, password: string) {
  const user = await verifyResetCode(email, code);
  await prisma.user.update({
    where: { id: user.id },
    data: { password: await hashPassword(password) },
  });
}
