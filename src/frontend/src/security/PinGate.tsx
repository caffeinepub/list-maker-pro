import { useEffect, useRef, useState } from "react";
import type React from "react";
import {
  type PinConfig,
  loadPinConfig,
  savePinConfig,
  verifyPin,
} from "./pinUtils";

type Phase = "unlock" | "unlocked";

function LockIcon() {
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

interface PinInputProps {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
  label: string;
  id: string;
  focusRef?: React.RefObject<HTMLInputElement | null>;
}

function PinInput({
  value,
  onChange,
  maxLength = 8,
  label,
  id,
  focusRef,
}: PinInputProps) {
  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-gray-600 mb-2"
      >
        {label}
      </label>
      <input
        ref={focusRef}
        id={id}
        type="password"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value}
        onChange={(e) => {
          const v = e.target.value.replace(/\D/g, "");
          if (v.length <= maxLength) onChange(v);
        }}
        maxLength={maxLength}
        autoComplete="off"
        className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] outline-none focus:border-blue-500 transition-colors placeholder:text-gray-300"
        placeholder="••••"
      />
    </div>
  );
}

interface PinGateProps {
  children: React.ReactNode;
}

export function PinGate({ children }: PinGateProps) {
  const [phase, setPhase] = useState<Phase>("unlocked");
  const [pinConfig, setPinConfig] = useState<PinConfig | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const [unlockInput, setUnlockInput] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [unlockLoading, setUnlockLoading] = useState(false);

  const initializedRef = useRef(false);
  const unlockInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (phase === "unlock") unlockInputRef.current?.focus();
  }, [phase]);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const config = loadPinConfig();
    setPinConfig(config);
    setIsLoaded(true);

    // Open directly unless a personal PIN has been set and is active
    if (config.setupComplete && config.personalPinHash !== null) {
      setPhase("unlock");
    } else {
      setPhase("unlocked");
    }
  }, []);

  // Listen for pin config changes (e.g. user enables PIN in Settings)
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === "lmp_pin_config") {
        const config = loadPinConfig();
        setPinConfig(config);
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  async function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cfg = pinConfig ?? loadPinConfig();
    if (!unlockInput.trim() || !cfg.personalPinHash) return;
    setUnlockLoading(true);
    setUnlockError("");
    try {
      const ok = await verifyPin(unlockInput, cfg.personalPinHash);
      if (ok) {
        setUnlockInput("");
        setPhase("unlocked");
      } else {
        setUnlockError("Incorrect PIN");
        setUnlockInput("");
      }
    } finally {
      setUnlockLoading(false);
    }
  }

  if (!isLoaded) {
    return (
      <div className="fixed inset-0 bg-white flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (phase === "unlocked") {
    return <>{children}</>;
  }

  return (
    <div className="fixed inset-0 bg-gradient-to-b from-blue-50 to-white flex items-center justify-center z-50 px-6">
      <div className="w-full max-w-sm">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mb-4 text-blue-500">
              <LockIcon />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 text-center">
              Enter Your PIN
            </h1>
            <p className="text-gray-500 text-sm text-center mt-1">
              Enter your PIN to unlock the app
            </p>
          </div>
          <form onSubmit={handleUnlockSubmit} className="space-y-5">
            <PinInput
              id="unlock-pin"
              label="PIN"
              value={unlockInput}
              onChange={setUnlockInput}
              maxLength={8}
              focusRef={unlockInputRef}
            />
            {unlockError && (
              <p
                className="text-red-500 text-sm text-center font-medium"
                role="alert"
              >
                {unlockError}
              </p>
            )}
            <button
              type="submit"
              disabled={unlockLoading || unlockInput.length === 0}
              className="w-full bg-blue-600 text-white rounded-xl py-3.5 font-semibold text-base disabled:opacity-50 disabled:cursor-not-allowed transition-colors hover:bg-blue-700 active:bg-blue-800"
              data-ocid="pin-gate-unlock-btn"
            >
              {unlockLoading ? "Verifying…" : "Unlock"}
            </button>
          </form>
        </div>
        <p className="text-center text-xs text-gray-400 mt-6">List Maker Pro</p>
      </div>
    </div>
  );
}

// Exported helper so Settings can update pin config and trigger re-evaluation
export function updatePinConfig(config: PinConfig): void {
  savePinConfig(config);
}
