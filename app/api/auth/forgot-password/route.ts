import { NextResponse } from "next/server";
import { getAdminCredentials } from "@/lib/auth-store";
import { createOtp } from "@/lib/otp-store";
import { sendOtpEmail } from "@/lib/mail";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = (body.email || "").trim().toLowerCase();

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Please enter your email address." },
        { status: 400 }
      );
    }

    const admin = await getAdminCredentials();
    if (email !== admin.email) {
      return NextResponse.json(
        {
          success: false,
          error: "Access restricted: Only the registered administrator email is eligible for password reset.",
        },
        { status: 403 }
      );
    }

    const otpResult = createOtp(email);
    if (!otpResult.success || !otpResult.otp) {
      return NextResponse.json(
        {
          success: false,
          error: otpResult.error || "Unable to generate verification code. Please wait before retrying.",
          cooldownRemaining: otpResult.cooldownRemaining,
        },
        { status: 429 }
      );
    }

    const mailResult = await sendOtpEmail({
      to: email,
      otp: otpResult.otp,
      expiresInMinutes: 10,
    });

    return NextResponse.json({
      success: true,
      email,
      expiresAt: otpResult.expiresAt,
      simulated: mailResult.simulated,
      message: mailResult.simulated
        ? `Security OTP generated! (Available in server terminal output for testing)`
        : `Security OTP sent to ${email}. Please check your inbox.`,
    });
  } catch (error) {
    console.error("[API AUTH FORGOT-PASSWORD] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process forgot password request." },
      { status: 500 }
    );
  }
}
