import nodemailer, { type Transporter } from "nodemailer";

type VerificationEmailParams = {
  to: string;
  name?: string | null;
  verificationUrl: string;
};

export class MailerConfigurationError extends Error {}

let transporter: Transporter | null = null;

function getRequiredEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new MailerConfigurationError(`Missing required environment variable: ${name}`);
  }
  return value;
}

function getSmtpPort() {
  const port = Number(process.env.SMTP2GO_PORT ?? "587");
  if (!Number.isInteger(port) || port <= 0) {
    throw new MailerConfigurationError("SMTP2GO_PORT must be a positive integer");
  }
  return port;
}

function getTransporter() {
  if (transporter) return transporter;

  const host = getRequiredEnv("SMTP2GO_HOST");
  const user = getRequiredEnv("SMTP2GO_USER");
  const pass = getRequiredEnv("SMTP2GO_PASS");
  const port = getSmtpPort();

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  return transporter;
}

export function getAppBaseUrl() {
  const rawBaseUrl = process.env.APP_BASE_URL ?? process.env.NEXTAUTH_URL;
  if (!rawBaseUrl) {
    throw new MailerConfigurationError("APP_BASE_URL or NEXTAUTH_URL must be configured");
  }

  const baseUrl = new URL(rawBaseUrl);
  if (process.env.NODE_ENV === "production" && baseUrl.protocol !== "https:") {
    throw new MailerConfigurationError("APP_BASE_URL/NEXTAUTH_URL must use https in production");
  }

  return baseUrl;
}

export function buildVerificationUrl(token: string) {
  const url = new URL("/register/verify", getAppBaseUrl());
  url.searchParams.set("token", token);
  return url.toString();
}

export async function sendVerificationEmail({ to, name, verificationUrl }: VerificationEmailParams) {
  const from = getRequiredEnv("SMTP_FROM");
  const greeting = greetingFor(name);

  await getTransporter().sendMail({
    from,
    to,
    subject: "Verify your Vinyl Collection account",
    text: `${greeting}

Please verify your email address to activate your account:
${verificationUrl}

If you did not create this account, you can ignore this email.`,
    html: `<p>${greeting}</p>
<p>Please verify your email address to activate your account:</p>
<p><a href="${verificationUrl}">${verificationUrl}</a></p>
<p>If you did not create this account, you can ignore this email.</p>`,
  });
}

export function buildEmailChangeUrl(token: string) {
  const url = new URL("/settings/verify-email", getAppBaseUrl());
  url.searchParams.set("token", token);
  return url.toString();
}

function greetingFor(name?: string | null) {
  const safeName = name?.trim();
  return safeName ? `Hi ${safeName},` : "Hi,";
}

export async function sendEmailChangeConfirmation({ to, name, verificationUrl }: VerificationEmailParams) {
  const from = getRequiredEnv("SMTP_FROM");
  const greeting = greetingFor(name);

  await getTransporter().sendMail({
    from,
    to,
    subject: "Confirm your new Vinyl Collection email address",
    text: `${greeting}

Please confirm this address as the new email address for your Vinyl Collection account:
${verificationUrl}

If you did not request this change, you can ignore this email.`,
    html: `<p>${greeting}</p>
<p>Please confirm this address as the new email address for your Vinyl Collection account:</p>
<p><a href="${verificationUrl}">${verificationUrl}</a></p>
<p>If you did not request this change, you can ignore this email.</p>`,
  });
}

export async function sendEmailChangeNotice({ to, name }: { to: string; name?: string | null }) {
  const from = getRequiredEnv("SMTP_FROM");
  const greeting = greetingFor(name);

  await getTransporter().sendMail({
    from,
    to,
    subject: "Email change requested for your Vinyl Collection account",
    text: `${greeting}

A change of the email address for your Vinyl Collection account was requested. The change only takes effect once the new address is confirmed.

If this was not you, contact an administrator.`,
    html: `<p>${greeting}</p>
<p>A change of the email address for your Vinyl Collection account was requested. The change only takes effect once the new address is confirmed.</p>
<p>If this was not you, contact an administrator.</p>`,
  });
}
