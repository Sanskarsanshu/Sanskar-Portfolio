"use server";

import { cookies } from "next/headers";
import { encrypt, decrypt } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  getAdminCredentials,
  verifyAdminCredentials,
  updateAdminPassword,
} from "@/lib/auth-store";
import {
  createOtp,
  verifyOtp,
  validateAndConsumeResetToken,
} from "@/lib/otp-store";
import { sendOtpEmail } from "@/lib/mail";

export async function login(prevState: unknown, formData: FormData) {
  const email = (formData.get("email") as string || "").trim().toLowerCase();
  const password = formData.get("password") as string || "";

  if (!email || !password) {
    return { success: false, error: "Please enter both email and password." };
  }

  const isValid = await verifyAdminCredentials(email, password);

  if (isValid) {
    // Generate JWT Session
    const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    const session = await encrypt({ user: "admin", email, expires });

    // Save session in cookie
    const cookieStore = await cookies();
    cookieStore.set("session", session, {
      expires,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return { success: true };
  } else {
    return { success: false, error: "Invalid credentials. Please verify your email and password." };
  }
}

/**
 * Server Action: Request OTP for password reset
 */
export async function requestOtp(prevState: unknown, formData: FormData) {
  const email = (formData.get("email") as string || "").trim().toLowerCase();
  if (!email) {
    return { success: false, error: "Please enter your email address." };
  }

  const admin = await getAdminCredentials();
  if (email !== admin.email) {
    return {
      success: false,
      error: `Access denied. Password reset is restricted to registered administrator email.`,
    };
  }

  const otpResult = createOtp(email);
  if (!otpResult.success || !otpResult.otp) {
    return {
      success: false,
      error: otpResult.error || "Unable to generate verification code. Please try again later.",
      cooldownRemaining: otpResult.cooldownRemaining,
    };
  }

  // Send the email via nodemailer / fallback logger
  const emailResult = await sendOtpEmail({
    to: email,
    otp: otpResult.otp,
    expiresInMinutes: 10,
  });

  return {
    success: true,
    email,
    expiresAt: otpResult.expiresAt,
    simulated: emailResult.simulated,
    message: emailResult.simulated
      ? `Verification code generated! (Logged in server console for testing)`
      : `Verification code sent to ${email}. Please check your inbox.`,
  };
}

/**
 * Server Action: Verify OTP code
 */
export async function verifyOtpAction(prevState: unknown, formData: FormData) {
  const email = (formData.get("email") as string || "").trim().toLowerCase();
  const otp = (formData.get("otp") as string || "").trim();

  if (!email || !otp) {
    return { success: false, error: "Please provide both email and verification code." };
  }

  const result = verifyOtp(email, otp);
  if (!result.success) {
    return { success: false, error: result.error || "Invalid verification code." };
  }

  return {
    success: true,
    email,
    resetToken: result.resetToken,
    message: "Code verified successfully! You may now set your new password.",
  };
}

/**
 * Server Action: Reset password with verified reset token
 */
export async function resetPasswordAction(prevState: unknown, formData: FormData) {
  const email = (formData.get("email") as string || "").trim().toLowerCase();
  const resetToken = (formData.get("resetToken") as string || "").trim();
  const newPassword = (formData.get("newPassword") as string || "").trim();
  const confirmPassword = (formData.get("confirmPassword") as string || "").trim();

  if (!email || !resetToken || !newPassword) {
    return { success: false, error: "All fields are required." };
  }

  if (newPassword.length < 6) {
    return { success: false, error: "Password must be at least 6 characters long." };
  }

  if (confirmPassword && newPassword !== confirmPassword) {
    return { success: false, error: "Passwords do not match." };
  }

  // Validate the reset token
  const tokenValidation = validateAndConsumeResetToken(email, resetToken);
  if (!tokenValidation.valid) {
    return { success: false, error: tokenValidation.error || "Invalid or expired reset session." };
  }

  // Update password in persistent storage
  const updated = await updateAdminPassword(newPassword);
  if (!updated) {
    return { success: false, error: "Failed to persist new password. Please try again." };
  }

  // Automatically log the user in
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const session = await encrypt({ user: "admin", email, expires });
  const cookieStore = await cookies();
  cookieStore.set("session", session, {
    expires,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  return {
    success: true,
    message: "Password updated successfully! Authenticating you into admin mainframe...",
  };
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
  redirect("/login");
}

export async function getSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get("session")?.value;
  if (!session) return null;
  return await decrypt(session);
}

