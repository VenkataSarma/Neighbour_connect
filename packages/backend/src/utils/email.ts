import nodemailer from 'nodemailer';

const EMAIL_HOST = process.env.SMTP_HOST || process.env.EMAIL_HOST || 'smtp.gmail.com';
const EMAIL_PORT = parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT || '587', 10);
const EMAIL_USER = process.env.SMTP_USER || process.env.EMAIL_USER;
const EMAIL_PASS = process.env.SMTP_PASS || process.env.EMAIL_PASS;
const EMAIL_FROM = process.env.EMAIL_FROM || 'Sahavaas <noreply@sahavaas.app>';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const ADMIN_URL = process.env.ADMIN_URL || 'http://localhost:5174';
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'venkatasarma13@gmail.com';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

let transporter: nodemailer.Transporter | null = null;

const createTransporter = (): nodemailer.Transporter | null => {
  if (!EMAIL_USER || !EMAIL_PASS) {
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: EMAIL_HOST,
      port: EMAIL_PORT,
      secure: EMAIL_PORT === 465,
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS,
      },
    });
  }

  return transporter;
};

/**
 * In development, surface the action link in the server logs so the auth flow
 * can be exercised without a working SMTP account. Never log links (which
 * contain one-time tokens) in production.
 */
const logDevLink = (label: string, to: string, url: string): void => {
  if (IS_PRODUCTION) return;
  console.log(`\n📧 [dev-email] ${label} for ${to}\n   ${url}\n`);
};

const deliver = async (
  label: string,
  to: string,
  mailOptions: nodemailer.SendMailOptions,
  devUrl: string
): Promise<void> => {
  const transport = createTransporter();

  if (!transport) {
    if (IS_PRODUCTION) {
      console.warn(`⚠️  Email is not configured; skipped "${label}" to ${to}.`);
    }
    logDevLink(label, to, devUrl);
    return;
  }

  try {
    await transport.sendMail(mailOptions);
    console.log(`✅ ${label} sent to ${to}`);
  } catch (error) {
    // A bad SMTP password should not break registration/reset requests. Log the
    // failure, and in development still provide the link so the flow is usable.
    console.error(`❌ Error sending ${label}:`, error);
    logDevLink(label, to, devUrl);
  }
};

export const sendVerificationEmail = async (
  to: string,
  name: string,
  token: string
): Promise<void> => {
  const verificationUrl = `${CLIENT_URL}/verify-email?token=${token}`;

  const mailOptions: nodemailer.SendMailOptions = {
    from: EMAIL_FROM,
    to,
    subject: 'Verify Your Email - Sahavaas',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #167D5A;">Welcome to Sahavaas!</h2>
        <p>Hi ${name},</p>
        <p>Thank you for signing up! Please verify your email address to get started.</p>
        <div style="margin: 30px 0;">
          <a href="${verificationUrl}" style="background-color: #167D5A; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Verify Email
          </a>
        </div>
        <p>Or copy and paste this link into your browser:</p>
        <p style="color: #666; font-size: 14px;">${verificationUrl}</p>
        <p style="color: #999; font-size: 12px; margin-top: 40px;">
          If you didn't create an account, please ignore this email.
        </p>
      </div>
    `,
  };

  await deliver('Verification email', to, mailOptions, verificationUrl);
};

export const sendPasswordResetEmail = async (
  to: string,
  name: string,
  token: string
): Promise<void> => {
  const resetUrl = `${CLIENT_URL}/reset-password?token=${token}`;

  const mailOptions: nodemailer.SendMailOptions = {
    from: EMAIL_FROM,
    to,
    subject: 'Password Reset Request - Sahavaas',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #167D5A;">Password Reset Request</h2>
        <p>Hi ${name},</p>
        <p>We received a request to reset your password. Click the button below to create a new password:</p>
        <div style="margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: #167D5A; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p>Or copy and paste this link into your browser:</p>
        <p style="color: #666; font-size: 14px;">${resetUrl}</p>
        <p style="color: #999; font-size: 12px; margin-top: 40px;">
          This link will expire in 1 hour. If you didn't request a password reset, please ignore this email.
        </p>
      </div>
    `,
  };

  await deliver('Password reset email', to, mailOptions, resetUrl);
};

export const sendActivityNotificationEmail = async (
  to: string,
  name: string,
  activityTitle: string,
  message: string
): Promise<void> => {
  const activityUrl = `${CLIENT_URL}/activities`;

  const mailOptions: nodemailer.SendMailOptions = {
    from: EMAIL_FROM,
    to,
    subject: `Activity Update: ${activityTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #167D5A;">Activity Update</h2>
        <p>Hi ${name},</p>
        <p>${message}</p>
        <p><strong>Activity:</strong> ${activityTitle}</p>
        <div style="margin: 30px 0;">
          <a href="${activityUrl}" style="background-color: #167D5A; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
            View Activities
          </a>
        </div>
      </div>
    `,
  };

  await deliver('Activity notification email', to, mailOptions, activityUrl);
};

/** Notify the Sahavaas owner when someone submits the Contact page form. */
export const sendContactNotificationEmail = async (
  name: string,
  email: string,
  description: string
): Promise<void> => {
  const adminUrl = `${ADMIN_URL.replace(/\/+$/, '')}/admin/contact-messages`;
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeDescription = escapeHtml(description).replace(/\r?\n/g, '<br />');

  const mailOptions: nodemailer.SendMailOptions = {
    from: EMAIL_FROM,
    to: CONTACT_EMAIL,
    replyTo: email,
    subject: `New Contact Message from ${name} - Sahavaas`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #167D5A;">New Contact Message - Sahavaas</h2>
        <p>A visitor submitted the contact form on Sahavaas.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr>
            <td style="padding: 8px 0; color: #64748b; width: 100px;"><strong>Name</strong></td>
            <td style="padding: 8px 0;">${safeName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #64748b;"><strong>Email</strong></td>
            <td style="padding: 8px 0;"><a href="mailto:${safeEmail}">${safeEmail}</a></td>
          </tr>
        </table>
        <p style="color: #64748b;"><strong>Message</strong></p>
        <div style="padding: 16px; background: #f8fafc; border-left: 4px solid #167D5A; border-radius: 4px; white-space: pre-wrap;">
          ${safeDescription}
        </div>
        <div style="margin: 30px 0;">
          <a href="${adminUrl}" style="background-color: #167D5A; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Review in Admin Panel
          </a>
        </div>
      </div>
    `,
    text: `New Contact Message - Sahavaas\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${description}\n\nReview in admin panel: ${adminUrl}`,
  };

  await deliver('Contact notification email', CONTACT_EMAIL, mailOptions, adminUrl);
};
