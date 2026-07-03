import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export type FirewallResult = {
  ok: boolean;
  message: string;
};

const commandExists = async (command: string) => {
  try {
    await execFileAsync("sh", ["-lc", `command -v ${command}`]);
    return true;
  } catch {
    return false;
  }
};

const runElevatedLinux = async (command: string, args: string[]) => {
  if (await commandExists("pkexec")) {
    await execFileAsync("pkexec", [command, ...args]);
    return;
  }

  if (await commandExists("sudo")) {
    await execFileAsync("sudo", [command, ...args]);
    return;
  }

  throw new Error("No Linux privilege escalation helper found");
};

const exposeLinuxPort = async (port: number): Promise<FirewallResult> => {
  try {
    if (await commandExists("firewall-cmd")) {
      await runElevatedLinux("firewall-cmd", ["--permanent", `--add-port=${port}/tcp`]);
      await runElevatedLinux("firewall-cmd", ["--reload"]);

      return {
        ok: true,
        message: `firewalld now allows TCP port ${port}. Try the phone URL again on the same Wi-Fi.`,
      };
    }

    if (await commandExists("ufw")) {
      await runElevatedLinux("ufw", ["allow", `${port}/tcp`, "comment", "DistroDate local phone access"]);

      return {
        ok: true,
        message: `ufw now allows TCP port ${port}. Try the phone URL again on the same Wi-Fi.`,
      };
    }

    return {
      ok: false,
      message: "No supported Linux firewall tool found. Install or configure ufw/firewalld, then allow this app's TCP port.",
    };
  } catch {
    return {
      ok: false,
      message: "Linux did not add the firewall rule. If an authentication prompt appeared, approve it, then try again.",
    };
  }
};

export const exposePortToLocalNetwork = async (port: number): Promise<FirewallResult> => {
  if (process.platform === "linux") {
    return exposeLinuxPort(port);
  }

  if (process.platform !== "win32") {
    return {
      ok: false,
      message: "Automatic firewall exposure is only supported on Windows and Linux. Allow this app's TCP port from your firewall settings.",
    };
  }

  const ruleName = `DistroDate Local Phone Access ${port}`;
  const netshArgs = `advfirewall firewall add rule name="${ruleName}" dir=in action=allow protocol=TCP localport=${port} profile=private`;
  const command = `Start-Process -FilePath "netsh" -ArgumentList '${netshArgs}' -Verb RunAs -Wait`;

  try {
    await execFileAsync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", command], {
      windowsHide: true,
    });

    return {
      ok: true,
      message: `Windows Firewall rule added for TCP port ${port}. Try the phone URL again on the same Wi-Fi.`,
    };
  } catch {
    return {
      ok: false,
      message: "Windows did not add the firewall rule. If a UAC prompt appeared, approve it, then try again.",
    };
  }
};
