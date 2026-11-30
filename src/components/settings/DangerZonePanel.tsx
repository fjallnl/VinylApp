"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { signOut } from "next-auth/react";
import { Loader2, Trash2 } from "lucide-react";

const inputClass =
  "w-full px-3 py-2 bg-card border border-subtle rounded-lg text-sm text-content focus:outline-none focus:border-red-400 placeholder:text-faint";
const labelClass = "block text-sm font-semibold text-secondary mb-2";
const dangerButtonClass =
  "inline-flex items-center gap-2 border border-red-500 text-red-400 font-bold text-xs uppercase tracking-widest px-4 py-2.5 rounded-lg hover:bg-red-500 hover:text-white transition-colors disabled:opacity-50";

const deleteSchema = z.object({
  password: z.string().min(1, "Enter your current password"),
  confirm: z.string().refine((value): boolean => value === "DELETE", "Type DELETE to confirm"),
});

type DeleteForm = z.infer<typeof deleteSchema>;

export default function DangerZonePanel() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<DeleteForm>({
    resolver: zodResolver(deleteSchema),
    defaultValues: { password: "", confirm: "" },
  });

  async function deleteAccount(data: DeleteForm) {
    setError(null);
    const res = await fetch("/api/user/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(typeof body?.error === "string" ? body.error : "Could not delete your account.");
      return;
    }
    await signOut({ callbackUrl: "/login" });
  }

  return (
    <div className="mt-6 bg-surface border border-red-500/40 rounded-3xl p-6 space-y-4">
      <h2 className="text-sm font-bold uppercase tracking-widest text-red-400">Danger Zone</h2>
      <p className="text-sm text-secondary">
        Deleting your account permanently removes your records, wantlist and cover images. This cannot be undone.
      </p>

      {!open ? (
        <button type="button" className={dangerButtonClass} onClick={() => setOpen(true)}>
          <Trash2 size={14} />
          Delete account
        </button>
      ) : (
        <form onSubmit={handleSubmit(deleteAccount)} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="deletePassword" className={labelClass}>Current password</label>
              <input
                id="deletePassword"
                type="password"
                autoComplete="current-password"
                {...register("password")}
                className={inputClass}
              />
              {formState.errors.password && <p className="text-xs text-red-400 mt-1">{formState.errors.password.message}</p>}
            </div>
            <div>
              <label htmlFor="deleteConfirm" className={labelClass}>Type DELETE to confirm</label>
              <input id="deleteConfirm" autoComplete="off" {...register("confirm")} className={inputClass} />
              {formState.errors.confirm && <p className="text-xs text-red-400 mt-1">{formState.errors.confirm.message}</p>}
            </div>
          </div>
          <div className="flex items-center gap-4 flex-wrap">
            <button type="submit" className={dangerButtonClass} disabled={formState.isSubmitting}>
              {formState.isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              Permanently delete
            </button>
            <button
              type="button"
              className="text-xs uppercase tracking-widest text-dim hover:text-content transition-colors"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            {error && <p className="text-xs text-red-400">{error}</p>}
          </div>
        </form>
      )}
    </div>
  );
}
