import nodemailer from "nodemailer";

let transporter: nodemailer.Transporter | null = null;

function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 587);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

/**
 * Sends an email through SMTP (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM).
 * Without SMTP settings the message is printed to the server log instead, so the
 * flow can still be tested locally.
 */
export async function sendMail({ to, subject, text, html }: { to: string; subject: string; text: string; html?: string }) {
  if (!smtpConfigured()) {
    console.warn(`[mailer] SMTP is not configured. Email to ${to}: ${subject}\n${text}`);
    return;
  }
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });
}
