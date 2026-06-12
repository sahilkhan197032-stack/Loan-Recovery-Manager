/**
 * Mantra / Morpho / Idemia RD Service browser helper.
 *
 * How it works:
 *   - RD Service runs as a local Windows service (Idemia L1RD ManagementTool).
 *   - We probe multiple ports and hosts to detect the running service.
 *   - Browsers allow HTTPS → http://localhost (treated as secure context).
 *
 * Supported device families:
 *   Morpho MSO 1300 E3 / MSO 1350 — Idemia L1RD, port 11100, /rd/info + /rd/capture
 *   Mantra MFS100                  — port 11100, /mfs100/info + /mfs100/capture
 *   Generic UIDAI RD Service       — port 11100, /rd/info + /rd/capture
 *   Startek FM220U                 — port 11100, /capture
 */

export interface RDDeviceInfo {
  brand: string;
  model: string;
  serialNo: string;
  host: string;
  port: number;
  endpoint: "mfs100" | "rdservice" | "startek";
}

export interface CaptureResult {
  isoTemplate: string; // base64 encoded PID / ISO template
  quality: number;     // 0–100
  width?: number;
  height?: number;
  bitmapData?: string;
}

const PORTS = [11100, 11101, 11200, 11201, 4500, 4501, 8005, 8000, 8080, 9000];
const HOSTS = ["127.0.0.1", "localhost"];

// Several Morpho / Idemia versions accept different forms — try all
const RD_INFO_XMLS = [
  `<?xml version="1.0"?><DeviceInfo ver="1.0"/>`,
  `<DeviceInfo ver="1.0"/>`,
  `<DeviceInfo/>`,
  ``,
];

// ── PidOptions XML exactly as shown in Idemia L1RD ManagementTool ──────────
// Matches: env="P" fCount="1" fType="0" iCount="" iType="" pCount="" pType=""
//          format="0" pidVer="2.0" timeout="10000" otp="" wadh="" posh=""
const RD_CAPTURE_XML =
  `<PidOptions ver="1.0">` +
  `<Opts env="P" fCount="1" fType="0" iCount="" iType="" pCount="" pType=""` +
  ` format="0" pidVer="2.0" timeout="10000" otp="" wadh="" posh=""/>` +
  `</PidOptions>`;

// Legacy fallback XML (older Mantra / generic UIDAI)
const RD_CAPTURE_XML_LEGACY = `<?xml version="1.0"?>
<PidOptions ver="1.0">
  <Opts fCount="1" fType="0" iCount="0" pCount="0" format="0"
        pidVer="2.0" timeout="10000" posh="UNKNOWN" env="P"/>
</PidOptions>`;

async function tryFetch(
  url: string,
  options?: RequestInit,
  timeout = 2500,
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

function parseRDInfoXml(xml: string, host: string, port: number): RDDeviceInfo {
  const model =
    xml.match(/mi="([^"]+)"/)?.[1] ??
    xml.match(/Model="([^"]+)"/i)?.[1] ??
    "MSO Device";
  const serial =
    xml.match(/dc="([^"]+)"/)?.[1] ??
    xml.match(/SerialNo="([^"]+)"/i)?.[1] ??
    "—";
  const dpId =
    xml.match(/dpId="([^"]+)"/)?.[1] ??
    xml.match(/dp="([^"]+)"/)?.[1] ?? "";
  const brand =
    dpId.toLowerCase().includes("morpho") || dpId.toLowerCase().includes("idemia")
      ? "Morpho"
      : dpId.toLowerCase().includes("mantra")
        ? "Mantra"
        : dpId.toLowerCase().includes("secugen")
          ? "SecuGen"
          : "RD Service";
  return { brand, model, serialNo: serial, host, port, endpoint: "rdservice" };
}

