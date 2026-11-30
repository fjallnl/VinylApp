"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";

type ConfirmState = "loading" | "success" | "error";

export default function ConfirmEmailChangePage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [state, setState] = useState<ConfirmState>(token ? "loading" : "error");
  const [message, setMessage] = useState(token ? "Confirming your new email address..." : "This confirmation link is invalid.");

  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    async function confirm() {
      const res = await fetch("/api/user/email/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      if (cancelled) return;

      if (res.ok) {
        setState("success");
        setMessage("Your email address has been updated.");
        return;
      }

      const body = await res.json().catch(() => null);
      setState("error");
      setMessage(typeof body?.error === "string" ? body.error : "This confirmation link is invalid or expired.");
    }

    void confirm();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="p-4 md:p-8 max-w-md mx-auto">
      <div className="bg-surface border border-card rounded-3xl p-6 space-y-5">
        <h1 className="text-xl font-bold uppercase tracking-widest">Confirm Email</h1>
        <div
          className={
            state === "success"
              ? "text-emerald-400 text-xs uppercase tracking-wide font-semibold"
              : state === "error"
                ? "text-red-400 text-xs uppercase tracking-wide font-semibold"
                : "text-muted text-xs uppercase tracking-wide font-semibold flex items-center gap-2"
          }
        >
          {state === "loading" && <Loader2 size={14} className="animate-spin" />}
          {message}
        </div>
        <Link
          href="/settings"
          className="w-full block text-center bg-accent text-accent-fg font-bold text-xs uppercase tracking-widest py-3 rounded-lg hover:bg-accent-hover transition-colors"
        >
          Back to Settings
        </Link>
      </div>
    </div>
  );
}
