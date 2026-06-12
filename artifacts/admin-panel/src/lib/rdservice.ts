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
 *   Morpho MSO 1300/1350/1300 E3 (port 11100, /rd/info + /rd/capture)
 *   Mantra / Generic RD Service (port 11100, /rd/info + /rd/capture)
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

// Morpho MSO 1300 E3 / MSO 1350 always use 11100; others may vary
const PORTS = [11100, 11101, 11200, 11201, 4500, 4501, 8005, 8000, 8080, 9000];
const HOSTS = ["127.0.0.1", "localhost"];

// Several Morpho MSO versions accept both forms
const RD_INFO_XMLS = [
  `<?xml version="1.0"?><DeviceInfo ver="1.0"/>`,
  `<DeviceInfo ver="1.0"/>`,
  `<DeviceInfo/>`,
  ``,
];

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

function parseRDInfoXml(xml: string, port: number): RDDeviceInfo {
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
  const brand = dpId.toLowerCase().includes("morpho") || dpId.toLowerCase().includes("idemia")
    ? "Morpho"
    : dpId.toLowerCase().includes("mantra")
      ? "Mantra"
      : dpId.toLowerCase().includes("secugen")
        ? "SecuGen"
        : "RD Service";
  return { brand, model, serialNo: serial, port, endpoint: "rdservice" };
}

/** Detect any connected RD Service device and return info. */
export async function detectRDDevice(): Promise<RDDeviceInfo | null> {
  for (const host of HOSTS) {
    for (const port of PORTS) {
      // 1. Try Mantra MFS100 SDK endpoint (JSON)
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

      // 2. Try Morpho MSO / standard UIDAI RD Service — GET first (MSO 1300 E3 supports it)
      const rdGet = await tryFetch(`http://${host}:${port}/rd/info`, { method: "GET" });
      if (rdGet?.ok) {
        const xml = await rdGet.text().catch(() => "");
        if (xml.includes("DeviceInfo") || xml.includes("dpId") || xml.includes("mi=")) {
          return parseRDInfoXml(xml, port);
        }
      }

      // 3. Try POST with multiple XML body formats (Morpho MSO 1300 E3 / MSO 1350 / Mantra)
      for (const body of RD_INFO_XMLS) {
        for (const contentType of ["text/xml", "application/xml"]) {
          const rdPost = await tryFetch(`http://${host}:${port}/rd/info`, {
            method: "POST",
            headers: { "Content-Type": contentType },
            body,
          });
          if (rdPost?.ok) {
            const xml = await rdPost.text().catch(() => "");
            return parseRDInfoXml(xml, port);
          }
        }
      }

      // 4. Try Morpho MSO device-info endpoint used by some SDK versions
      const morphoInfo = await tryFetch(`http://${host}:${port}/morphodeviceinfo`);
      if (morphoInfo?.ok) {
        const xml = await morphoInfo.text().catch(() => "");
        return parseRDInfoXml(xml || `<DeviceInfo mi="MSO 1300 E3"/>`, port);
      }

      // 5. Try Startek / generic capture endpoint
      const stRes = await tryFetch(`http://${host}:${port}/capture`, { method: "GET" });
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
