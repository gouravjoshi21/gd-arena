import nodemailer from "nodemailer";
import { env, isProduction } from "../config/env.js";

const isSmtpConfigured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT ?? 587,
      secure: (env.SMTP_PORT ?? 587) === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null;

if (!isProduction && !transporter) {
  console.warn(
    "[email] SMTP is not configured — emails will be logged to the console. Set SMTP_HOST/SMTP_USER/SMTP_PASS to send real mail."
  );
}

async function sendMail({ to, subject, text, html }) {
  if (!transporter) {
    // Dev fallback: print the message so the flow is observable without a mail server.
    console.log("\n────────── ✉ DEV EMAIL ──────────");
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(text);
    console.log("──────────────────────────────────\n");
    return;
  }

  await transporter.sendMail({ from: env.SMTP_FROM, to, subject, text, html });
}

/**
 * Sends the password reset email containing a one-time reset link.
 */
export async function sendPasswordResetEmail(to, resetLink) {
  const subject = "Reset your GD Arena password";
  const text = `You requested a password reset.\n\nReset your password by visiting:\n${resetLink}\n\nThis link expires in 1 hour. If you didn't request this, you can safely ignore this email.`;
  const html = `
    <div style="font-family: sans-serif; line-height: 1.6">
      <h2>Reset your password</h2>
      <p>You requested a password reset for your GD Arena account.</p>
      <p>
        <a href="${resetLink}" style="display:inline-block;padding:10px 20px;background:#2563eb;color:#fff;border-radius:6px;text-decoration:none">
          Reset password
        </a>
      </p>
      <p style="color:#666">Or copy this link into your browser:<br/>${resetLink}</p>
      <p style="color:#666">This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>
    </div>`;

  await sendMail({ to, subject, text, html });
}
