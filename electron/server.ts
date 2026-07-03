import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exposePortToLocalNetwork } from "./firewall.js";
import { getLanAddress } from "./network.js";
import { launchMockDate } from "./vm/mockProvider.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export type HostServer = {
  port: number;
  localUrl: string;
  networkUrl: string;
  close: () => Promise<void>;
};

export const startHostServer = async (port = 3000): Promise<HostServer> => {
  const app = express();
  const lanAddress = getLanAddress();
  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  const devServerPort = devServerUrl ? new URL(devServerUrl).port : null;
  const localUrl = devServerUrl ?? `http://localhost:${port}`;
  const networkUrl = `http://${lanAddress}:${devServerPort ?? port}`;
  const staticDir = path.resolve(__dirname, "../dist");

  app.use(express.json());

  app.get("/api/host", (_request, response) => {
    response.json({ localUrl, networkUrl });
  });

  app.post("/api/host/expose", async (_request, response) => {
    response.json(await exposePortToLocalNetwork(port));
  });

  app.post("/api/date/start", async (request, response) => {
    const distroId = typeof request.body?.distroId === "string" ? request.body.distroId : null;

    if (!distroId) {
      response.status(400).json({ message: "Missing distroId" });
      return;
    }

    response.json(await launchMockDate({ distroId }));
  });

  app.use(express.static(staticDir));
  app.use((_request, response) => {
    response.sendFile(path.join(staticDir, "index.html"));
  });

  const server = app.listen(port, "0.0.0.0");

  await new Promise<void>((resolve) => server.once("listening", resolve));

  console.log(`DistroDate running locally: ${localUrl}`);
  console.log(`DistroDate phone URL:     ${networkUrl}`);

  return {
    port,
    localUrl,
    networkUrl,
    close: () => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
};
