import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import QRCode from "qrcode";
import type { TunnelStatus } from "../../shared/types.js";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "../..");
const BUNDLED_CLOUDFLARED = path.join(PROJECT_ROOT, "tools", "cloudflared.exe");
const TRY_URL_RE = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i;

class TunnelManager {
  private proc: ChildProcess | null = null;
  private status: TunnelStatus = {
    running: false,
    url: null,
    qrSvg: null,
    localUrl: "http://127.0.0.1:4000",
    startedAt: null,
    error: null,
  };

  setLocalUrl(localUrl: string): void {
    this.status.localUrl = localUrl;
  }

  getStatus(): TunnelStatus {
    return { ...this.status };
  }

  private resolveBinary(): string {
    if (process.platform === "win32" && fs.existsSync(BUNDLED_CLOUDFLARED)) {
      return BUNDLED_CLOUDFLARED;
    }
    return "cloudflared";
  }

  async start(port: number): Promise<TunnelStatus> {
    const localUrl = `http://127.0.0.1:${port}`;
    this.status.localUrl = localUrl;
    if (this.proc && this.status.running) {
      return this.getStatus();
    }

    const bin = this.resolveBinary();
    this.status = {
      running: true,
      url: null,
      qrSvg: null,
      localUrl,
      startedAt: new Date().toISOString(),
      error: null,
    };

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          resolve(this.getStatus());
        }
      };

      const timeout = setTimeout(done, 12000);

      try {
        const child = spawn(bin, ["tunnel", "--url", localUrl, "--no-autoupdate"], {
          stdio: ["ignore", "pipe", "pipe"],
          windowsHide: true,
        });
        this.proc = child;

        const handleOutput = async (chunk: Buffer) => {
          const text = chunk.toString("utf-8");
          const match = text.match(TRY_URL_RE);
          if (match && !this.status.url) {
            const liveUrl = match[0];
            this.status.url = liveUrl;
            try {
              this.status.qrSvg = await QRCode.toString(liveUrl, {
                type: "svg",
                margin: 1,
                width: 220,
                color: { dark: "#111317", light: "#FFFFFF" },
              });
            } catch {
              this.status.qrSvg = null;
            }
            console.log("\n========================================================");
            console.log("  PRINTRIX PRIVATE TUNNEL LIVE (cloudflared)");
            console.log(`  Public URL : ${liveUrl}`);
            console.log(`  Local URL  : ${localUrl}`);
            console.log("========================================================\n");
            clearTimeout(timeout);
            done();
          }
        };

        child.stdout?.on("data", handleOutput);
        child.stderr?.on("data", handleOutput);

        child.on("error", (err) => {
          this.status.running = false;
          this.status.error = `Could not launch cloudflared: ${err.message}`;
          this.proc = null;
          clearTimeout(timeout);
          done();
        });

        child.on("exit", (code) => {
          this.status.running = false;
          if (!this.status.url && code !== 0 && code !== null) {
            this.status.error = `cloudflared exited with code ${code}`;
          }
          this.proc = null;
          clearTimeout(timeout);
          done();
        });
      } catch (err: any) {
        this.status.running = false;
        this.status.error = err?.message || "Failed to launch cloudflared";
        clearTimeout(timeout);
        done();
      }
    });
  }

  stop(): TunnelStatus {
    if (this.proc) {
      try {
        this.proc.kill();
      } catch {
        // ignore
      }
      this.proc = null;
    }
    this.status = {
      ...this.status,
      running: false,
      url: null,
      qrSvg: null,
      startedAt: null,
      error: null,
    };
    return this.getStatus();
  }
}

export const tunnelManager = new TunnelManager();
