import "dotenv/config";
import http from "node:http";
import { createApp } from "./src/app.ts";
import { attachSocket } from "./src/modules/ecommerce/realtime/socket.ts";

const app = createApp();
const server = http.createServer(app);
attachSocket(server);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log("Socket.io order tracking is ready.");
});

