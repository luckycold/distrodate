import { startHostServer } from "./server.js";

const port = Number(process.env.PORT ?? 3000);
const server = await startHostServer(port);

const shutdown = async () => {
  await server.close();
  process.exit(0);
};

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
