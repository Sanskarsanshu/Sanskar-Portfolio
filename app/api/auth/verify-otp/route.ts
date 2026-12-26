import { NextResponse } from "next/server";
import { verifyOtp } from "@/lib/otp-store";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = (body.email || "").trim().toLowerCase();
    const otp = (body.otp || "").trim();

    if (!email || !otp) {
      return NextResponse.json(
        { success: false, error: "Both email and 6-digit verification code are required." },
        { status: 400 }
      );
    }

    const verification = verifyOtp(email, otp);
    if (!verification.success) {
      return NextResponse.json(
        { success: false, error: verification.error || "Invalid verification code." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      email,
      resetToken: verification.resetToken,
      message: "Verification successful! You may now set your new password.",
    });
  } catch (error) {
    console.error("[API AUTH VERIFY-OTP] Error:", error);
    return NextResponse.json(
      { success: false, error: "Verification service failed. Please try again." },
      { status: 500 }
    );
  }
}
