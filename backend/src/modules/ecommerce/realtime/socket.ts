                                                                                                                                                                                                                                              import { Server } from "socket.io";
import prisma from "../../../../db/prisma.ts";
import { verifyAccessToken } from "../../../shared/token.ts";

let io;

export function attachSocket(server) {
  io = new Server(server, {
    cors: { origin: true, credentials: true },
  });

  io.use((socket, next) => {
    try {
      const header = socket.handshake.headers.authorization;
      const token = socket.handshake.auth?.token || (header?.startsWith("Bearer ") ? header.slice(7).trim() : "");
      if (!token) return next(new Error("Authentication required"));
      const payload = verifyAccessToken(token);
      const userId = Number(payload.sub);
      if (!Number.isInteger(userId) || userId <= 0) return next(new Error("Invalid or expired token"));
      socket.userId = userId;
      next();
    } catch {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", async (socket) => {
    socket.join(`user:${socket.userId}`);
    try {
      const user = await prisma.user.findUnique({
        where: { id: socket.userId },
        select: { id: true, isActive: true, customer: { select: { id: true } } },
      });
      if (!user?.isActive) {
        socket.disconnect(true);
        return;
      }
      if (user.customer?.id) socket.join(`customer:${user.customer.id}`);
    } catch (error) {
      console.error("Socket join failed:", error.message);
    }
  });

  return io;
}

export function emitToUser(userId, event, payload) {
  io?.to(`user:${userId}`).emit(event, payload);
}

export function emitToUsers(userIds, event, payload) {
  for (const userId of new Set(userIds.filter(Boolean))) {
    emitToUser(userId, event, payload);
  }
}

export function emitToCustomer(customerId, event, payload) {
  if (!customerId) return;
  io?.to(`customer:${customerId}`).emit(event, payload);
}
