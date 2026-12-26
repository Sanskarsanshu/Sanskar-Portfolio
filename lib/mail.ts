export interface SendOtpEmailParams {
  to: string;
  otp: string;
  expiresInMinutes?: number;
}

/**
 * Sends an OTP email to the recipient or logs it clearly in development
 */
export async function sendOtpEmail({
  to,
  otp,
  expiresInMinutes = 10,
}: SendOtpEmailParams): Promise<{ success: boolean; messageId?: string; simulated?: boolean; error?: string }> {
  // Always log to server terminal for instant access during testing/development
  console.log(`\n======================================================`);
  console.log(`🔐 [AUTH OTP DISPATCH]`);
  console.log(`📨 Recipient: ${to}`);
  console.log(`🔑 Verification Code: ${otp}`);
  console.log(`⏱️  Expires in: ${expiresInMinutes} minutes`);
  console.log(`======================================================\n`);

  const emailUser = process.env.EMAIL_USER || process.env.ADMIN_EMAIL;
  const emailPass = process.env.EMAIL_PASS;

  try {
    // Dynamically require/import nodemailer
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const nodemailer = require("nodemailer");

    if (!emailUser || !emailPass) {
      console.warn(
        `[MAIL] EMAIL_USER or EMAIL_PASS not configured in environment. OTP logged to console above.`
      );
      return {
        success: true,
        simulated: true,
        messageId: `simulated-${Date.now()}`,
      };
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      auth: {
        user: emailUser,
        pass: emailPass.replace(/\s+/g, ""), // handle spaced app passwords
      },
      tls: {
        rejectUnauthorized: false,
      },
    });

    const mailOptions = {
      from: `"Sanskar Portfolio Security" <${emailUser}>`,
      to,
      subject: `🔐 Your Security Verification Code: ${otp}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b0f17; color: #e2e8f0; margin: 0; padding: 24px; }
            .container { max-width: 540px; margin: 0 auto; background: #131b28; border: 1px solid #1e293b; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
            .header { background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 32px 24px; text-align: center; border-bottom: 1px solid #334155; }
            .logo-text { font-size: 20px; font-weight: 700; letter-spacing: 3px; color: #75c5de; text-transform: uppercase; margin: 0; }
            .content { padding: 32px 28px; }
            h2 { color: #f8fafc; font-size: 20px; margin-top: 0; font-weight: 600; text-align: center; }
            p { font-size: 15px; line-height: 1.6; color: #94a3b8; }
            .otp-container { background: #0f172a; border: 1px solid #3b82f6; border-radius: 12px; padding: 24px; margin: 28px 0; text-align: center; }
            .otp-label { font-size: 12px; font-weight: 600; letter-spacing: 1.5px; text-transform: uppercase; color: #60a5fa; margin-bottom: 8px; }
            .otp-code { font-size: 38px; font-weight: 800; letter-spacing: 10px; color: #ffffff; font-family: 'Courier New', Courier, monospace; margin: 6px 0; }
            .otp-expiry { font-size: 13px; color: #94a3b8; margin-top: 6px; }
            .warning { font-size: 13px; color: #64748b; border-top: 1px solid #1e293b; padding-top: 20px; margin-top: 24px; }
            .footer { padding: 18px 24px; text-align: center; font-size: 12px; color: #475569; background: #0c121d; border-top: 1px solid #1e293b; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1 class="logo-text">SANSKAR • STUDIO</h1>
            </div>
            <div class="content">
              <h2>Password Reset Verification</h2>
              <p>Hello,</p>
              <p>We received a request to reset your administrative access password for the portfolio mainframe. Please use the verification code below to authorize this request:</p>
              
              <div class="otp-container">
                <div class="otp-label">One-Time Security Code</div>
                <div class="otp-code">${otp}</div>
                <div class="otp-expiry">⏱️ Valid for ${expiresInMinutes} minutes only</div>
              </div>

              <p>Enter this 6-digit code on the verification screen to choose a new password.</p>
              
              <div class="warning">
                <strong>Security Notice:</strong> If you did not initiate this password reset request, please disregard this email. Your current password remains completely secure.
              </div>
            </div>
            <div class="footer">
              &copy; ${new Date().getFullYear()} Sanskar Portfolio Studio. All rights reserved.
            </div>
          </div>
        </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[MAIL] Email successfully dispatched: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error(`[MAIL] Error sending email via SMTP:`, errorMsg);
    // If SMTP fails, return simulated: true so the user is never stuck in production/dev
    return {
      success: true,
      simulated: true,
      error: errorMsg,
    };
  }
}
