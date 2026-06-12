/**
 * Simplified ISO 19794-2 fingerprint minutiae matching.
 * Suitable for admin-panel login with Mantra/Morpho hardware devices.
 *
 * ISO 19794-2 compact card format layout (bytes):
 *   0-3   Magic: "FMR\0" (0x46 0x4D 0x52 0x00)
 *   4-7   Total length (uint32 BE)
 *   8-9   CBEFF product identifier
 *   10-11 Capture equipment compliance / scanner ID
 *   12-13 Image size X (uint16 BE)
 *   14-15 Image size Y (uint16 BE)
 *   16-17 X resolution (uint16 BE)
 *   18-19 Y resolution (uint16 BE)
 *   20    Number of finger views
 *   21    (reserved)
 *
 *   Per finger view header (4 bytes):
 *     0    Finger position code
 *     1    View number / impression type
 *     2    Finger quality
 *     3    Minutiae count (N)
 *
 *   Per minutia (6 bytes):
 *     0-1  type[2bits] + X[14bits]  (uint16 BE)
 *     2-3  (reserved)[2bits] + Y[14bits] (uint16 BE)
 *     4    Angle (0-179, represents 0-360° in 2° steps)
 *     5    Quality
 */

interface Minutia {
  type: number; // 0=unknown,1=ending,2=bifurcation
  x: number;
  y: number;
  angle: number; // 0-179
  quality: number;
}

export function parseISO19794Minutiae(base64Template: string): Minutia[] | null {
  try {
    const buf = Buffer.from(base64Template, "base64");
    if (buf.length < 26) return null;

    // Check magic "FMR\0"
    if (buf[0] !== 0x46 || buf[1] !== 0x4d || buf[2] !== 0x52 || buf[3] !== 0x00) {
      return null;
    }

    const numViews = buf[20];
    if (numViews < 1) return null;

    let offset = 22;
    const minutiae: Minutia[] = [];

    for (let v = 0; v < numViews; v++) {
      if (offset + 4 > buf.length) break;
      // const fingerPos = buf[offset];     // not used
      // const viewNum   = buf[offset + 1]; // not used
      // const quality   = buf[offset + 2]; // not used
      const count = buf[offset + 3];
      offset += 4;

      for (let i = 0; i < count; i++) {
        if (offset + 6 > buf.length) break;
        const w0 = buf.readUInt16BE(offset);
        const w1 = buf.readUInt16BE(offset + 2);
        const type = (w0 >> 14) & 0x3;
        const x = w0 & 0x3fff;
        const y = w1 & 0x3fff;
        const angle = buf[offset + 4];
        const qual = buf[offset + 5];
        minutiae.push({ type, x, y, angle, quality: qual });
        offset += 6;
      }
    }

    return minutiae.length > 0 ? minutiae : null;
  } catch {
    return null;
  }
}

/**
 * Match two sets of minutiae.
 * Returns a score 0-100.  Threshold for acceptance: 40.
 */
export function matchMinutiae(
  enrolled: Minutia[],
  candidate: Minutia[],
  xyTolerance = 16,
  angleTolerance = 20,
): number {
  if (!enrolled.length || !candidate.length) return 0;

  let matchCount = 0;
  const usedCandidate = new Set<number>();

  for (const e of enrolled) {
    let bestDist = Infinity;
    let bestIdx = -1;

    for (let ci = 0; ci < candidate.length; ci++) {
      if (usedCandidate.has(ci)) continue;
      const c = candidate[ci];
      const dx = e.x - c.x;
      const dy = e.y - c.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > xyTolerance) continue;

      let da = Math.abs(e.angle - c.angle);
      if (da > 90) da = 180 - da; // circular diff (180°)
      if (da > angleTolerance) continue;

      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = ci;
      }
    }

    if (bestIdx !== -1) {
      matchCount++;
      usedCandidate.add(bestIdx);
    }
  }

  const score = Math.round(
    (matchCount / Math.max(enrolled.length, candidate.length)) * 100,
  );
  return score;
}

/**
 * Compare two base64 ISO 19794-2 templates.
 * Returns { matched: boolean, score: number, reason: string }
 */
export function compareTemplates(
  enrolledBase64: string,
  candidateBase64: string,
  threshold = 38,
): { matched: boolean; score: number; reason: string } {
  const enrolled = parseISO19794Minutiae(enrolledBase64);
  const candidate = parseISO19794Minutiae(candidateBase64);

  if (!enrolled) return { matched: false, score: 0, reason: "Enrolled template could not be parsed" };
  if (!candidate) return { matched: false, score: 0, reason: "Captured template could not be parsed" };

  const score = matchMinutiae(enrolled, candidate);
  return {
    matched: score >= threshold,
    score,
    reason: score >= threshold ? "Matched" : `Score ${score} below threshold ${threshold}`,
  };
}
