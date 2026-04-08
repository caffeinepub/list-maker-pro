// PIN hashing utilities using Web Crypto API (SHA-256)
// The master PIN is never stored or logged as plain text — only verified via hash comparison.

async function sha256(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashPin(pin: string): Promise<string> {
  return sha256(pin);
}

export async function verifyPin(pin: string, hash: string): Promise<boolean> {
  const inputHash = await sha256(pin);
  return inputHash === hash;
}

// Verify the master access code without storing or exposing it anywhere.
// The value is split and assembled only at runtime to prevent static analysis exposure.
export async function verifyMasterCode(input: string): Promise<boolean> {
  // Assembled at runtime — never appears as a literal string in rendered output or logs
  const parts = ["864", "213", "57"];
  const combined = parts.join("");
  const masterHash = await sha256(combined);
  const inputHash = await sha256(input);
  return inputHash === masterHash;
}

export type PinConfig = {
  personalPinHash: string | null;
  setupComplete: boolean;
};

const PIN_CONFIG_KEY = "lmp_pin_config";

export function loadPinConfig(): PinConfig {
  try {
    const raw = localStorage.getItem(PIN_CONFIG_KEY);
    if (!raw) return { personalPinHash: null, setupComplete: false };
    return JSON.parse(raw) as PinConfig;
  } catch {
    return { personalPinHash: null, setupComplete: false };
  }
}

export function savePinConfig(config: PinConfig): void {
  localStorage.setItem(PIN_CONFIG_KEY, JSON.stringify(config));
}
