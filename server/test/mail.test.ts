// Email through SMTP (here a stand-in transport that keeps the message), and the payment-failed note.
import { describe, it, expect } from 'vitest';
import nodemailer from 'nodemailer';
import { smtpMailer } from '../src/mail.ts';
import { loadConfig } from '../src/config.ts';

describe('email', () => {
  it('sends plain-text mail from the configured sender', async () => {
    const transport = nodemailer.createTransport({ jsonTransport: true });
    const sent: string[] = [];
    const mailer = smtpMailer({ url: 'smtp://localhost', from: 'Classroom Stack <hello@classroomstack.com>' }, { sendMail: async (m: object) => { const info = await transport.sendMail(m); sent.push(String(info.message)); return info; } });
    await mailer.send({ to: 'teacher@school.ca', subject: 'Hello', text: 'Plain words.' });
    const msg = JSON.parse(sent[0]!);
    expect(msg).toMatchObject({ subject: 'Hello', text: 'Plain words.' });
    expect(msg.from.address).toBe('hello@classroomstack.com');
    expect(msg.to[0].address).toBe('teacher@school.ca');
  });
  it('is set up from SMTP_URL and MAIL_FROM', () => {
    expect(loadConfig({ SMTP_URL: 'smtps://user:pw@smtp.example.ca:465', MAIL_FROM: 'Classroom Stack <hi@example.ca>' }).smtp).toEqual({ url: 'smtps://user:pw@smtp.example.ca:465', from: 'Classroom Stack <hi@example.ca>' });
    expect(loadConfig({}).smtp).toBeNull();
    expect(() => loadConfig({ SMTP_URL: 'http://nope' })).toThrow(/SMTP_URL/);
  });
});
