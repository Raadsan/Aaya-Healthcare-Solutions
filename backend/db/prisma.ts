import "dotenv/config";
import mariadb from "mariadb";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client.ts";

function databaseConfig() {
  const connection = process.env.DATABASE_URL;
  if (!connection) {
    throw new Error("DATABASE_URL is not configured");
  }
  const url = new URL(connection);
  return {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ""),
    connectionLimit: 10,
    connectTimeout: 20000,
    acquireTimeout: 20000,
    prepareCacheLength: 0,
  };
}

export const pool = mariadb.createPool(databaseConfig());
pool.on("error", (error) => {
  console.error("MySQL pool error:", error.message);
});

const adapter = new PrismaMariaDb(pool as any);
const prisma = new PrismaClient({ adapter });

export default prisma;
