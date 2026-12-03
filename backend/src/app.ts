import path from "node:path";
import express from "express";
import cors from "cors";
import routes from "./routes/index.ts";
import { errorMiddleware, notFoundMiddleware } from "./middleware/errorMiddleware.ts";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  app.get("/", (_req, res) => {
    res.json({ success: true, message: "Ecommerce API is running" });
  });

  app.use("/api", routes);
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);
  return app;
}
