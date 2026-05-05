import nodemailer from 'nodemailer';
import { env } from '../config/env';

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_SECURE,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS
  }
});

export const sendVerificationEmail = async (email: string, token: string, name: string): Promise<void> => {
  const url = `${env.CLIENT_URL}/verify-email?token=${encodeURIComponent(token)}`;
  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: email,
    subject: 'Verify your Smart Tracker account',
    html: `<p>Hi ${name},</p><p>Please verify your account by clicking the link below:</p><p><a href="${url}">${url}</a></p><p>If you didn\'t request this, ignore this email.</p>`
  });
};
