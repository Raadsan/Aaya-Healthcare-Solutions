import { readFileSync } from "node:fs";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import prisma from "../../db/prisma.ts";

const CHANNEL_ID = "aaya_notifications";

/** Present after `prisma generate` (googleId / appleId / deviceToken). */
const db = prisma as any;

function ensureApp() {
  if (getApps().length) return true;
  const json = process.env.FIREBASE_SERVICE_ACCOUNT;
  const path = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (!json && !path) return false;
  const parsed = json ? JSON.parse(json) : JSON.parse(readFileSync(path, "utf8"));
  initializeApp({ credential: cert(parsed) });
  return true;
}

export async function saveDeviceToken(token: string, userId?: number | null) {
  let linkedUserId = userId ?? null;
  if (linkedUserId != null) {
    const user = await prisma.user.findUnique({ where: { id: linkedUserId }, select: { id: true } });
    if (!user) linkedUserId = null;
  }
  try {
    return await db.deviceToken.upsert({
      where: { token },
      update: { userId: linkedUserId },
      create: { token, userId: linkedUserId },
    });
  } catch (error: any) {
    if (error?.code === "P2003") {
      return db.deviceToken.upsert({
        where: { token },
        update: { userId: null },
        create: { token, userId: null },
      });
    }
    throw error;
  }
}

export async function sendPushToUsers(
  userIds: number[],
  payload: { title: string; body: string; data?: Record<string, string> },
) {
  const ids = [...new Set(userIds.filter((id) => Number.isInteger(id) && id > 0))];
  if (!ids.length) return;
  const rows = await db.deviceToken.findMany({
    where: { userId: { in: ids } },
    select: { token: true },
  });
  await sendPushToTokens(
    rows.map((row) => row.token),
    payload,
  );
}

export async function sendPushToTokens(
  tokens: string[],
  payload: { title: string; body: string; data?: Record<string, string> },
) {
  const unique = [...new Set(tokens.filter(Boolean))];
  if (!unique.length || !ensureApp()) return;

  const data = Object.fromEntries(Object.entries(payload.data ?? {}).map(([key, value]) => [key, String(value)]));
  const stale: string[] = [];
  for (let i = 0; i < unique.length; i += 500) {
    const batch = unique.slice(i, i + 500);
    const response = await getMessaging().sendEachForMulticast({
      tokens: batch,
      notification: { title: payload.title, body: payload.body },
      data,
      android: {
        priority: "high",
        notification: { channelId: CHANNEL_ID },
      },
      apns: {
        payload: { aps: { sound: "default" } },
      },
    });
    response.responses.forEach((item, index) => {
      if (item.success) return;
      const code = item.error?.code || "";
      if (code.includes("registration-token-not-registered") || code.includes("invalid-registration-token")) {
        stale.push(batch[index]);
      }
    });
  }
  if (stale.length) {
    await db.deviceToken.deleteMany({ where: { token: { in: stale } } });
  }
}
