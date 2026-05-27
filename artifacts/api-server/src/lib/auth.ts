import crypto from "crypto";

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "ayij_salt_2024").digest("hex");
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

export function generateLoanId(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `AYIJ-${num}`;
}

export function generateAgentUsername(name: string): string {
  const parts = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  const base = parts.slice(0, 2).join(".");
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${base}${suffix}`;
}

export function generateAgentPassword(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `Agent@${digits}`;
}
