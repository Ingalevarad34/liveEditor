import http from "http";
import { Server } from "socket.io";
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDb } from "./config/db.js";
import { registerSocketHandlers } from "./sockets/index.js";
import { ensureStarterProblems } from "./services/problem.service.js";

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: env.clientUrls,
    credentials: true
  }
});

registerSocketHandlers(io);

async function bootstrap() {
  await connectDb();
  await ensureStarterProblems();

  httpServer.listen(env.port, () => {
    console.log(`Server running on port ${env.port}`);
  });
}

bootstrap().catch((error) => {
  console.error("Failed to bootstrap server", error);
  process.exit(1);
});
