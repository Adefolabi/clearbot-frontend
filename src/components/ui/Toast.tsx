"use client";

/* ─────────────────────────────────────────────
   CLEARBOT — Toast notification system
   Provides ToastProvider (wraps the app) and
   useToast() hook. Toasts auto-dismiss after 4 s,
   spring in from the top and show an icon for
   success / error / warning.
   ───────────────────────────────────────────── */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, CheckCircle2, X, XCircle, type LucideIcon } from "lucide-react";
import type { ToastItem } from "@/types";

interface ToastContextValue {
  addToast: (message: string, type?: ToastItem["type"]) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Exit animation is handled by <AnimatePresence>, so removal is immediate.
  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, type: ToastItem["type"] = "error") => {
      const id = `toast-${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, message, type }]);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <ToastList toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within <ToastProvider>");
  return ctx;
}

/* ─── Toast list overlay ─────────────────────── */

function ToastList({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 top-4 z-[9999] flex flex-col items-center gap-2 px-4"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ─── Individual toast card ──────────────────── */

const LOOKS: Record<ToastItem["type"], { Icon: LucideIcon; color: string }> = {
  success: { Icon: CheckCircle2,  color: "var(--success)" },
  error:   { Icon: XCircle,       color: "var(--error)" },
  warning: { Icon: AlertTriangle, color: "var(--warning)" },
};

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { Icon, color } = LOOKS[toast.type];

  useEffect(() => {
    timerRef.current = setTimeout(() => onDismiss(toast.id), 4000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [toast.id, onDismiss]);

  return (
    <motion.div
      layout
      role="alert"
      initial={{ opacity: 0, y: -16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.96, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[14px] border border-cb-border bg-cb-surface px-4 py-3 shadow-card"
    >
      <Icon size={16} aria-hidden="true" className="mt-[1px] shrink-0" style={{ color }} />
      <p className="flex-1 font-body text-[13px] leading-snug text-cb-primary">
        {toast.message}
      </p>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(toast.id)}
        className="mt-0.5 shrink-0 text-cb-secondary transition-colors hover:text-cb-primary"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </motion.div>
  );
}
