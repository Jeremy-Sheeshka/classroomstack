// Sending email. With SMTP set up (SMTP_URL and MAIL_FROM), messages go out through it. Without it,
// the log notes that a message couldn't be sent, but never its link or code; a self-hoster resets
// passwords with the admin command. Tests use the memory mailer, which keeps what was "sent".
import nodemailer from 'nodemailer';
import type { Log } from './log.ts';

export interface Mail { to: string; subject: string; text: string }
export interface Mailer { send(mail: Mail): Promise<void> }

export function memoryMailer(): Mailer & { sent: Mail[] } {
  const sent: Mail[] = [];
  return { sent, async send(m) { sent.push(m); } };
}

/** Plain-text mail through SMTP, e.g. SMTP_URL=smtp://user:password@smtp.postmarkapp.com:587. */
export function smtpMailer({ url, from }: { url: string; from: string }, transport: { sendMail(m: object): Promise<unknown> } = nodemailer.createTransport(url)): Mailer {
  return { async send(m) { await transport.sendMail({ from, to: m.to, subject: m.subject, text: m.text }); } };
}

export function logMailer(log: Log): Mailer {
  return { async send(m) { log.warn('email not sent: no email server is set up', { to: m.to, subject: m.subject }); } };
}
