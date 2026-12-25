import "server-only";

import nodemailer from "nodemailer";
import type { ContactInput } from "./contact-messages";

const DEFAULT_RECIPIENT = "valent.aditya1210@gmail.com";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatWib(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function buildContactEmail(input: ContactInput, sentAt: Date) {
  const sentLabel = `${formatWib(sentAt)} WIB`;
  const org = input.organization || "-";
  const subject = `[Living Lab] Pesan Baru: ${input.topic} — ${input.name}`;

  const text = [
    "PESAN KOLABORASI BARU — LIVING LAB SUNGAI YOGYAKARTA",
    "======================================================",
    `Waktu         : ${sentLabel}`,
    `Nama          : ${input.name}`,
    `Email         : ${input.email}`,
    `Institusi     : ${org}`,
    `Jalur         : ${input.topic}`,
    "",
    "Pesan:",
    input.message,
    "",
    "---",
    "Pesan ini juga tersimpan di Kotak Masuk Admin (/dashboard/inbox).",
    "Balas email ini untuk langsung membalas ke pengirim.",
  ].join("\n");

  const htmlMessage = escapeHtml(input.message).replace(/\n/g, "<br />");

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f6f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2a23;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f3f6f4;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8e3;box-shadow:0 4px 20px rgba(15,23,19,0.06);">
          <tr>
            <td style="background-color:#0f1713;padding:24px 28px;">
              <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#2dd4bf;">
                Kontak &amp; Sekretariat
              </p>
              <h1 style="margin:8px 0 0;font-size:20px;line-height:1.3;font-weight:700;color:#ffffff;">
                Inisiatif Kolaborasi Baru Masuk
              </h1>
            </td>
          </tr>

          <tr>
            <td style="padding:26px 28px;">
              <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#4a5a50;">
                Seseorang mengirimkan pesan melalui formulir <strong>Mulai Inisiatif Bersama Kami</strong> di situs Living Lab Sungai Yogyakarta.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;background-color:#f8faf8;border:1px solid #e5ebe4;border-radius:10px;overflow:hidden;">
                <tr>
                  <td style="padding:11px 16px;width:145px;font-size:12px;font-weight:600;color:#526157;border-bottom:1px solid #e5ebe4;">Nama Lengkap</td>
                  <td style="padding:11px 16px;font-size:14px;font-weight:600;color:#14201a;border-bottom:1px solid #e5ebe4;">${escapeHtml(input.name)}</td>
                </tr>
                <tr>
                  <td style="padding:11px 16px;font-size:12px;font-weight:600;color:#526157;border-bottom:1px solid #e5ebe4;">Alamat Email</td>
                  <td style="padding:11px 16px;font-size:14px;border-bottom:1px solid #e5ebe4;">
                    <a href="mailto:${escapeHtml(input.email)}" style="color:#1b7a43;text-decoration:none;font-weight:500;">${escapeHtml(input.email)}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding:11px 16px;font-size:12px;font-weight:600;color:#526157;border-bottom:1px solid #e5ebe4;">Institusi / Komunitas</td>
                  <td style="padding:11px 16px;font-size:14px;color:#1f2a23;border-bottom:1px solid #e5ebe4;">${escapeHtml(org)}</td>
                </tr>
                <tr>
                  <td style="padding:11px 16px;font-size:12px;font-weight:600;color:#526157;border-bottom:1px solid #e5ebe4;">Jalur Kolaborasi</td>
                  <td style="padding:11px 16px;font-size:13px;border-bottom:1px solid #e5ebe4;">
                    <span style="display:inline-block;background-color:#eaf4e9;color:#1b7a43;font-weight:600;padding:4px 10px;border-radius:999px;">
                      ${escapeHtml(input.topic)}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:11px 16px;font-size:12px;font-weight:600;color:#526157;">Waktu Kirim</td>
                  <td style="padding:11px 16px;font-size:13px;color:#526157;">${escapeHtml(sentLabel)}</td>
                </tr>
              </table>

              <div style="margin-top:20px;">
                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#526157;">
                  Pesan / Rencana Kerja Sama
                </p>
                <div style="background-color:#ffffff;border:1px solid #dce4dc;border-left:4px solid #1b7a43;border-radius:8px;padding:16px;font-size:14px;line-height:1.7;color:#1f2a23;">
                  ${htmlMessage}
                </div>
              </div>

              <div style="margin-top:24px;">
                <a href="mailto:${escapeHtml(input.email)}?subject=${encodeURIComponent(`Re: ${input.topic} — Living Lab Sungai Yogyakarta`)}" style="display:inline-block;background-color:#1b7a43;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;padding:10px 18px;border-radius:8px;">
                  Balas ke ${escapeHtml(input.name)}
                </a>
              </div>
            </td>
          </tr>

          <tr>
            <td style="background-color:#f8faf8;border-top:1px solid #e5ebe4;padding:16px 28px;font-size:12px;line-height:1.5;color:#6d7a71;">
              Salinan pesan ini juga otomatis masuk ke <strong>Kotak Masuk Admin</strong> (<code>/dashboard/inbox</code>).
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

export async function sendContactNotification(input: ContactInput): Promise<void> {
  const recipient = (process.env.CONTACT_NOTIFY_EMAIL || DEFAULT_RECIPIENT).trim();
  const { subject, text, html } = buildContactEmail(input, new Date());

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();

  if (smtpUser && smtpPass) {
    const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
    const port = Number(process.env.SMTP_PORT || "465");
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM?.trim() || `"Living Lab Sungai Yogyakarta" <${smtpUser}>`,
      to: recipient,
      replyTo: input.email,
      subject,
      text,
      html,
    });
    return;
  }

  if (resendKey) {
    const from = process.env.RESEND_FROM?.trim() || "Living Lab <onboarding@resend.dev>";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        reply_to: input.email,
        subject,
        text,
        html,
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`Resend HTTP ${response.status}: ${detail}`);
    }
    return;
  }

  console.warn(
    "[contact] Email notifikasi ke",
    recipient,
    "dilewati karena SMTP_USER/SMTP_PASS atau RESEND_API_KEY belum diisi di .env.local.",
  );
}
