import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { encrypt } from "@/lib/auth";
import { updateAdminPassword } from "@/lib/auth-store";
import { validateAndConsumeResetToken } from "@/lib/otp-store";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = (body.email || "").trim().toLowerCase();
    const resetToken = (body.resetToken || "").trim();
    const newPassword = (body.newPassword || "").trim();
    const confirmPassword = (body.confirmPassword || "").trim();

    if (!email || !resetToken || !newPassword) {
      return NextResponse.json(
        { success: false, error: "Missing required password reset fields." },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: "New password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    if (confirmPassword && newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: "Passwords do not match." },
        { status: 400 }
      );
    }

    // Validate the reset token
    const tokenCheck = validateAndConsumeResetToken(email, resetToken);
    if (!tokenCheck.valid) {
      return NextResponse.json(
        { success: false, error: tokenCheck.error || "Invalid or expired reset session." },
        { status: 400 }
      );
    }

    // Persist new password
    const updated = await updateAdminPassword(newPassword);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Failed to persist new password. Please try again." },
        { status: 500 }
      );
    }

    // Issue new authenticated JWT session cookie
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

    return NextResponse.json({
      success: true,
      message: "Password reset successful! Logging you into admin mainframe...",
      redirectUrl: "/admin",
    });
  } catch (error) {
    console.error("[API AUTH RESET-PASSWORD] Error:", error);
    return NextResponse.json(
      { success: false, error: "Password reset service failed. Please try again." },
      { status: 500 }
    );
  }
}
