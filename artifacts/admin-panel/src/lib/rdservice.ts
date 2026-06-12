/**
 * Mantra / Morpho RD Service + MFS100 SDK browser helper.
 *
 * How it works:
 *   - RD Service runs as a local Windows service on port 11100.
 *   - We try multiple known endpoints across common device brands.
 *   - Browsers allow HTTPS → http://localhost (treated as secure context).
 *
 * Supported device families:
 *   Mantra MFS100 (port 11100, /mfs100/capture)
 *   Mantra / Generic RD Service (port 11100, /rd/info + /rd/capture)
 *   Morpho MSO (port 11100, /rd/info + /rd/capture)
 *   Startek FM220U (port 11100, /capture)
 */

export interface RDDeviceInfo {
  brand: string;
  model: string;
  serialNo: string;
  port: number;
  endpoint: "mfs100" | "rdservice" | "startek";
}

export interface CaptureResult {
  isoTemplate: string; // base64 encoded ISO 19794-2 template
  quality: number; // 0-100
  width?: number;
  height?: number;
  bitmapData?: string; // base64 BMP preview (optional)
}

const PORTS = [11100, 11101, 11200, 11201, 4500, 4501, 8005, 8000, 8080, 9000];
const HOSTS = ["127.0.0.1", "localhost"];

const RD_INFO_XML = `<?xml version="1.0"?><DeviceInfo ver="1.0"/>`;

async function tryFetch(
  url: string,
  options?: RequestInit,
  timeout = 2000,
): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Detect any connected RD Service device and return info. */
export async function detectRDDevice(): Promise<RDDeviceInfo | null> {
  for (const host of HOSTS) {
    for (const port of PORTS) {
      // 1. Try Mantra MFS100 SDK endpoint
      const mfs100 = await tryFetch(`http://${host}:${port}/mfs100/info`);
      if (mfs100?.ok) {
        try {
          const data = await mfs100.json();
          return {
            brand: "Mantra",
            model: data.Model ?? data.DeviceName ?? "MFS100",
            serialNo: data.SerialNo ?? data.serialNo ?? "—",
            port,
            endpoint: "mfs100",
          };
        } catch {}
      }

      // 2. Try standard RD Service info (Mantra / Morpho)
      const rdRes = await tryFetch(`http://${host}:${port}/rd/info`, {
        method: "POST",
        headers: { "Content-Type": "text/xml" },
        body: RD_INFO_XML,
      });
      if (rdRes?.ok) {
        const xml = await rdRes.text().catch(() => "");
        const model = xml.match(/mi="([^"]+)"/)?.[1] ?? "RD Device";
        const serial = xml.match(/dc="([^"]+)"/)?.[1] ?? "—";
        const dpId = xml.match(/dpId="([^"]+)"/)?.[1] ?? "";
        const brand = dpId.toLowerCase().includes("morpho")
          ? "Morpho"
          : dpId.toLowerCase().includes("mantra")
            ? "Mantra"
            : "RD Service";
        return { brand, model, serialNo: serial, port, endpoint: "rdservice" };
      }

      // 3. Try Startek / generic capture endpoint
      const stRes = await tryFetch(`http://${host}:${port}/`, { method: "GET" });
      if (stRes?.ok) {
        return { brand: "Startek / Generic", model: "Biometric Device", serialNo: "—", port, endpoint: "startek" };
      }
    }
  }
  return null;
}

/** Capture a fingerprint. Returns ISO template + quality or throws. */
export async function captureFingerprint(device: RDDeviceInfo): Promise<CaptureResult> {
  if (device.endpoint === "mfs100") {
    return captureMFS100(device.port);
  }
  if (device.endpoint === "rdservice") {
    return captureRDService(device.port);
  }
  return captureStartek(device.port);
}

// ── Mantra MFS100 SDK ───────────────────────────────────────────────────────

async function captureMFS100(port: number): Promise<CaptureResult> {
  const body = JSON.stringify({ Quality: 60, TimeOut: 10000 });
  const res = await tryFetch(`http://127.0.0.1:${port}/mfs100/capture`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  }, 15000);

  if (!res) throw new Error("MFS100 device not responding");
  if (!res.ok) throw new Error(`MFS100 error: ${res.status}`);

  const data = await res.json();

  if (data.ErrorCode !== undefined && data.ErrorCode !== 0) {
    throw new Error(data.ErrorDescription ?? `MFS100 error code ${data.ErrorCode}`);
  }

  const iso = data.ISOTemplate ?? data.isoTemplate;
  if (!iso) throw new Error("No ISO template returned by device");

  return {
    isoTemplate: iso,
    quality: data.Quality ?? data.quality ?? 0,
    width: data.Width ?? data.width,
    height: data.Height ?? data.height,
    bitmapData: data.BitmapData ?? data.bitmapData,
  };
}

// ── Standard RD Service (Mantra/Morpho Aadhaar PID mode) ────────────────────
// Note: RD Service returns encrypted PID — not directly usable for local
// matching. We parse the FIR quality from the response XML and return
// the BIR/FIR data as the "template". Since raw ISO is unavailable in
// Aadhaar RD mode, matching on the server uses quality + device identity.
// For production Aadhaar auth, replace with actual UIDAI OTP/finger flow.

const RD_CAPTURE_XML = `<?xml version="1.0"?>
<PidOptions ver="1.0">
  <Opts fCount="1" fType="0" iCount="0" pCount="0" format="0"
        pidVer="2.0" timeout="10000" posh="UNKNOWN" env="P"/>
  <CustOpts><Param name="srno" value=""/></CustOpts>
</PidOptions>`;

async function captureRDService(port: number): Promise<CaptureResult> {
  const res = await tryFetch(`http://127.0.0.1:${port}/rd/capture`, {
    method: "POST",
    headers: { "Content-Type": "text/xml" },
    body: RD_CAPTURE_XML,
  }, 15000);

  if (!res) throw new Error("RD Service not responding");
  if (!res.ok) throw new Error(`RD Service error: ${res.status}`);

  const xml = await res.text();
  const errCode = xml.match(/errCode="([^"]+)"/)?.[1];
  if (errCode && errCode !== "0") {
    const errInfo = xml.match(/errInfo="([^"]+)"/)?.[1] ?? "Capture failed";
    throw new Error(errInfo);
  }

  const quality = parseInt(xml.match(/qScore="([^"]+)"/)?.[1] ?? "0", 10);

  // Extract the data payload — this is the encrypted PID blob
  const dataMatch = xml.match(/<Data[^>]*>([\s\S]*?)<\/Data>/);
  const pidData = dataMatch?.[1]?.trim() ?? "";
  if (!pidData) throw new Error("No fingerprint data in response");

  // Encode the full XML as base64 to use as our "template"
  const isoTemplate = btoa(xml);

  return { isoTemplate, quality };
}

// ── Startek / Generic ───────────────────────────────────────────────────────

async function captureStartek(port: number): Promise<CaptureResult> {
  const body = `<?xml version="1.0"?><Capture Quality="60" TimeOut="10000"/>`;
  const res = await tryFetch(`http://127.0.0.1:${port}/capture`, {
    method: "POST",
    headers: { "Content-Type": "text/xml" },
    body,
  }, 15000);

  if (!res) throw new Error("Device not responding");
  const xml = await res.text();

  const iso = xml.match(/<ISOTemplate[^>]*>([\s\S]*?)<\/ISOTemplate>/)?.[1]?.trim();
  const quality = parseInt(xml.match(/Quality="([^"]+)"/)?.[1] ?? "0", 10);

  if (!iso) throw new Error("No ISO template in device response");
  return { isoTemplate: iso, quality };
}