/** Detect any connected RD Service device and return info. */
export async function detectRDDevice(): Promise<RDDeviceInfo | null> {
  for (const host of HOSTS) {
    for (const port of PORTS) {
      // 1. Mantra MFS100 JSON SDK
      const mfs100 = await tryFetch(`http://${host}:${port}/mfs100/info`);
      if (mfs100?.ok) {
        try {
          const data = await mfs100.json();
          return {
            brand: "Mantra",
            model: data.Model ?? data.DeviceName ?? "MFS100",
            serialNo: data.SerialNo ?? data.serialNo ?? "—",
            host,
            port,
            endpoint: "mfs100",
          };
        } catch {}
      }

      // 2. Idemia L1RD / Morpho MSO — GET /rd/info (supported by L1RD ManagementTool)
      const rdGet = await tryFetch(`http://${host}:${port}/rd/info`, { method: "GET" });
      if (rdGet?.ok) {
        const xml = await rdGet.text().catch(() => "");
        if (xml.includes("DeviceInfo") || xml.includes("dpId") || xml.includes("mi=")) {
          return parseRDInfoXml(xml, host, port);
        }
      }

      // 3. POST /rd/info — try multiple XML formats + content-types
      for (const body of RD_INFO_XMLS) {
        for (const ct of ["text/xml", "application/xml"]) {
          const rdPost = await tryFetch(`http://${host}:${port}/rd/info`, {
            method: "POST",
            headers: { "Content-Type": ct },
            body,
          });
          if (rdPost?.ok) {
            const xml = await rdPost.text().catch(() => "");
            return parseRDInfoXml(xml, host, port);
          }
        }
      }

      // 4. Morpho/Idemia device-info alternate path
      const morphoInfo = await tryFetch(`http://${host}:${port}/morphodeviceinfo`);
      if (morphoInfo?.ok) {
        const xml = await morphoInfo.text().catch(() => "");
        return parseRDInfoXml(xml || `<DeviceInfo mi="MSO 1300 E3"/>`, host, port);
      }

      // 5. Startek / generic
      const stRes = await tryFetch(`http://${host}:${port}/capture`, { method: "GET" });
      if (stRes?.ok) {
        return { brand: "Startek", model: "Biometric Device", serialNo: "—", host, port, endpoint: "startek" };
      }
    }
  }
  return null;
}

/** Capture a fingerprint from the detected device. */
export async function captureFingerprint(device: RDDeviceInfo): Promise<CaptureResult> {
  if (device.endpoint === "mfs100") return captureMFS100(device.host, device.port);
  if (device.endpoint === "rdservice") return captureRDService(device.host, device.port);
  return captureStartek(device.host, device.port);
}

// ── Mantra MFS100 JSON SDK ──────────────────────────────────────────────────

async function captureMFS100(host: string, port: number): Promise<CaptureResult> {
  const res = await tryFetch(`http://${host}:${port}/mfs100/capture`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ Quality: 60, TimeOut: 10000 }),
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

// ── Idemia L1RD / Morpho MSO 1300 E3 — UIDAI RD Service ────────────────────
// Uses the exact PidOptions XML format shown in Idemia L1RD ManagementTool.
// RD Service returns an encrypted PID blob; quality is parsed from qScore.

async function captureRDService(host: string, port: number): Promise<CaptureResult> {
  // Try Idemia L1RD PidOptions XML first (matches MSO 1300 E3 exactly)
  let res = await tryFetch(`http://${host}:${port}/rd/capture`, {
    method: "POST",
    headers: { "Content-Type": "text/xml" },
    body: RD_CAPTURE_XML,
  }, 15000);

  // Fallback: legacy XML format for older Mantra / generic RD services
  if (!res?.ok) {
    res = await tryFetch(`http://${host}:${port}/rd/capture`, {
      method: "POST",
      headers: { "Content-Type": "text/xml" },
      body: RD_CAPTURE_XML_LEGACY,
    }, 15000);
  }

  if (!res) throw new Error("RD Service not responding — ensure Idemia L1RD ManagementTool is running");
  if (!res.ok) throw new Error(`RD Service error: ${res.status}`);

  const xml = await res.text();
  const errCode = xml.match(/errCode="([^"]+)"/)?.[1];
  if (errCode && errCode !== "0") {
    const errInfo = xml.match(/errInfo="([^"]+)"/)?.[1] ?? "Capture failed";
    throw new Error(errInfo);
  }

  const quality = parseInt(xml.match(/qScore="([^"]+)"/)?.[1] ?? "0", 10);
  const dataMatch = xml.match(/<Data[^>]*>([\s\S]*?)<\/Data>/);
  const pidData = dataMatch?.[1]?.trim() ?? "";
  if (!pidData) throw new Error("No fingerprint data in response — place finger firmly on scanner");

  return { isoTemplate: btoa(xml), quality };
}

// ── Startek / Generic ───────────────────────────────────────────────────────

async function captureStartek(host: string, port: number): Promise<CaptureResult> {
  const res = await tryFetch(`http://${host}:${port}/capture`, {
    method: "POST",
    headers: { "Content-Type": "text/xml" },
    body: `<?xml version="1.0"?><Capture Quality="60" TimeOut="10000"/>`,
  }, 15000);

  if (!res) throw new Error("Device not responding");
  const xml = await res.text();

  const iso = xml.match(/<ISOTemplate[^>]*>([\s\S]*?)<\/ISOTemplate>/)?.[1]?.trim();
  const quality = parseInt(xml.match(/Quality="([^"]+)"/)?.[1] ?? "0", 10);

  if (!iso) throw new Error("No ISO template in device response");
  return { isoTemplate: iso, quality };
}
