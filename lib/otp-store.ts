import crypto from "crypto";

export interface OtpRecord {
  email: string;
  otp: string;
  createdAt: number;
  expiresAt: number;
  attempts: number;
  verified: boolean;
  resetToken?: string;
  resetTokenExpiresAt?: number;
}

// In-memory global store (persists across API requests in Node runtime)
const globalForOtp = global as unknown as { otpStore: Map<string, OtpRecord> };
if (!globalForOtp.otpStore) {
  globalForOtp.otpStore = new Map<string, OtpRecord>();
}
const otpStore = globalForOtp.otpStore;

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const RESET_TOKEN_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 25 * 1000; // 25 seconds cooldown between sends

/**
 * Creates and stores a fresh 6-digit OTP for the given email
 */
export function createOtp(email: string): {
  success: boolean;
  otp?: string;
  expiresAt?: number;
  cooldownRemaining?: number;
  error?: string;
} {
  const cleanEmail = email.trim().toLowerCase();
  const now = Date.now();
  const existing = otpStore.get(cleanEmail);

  // Check resend cooldown
  if (existing && now - existing.createdAt < RESEND_COOLDOWN_MS) {
    const cooldownRemaining = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.createdAt)) / 1000);
    return {
      success: false,
      cooldownRemaining,
      error: `Please wait ${cooldownRemaining}s before requesting a new code.`,
    };
  }

  // Generate 6-digit numeric OTP (100000 - 999999)
  const otpNumber = crypto.randomInt(100000, 1000000);
  const otp = otpNumber.toString();
  const expiresAt = now + OTP_EXPIRY_MS;

  otpStore.set(cleanEmail, {
    email: cleanEmail,
    otp,
    createdAt: now,
    expiresAt,
    attempts: 0,
    verified: false,
  });

  return { success: true, otp, expiresAt };
}

/**
 * Verifies the 6-digit OTP for the email
 */
export function verifyOtp(
  email: string,
  userOtp: string
): { success: boolean; resetToken?: string; error?: string } {
  const cleanEmail = email.trim().toLowerCase();
  const record = otpStore.get(cleanEmail);
  const now = Date.now();

  if (!record) {
    return { success: false, error: "No OTP found for this email. Please request a new code." };
  }

  if (now > record.expiresAt) {
    otpStore.delete(cleanEmail);
    return { success: false, error: "OTP has expired. Please request a new code." };
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    otpStore.delete(cleanEmail);
    return { success: false, error: "Too many failed attempts. Please request a new OTP." };
  }

  const cleanUserOtp = (userOtp || "").trim();
  if (cleanUserOtp !== record.otp) {
    record.attempts += 1;
    const remaining = MAX_ATTEMPTS - record.attempts;
    return {
      success: false,
      error: `Invalid verification code. ${remaining} attempts remaining.`,
    };
  }

  // OTP verified! Generate secure reset token
  const resetToken = crypto.randomBytes(32).toString("hex");
  record.verified = true;
  record.resetToken = resetToken;
  record.resetTokenExpiresAt = now + RESET_TOKEN_EXPIRY_MS;

  return { success: true, resetToken };
}

/**
 * Validates and consumes the reset token for password update
 */
export function validateAndConsumeResetToken(
  email: string,
  resetToken: string
): { valid: boolean; error?: string } {
  const cleanEmail = email.trim().toLowerCase();
  const record = otpStore.get(cleanEmail);
  const now = Date.now();

  if (!record || !record.verified || !record.resetToken) {
    return { valid: false, error: "Verification required before resetting password." };
  }

  if (!record.resetTokenExpiresAt || now > record.resetTokenExpiresAt) {
    otpStore.delete(cleanEmail);
    return { valid: false, error: "Password reset session has expired. Please verify OTP again." };
  }

  if (record.resetToken !== resetToken) {
    return { valid: false, error: "Invalid password reset token." };
  }

  // Single-use: remove after successful validation
  otpStore.delete(cleanEmail);
  return { valid: true };
}
