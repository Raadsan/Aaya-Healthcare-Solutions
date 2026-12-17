import "dotenv/config";
import http from "node:http";
import { createApp } from "./src/app.ts";
import { attachSocket } from "./src/modules/ecommerce/realtime/socket.ts";

const app = createApp();
const server = http.createServer(app);
attachSocket(server);

const PORT = Number(process.env.PORT || 9009);
const HOST = process.env.HOST || "0.0.0.0";

server.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
  console.log("Socket.io order tracking is ready.");
});

