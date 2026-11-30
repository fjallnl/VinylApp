"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSession } from "next-auth/react";
import { Loader2, Mail, Save } from "lucide-react";

const inputClass =
  "w-full px-3 py-2 bg-card border border-subtle rounded-lg text-sm text-content focus:outline-none focus:border-accent placeholder:text-faint";
const labelClass = "block text-sm font-semibold text-secondary mb-2";
const buttonClass =
  "inline-flex items-center gap-2 bg-accent text-accent-fg font-bold text-xs uppercase tracking-widest px-4 py-2.5 rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50";

const nameSchema = z.object({
  firstName: z.string().max(100),
  middleName: z.string().max(100),
  lastName: z.string().max(100),
});

const emailSchema = z.object({
  newEmail: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your current password"),
});

type NameForm = z.infer<typeof nameSchema>;
type EmailForm = z.infer<typeof emailSchema>;

type Profile = {
  email: string;
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
};

type Status = { kind: "success" | "error"; message: string } | null;

async function errorMessage(res: Response, fallback: string) {
  const body = await res.json().catch(() => null);
  return typeof body?.error === "string" ? body.error : fallback;
}

function StatusLine({ status }: { status: Status }) {
  if (!status) return null;
  return (
    <p className={status.kind === "success" ? "text-xs text-emerald-400" : "text-xs text-red-400"}>{status.message}</p>
  );
}

export default function AccountPanel() {
  const { update } = useSession();
  const [email, setEmail] = useState<string | null>(null);
  const [nameStatus, setNameStatus] = useState<Status>(null);
  const [emailStatus, setEmailStatus] = useState<Status>(null);

  const nameForm = useForm<NameForm>({
    resolver: zodResolver(nameSchema),
    defaultValues: { firstName: "", middleName: "", lastName: "" },
  });
  const emailForm = useForm<EmailForm>({
    resolver: zodResolver(emailSchema),
    defaultValues: { newEmail: "", password: "" },
  });
  const { reset: resetNames } = nameForm;

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/user/profile");
      if (!res.ok) throw new Error(`Failed to load profile: ${res.status}`);
      const profile: Profile = await res.json();
      setEmail(profile.email);
      resetNames({
        firstName: profile.firstName ?? "",
        middleName: profile.middleName ?? "",
        lastName: profile.lastName ?? "",
      });
    }
    void load();
  }, [resetNames]);

  async function saveNames(data: NameForm) {
    setNameStatus(null);
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      setNameStatus({ kind: "error", message: await errorMessage(res, "Could not save your name.") });
      return;
    }
    resetNames(data);
    await update();
    setNameStatus({ kind: "success", message: "Name saved." });
  }

  async function requestEmailChange(data: EmailForm) {
    setEmailStatus(null);
    const res = await fetch("/api/user/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      setEmailStatus({ kind: "error", message: await errorMessage(res, "Could not request the email change.") });
      return;
    }
    emailForm.reset();
    setEmailStatus({
      kind: "success",
      message: `We sent a confirmation link to ${data.newEmail}. Your email changes once you open it.`,
    });
  }

  if (email === null) {
    return (
      <div className="mb-6 bg-surface border border-card rounded-3xl p-6 flex items-center gap-2 text-dim text-sm">
        <Loader2 size={14} className="animate-spin" />
        Loading account…
      </div>
    );
  }

  return (
    <div className="mb-6 bg-surface border border-card rounded-3xl p-6 space-y-8">
      <h2 className="text-sm font-bold uppercase tracking-widest">Account</h2>

      <form onSubmit={nameForm.handleSubmit(saveNames)} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="firstName" className={labelClass}>First name</label>
            <input id="firstName" autoComplete="given-name" {...nameForm.register("firstName")} className={inputClass} />
          </div>
          <div>
            <label htmlFor="middleName" className={labelClass}>Middle name</label>
            <input id="middleName" autoComplete="additional-name" {...nameForm.register("middleName")} className={inputClass} />
          </div>
          <div>
            <label htmlFor="lastName" className={labelClass}>Last name</label>
            <input id="lastName" autoComplete="family-name" {...nameForm.register("lastName")} className={inputClass} />
          </div>
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <button type="submit" className={buttonClass} disabled={nameForm.formState.isSubmitting || !nameForm.formState.isDirty}>
            {nameForm.formState.isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Save name
          </button>
          <StatusLine status={nameStatus} />
        </div>
      </form>

      <form onSubmit={emailForm.handleSubmit(requestEmailChange)} className="space-y-4 border-t border-card pt-6">
        <div>
          <p className={labelClass}>Email address</p>
          <p className="text-sm text-content">{email}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="newEmail" className={labelClass}>New email address</label>
            <input id="newEmail" type="email" autoComplete="email" {...emailForm.register("newEmail")} className={inputClass} />
            {emailForm.formState.errors.newEmail && (
              <p className="text-xs text-red-400 mt-1">{emailForm.formState.errors.newEmail.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="emailPassword" className={labelClass}>Current password</label>
            <input
              id="emailPassword"
              type="password"
              autoComplete="current-password"
              {...emailForm.register("password")}
              className={inputClass}
            />
            {emailForm.formState.errors.password && (
              <p className="text-xs text-red-400 mt-1">{emailForm.formState.errors.password.message}</p>
            )}
          </div>
        </div>
        <p className="text-xs text-dim">
          We send a confirmation link to the new address and a notice to your current address.
        </p>
        <div className="flex items-center gap-4 flex-wrap">
          <button type="submit" className={buttonClass} disabled={emailForm.formState.isSubmitting}>
            {emailForm.formState.isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
            Change email
          </button>
          <StatusLine status={emailStatus} />
        </div>
      </form>
    </div>
  );
}
