import { app, BrowserWindow } from "electron";
import { startHostServer, type HostServer } from "./server.js";

let hostServer: HostServer | null = null;
let mainWindow: BrowserWindow | null = null;

const createWindow = async () => {
  mainWindow = new BrowserWindow({
    width: 980,
    height: 720,
    title: "DistroDate",
    backgroundColor: "#ffffff",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  const hostUrl = hostServer?.localUrl ?? "http://localhost:3000";

  await mainWindow.loadURL(devUrl ? `${devUrl}?host=1` : `${hostUrl}?host=1`);
};

app.whenReady().then(async () => {
  hostServer = await startHostServer(3000);
  await createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", async () => {
  if (hostServer) await hostServer.close();
});
