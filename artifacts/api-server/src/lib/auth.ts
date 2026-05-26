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
