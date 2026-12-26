"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type AuthMode = "login" | "forgot_email" | "forgot_otp" | "forgot_new_password";

function LoginFormInner() {
  const containerRef = useRef<HTMLDivElement>(null);
  const searchParams = useSearchParams();
  const rawFrom = searchParams.get("from") || "/admin";
  const fromPath = rawFrom.startsWith("/") && !rawFrom.startsWith("//") ? rawFrom : "/admin";

  // Mode & Form state
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("iamsanskar92@gmail.com");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password state
  const [resetEmail, setResetEmail] = useState("iamsanskar92@gmail.com");
  const [otpCode, setOtpCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Status & feedback
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  // Spotlight position
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 500, y: 350 });

  // Cooldown countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // Ultra-smooth GPU-accelerated mouse spotlight
  useEffect(() => {
    let rafId: number;
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;

    const handleMouseMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
    };

    const updateLoop = () => {
      // Lerp smoothing
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;

      if (containerRef.current) {
        containerRef.current.style.setProperty("--mx", `${currentX}px`);
        containerRef.current.style.setProperty("--my", `${currentY}px`);
      }

      rafId = requestAnimationFrame(updateLoop);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    rafId = requestAnimationFrame(updateLoop);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // Dynamic headline based on active mode
  const getHeadline = () => {
    switch (mode) {
      case "forgot_email":
        return "Verify your administrator email to recover access.";
      case "forgot_otp":
        return "Enter the 6-digit security code sent to your inbox.";
      case "forgot_new_password":
        return "Set your new secure password to access mainframe.";
      default:
        return "Access the studio mainframe to edit the journey.";
    }
  };

  const words = getHeadline().split(" ");

  // 1. Fast Login Handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in both email and password.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Authentication failed. Please verify your credentials.");
        setLoading(false);
        return;
      }

      setSuccessMsg("Access Granted. Launching mainframe...");
      
      // Full navigation ensures fresh session cookie + clean RSC tree without router.refresh() race
      setTimeout(() => {
        window.location.assign(fromPath);
      }, 450);
    } catch {
      setError("Connection error. Please check your network and retry.");
      setLoading(false);
    }
  };

  // 2. Request OTP Handler
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      setError("Please enter your administrator email.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Failed to dispatch verification code.");
        setLoading(false);
        return;
      }

      setSuccessMsg(data.message || `Verification code sent to ${resetEmail}!`);
      setMode("forgot_otp");
      setCooldown(30);
      setLoading(false);
    } catch {
      setError("Failed to request verification code. Please check your network.");
      setLoading(false);
    }
  };

  // 3. Verify OTP Handler
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.length < 6) {
      setError("Please enter the complete 6-digit code.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail, otp: otpCode }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Invalid or expired verification code.");
        setLoading(false);
        return;
      }

      setResetToken(data.resetToken);
      setSuccessMsg(data.message || "Code verified! Please create your new password.");
      setMode("forgot_new_password");
      setLoading(false);
    } catch {
      setError("Verification failed. Please try again.");
      setLoading(false);
    }
  };

  // 4. Reset Password Handler
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: resetEmail,
          resetToken,
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Password update failed. Please try again.");
        setLoading(false);
        return;
      }

      setSuccessMsg("Password successfully reset! Authenticating into mainframe...");
      setTimeout(() => {
        window.location.assign(fromPath);
      }, 450);
    } catch {
      setError("Network error while updating password.");
      setLoading(false);
    }
  };

  return (
    <div className="showcase-wrapper" ref={containerRef}>
      {/* SPLASH ANIMATION */}
      <div className="splash" id="splash">
        <div className="splash-row splash-row-top">
          <div className="splash-box"></div>
          <div className="splash-box"></div>
          <div className="splash-box"></div>
          <div className="splash-box"></div>
          <div className="splash-box"></div>
        </div>
        <div className="splash-row splash-row-bottom">
          <div className="splash-box"></div>
          <div className="splash-box"></div>
          <div className="splash-box"></div>
          <div className="splash-box"></div>
          <div className="splash-box"></div>
        </div>
      </div>

      {/* TOP HEADER: LOGO & BACK TO SITE */}
      <header className="showcase-header pointer-events-auto">
        <Link href="/" className="logo-link" aria-label="Home">
          <img
            src="https://framerusercontent.com/images/VMcS7YYTM5PXfXvlHc9u3hSCMM.svg"
            alt="Logo"
            className="w-8 h-8"
          />
          <span className="logo-tag">STUDIO MAINFRAME</span>
        </Link>

        <Link href="/" className="return-btn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          <span>Return to Live Site</span>
        </Link>
      </header>

      {/* HERO SECTION */}
      <main className="hero pointer-events-auto">
        {/* Giant Watermark Text behind image */}
        <div className="hero-big-text creator-text-animate">
          <h2>SANSKAR</h2>
        </div>

        {/* Base Ambient Background Image */}
        <div
          className="hero-base-img hero-image-animate"
          style={{
            backgroundImage:
              "url('https://soft-zoom-63098134.figma.site/_assets/v11/5c9f982199fde1d9b85a20e5396f0fa7bacaf9a3.png?w=2560')",
          }}
        />

        {/* Dynamic GPU Spotlight Reveal Layer */}
        <div
          className="hero-reveal-img"
          style={{
            backgroundImage:
              "url('https://soft-zoom-63098134.figma.site/_assets/v11/6be2165e31648955b4e071f4cf2a50bc572b9bfd.png?w=1536')",
          }}
        />

        {/* Authentication Interactive Content */}
        <div className="hero-content">
          <div className="hero-content-inner">
            <h1 className="hero-headline" id="headline" key={mode}>
              {words.map((word, i) => (
                <span
                  key={`${mode}-${i}`}
                  className="word-reveal"
                  style={{ animationDelay: `${0.05 + i * 0.03}s` }}
                >
                  {word}
                </span>
              ))}
            </h1>

            {/* Error / Success Feedback Pills */}
            {error && (
              <div className="auth-alert error-alert" role="alert">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="auth-alert success-alert" role="status">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <span>{successMsg}</span>
              </div>
            )}

            {/* ===================== 1. LOGIN FORM ===================== */}
            {mode === "login" && (
              <form onSubmit={handleLogin} className="login-form cta-animate">
                <div className="input-group">
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder=" "
                    required
                    className="login-input"
                    autoComplete="username"
                  />
                  <label htmlFor="email" className="login-label">
                    Email Address
                  </label>
                </div>

                <div className="input-group">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder=" "
                    required
                    className="login-input"
                    autoComplete="current-password"
                  />
                  <label htmlFor="password" className="login-label">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="password-toggle-btn"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                <div className="login-meta-row">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSuccessMsg(null);
                      setResetEmail(email || "iamsanskar92@gmail.com");
                      setMode("forgot_email");
                    }}
                    className="forgot-link-btn"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  className="cta-btn"
                  style={{ marginTop: "4px" }}
                  disabled={loading}
                >
                  <span className="cta-btn-bg" />
                  <span className="cta-btn-text">
                    {loading ? "Authenticating..." : "Authenticate"}
                  </span>
                  <span className="cta-btn-circle">
                    {loading ? (
                      <div className="spinner" />
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M5 13L13 5M13 5H6M13 5V12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                </button>
              </form>
            )}

            {/* ===================== 2. FORGOT PASSWORD ===================== */}
            {mode === "forgot_email" && (
              <form onSubmit={handleRequestOtp} className="login-form cta-animate">
                <div className="input-group">
                  <input
                    type="email"
                    id="resetEmail"
                    name="resetEmail"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder=" "
                    required
                    className="login-input"
                    autoComplete="email"
                  />
                  <label htmlFor="resetEmail" className="login-label">
                    Registered Admin Email
                  </label>
                </div>

                <button
                  type="submit"
                  className="cta-btn"
                  style={{ marginTop: "4px" }}
                  disabled={loading}
                >
                  <span className="cta-btn-bg" />
                  <span className="cta-btn-text">
                    {loading ? "Dispatching OTP..." : "Send Security Code"}
                  </span>
                  <span className="cta-btn-circle">
                    {loading ? (
                      <div className="spinner" />
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M5 13L13 5M13 5H6M13 5V12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                </button>

                <div className="back-link-row">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSuccessMsg(null);
                      setMode("login");
                    }}
                    className="back-btn-text"
                  >
                    ← Back to Login
                  </button>
                </div>
              </form>
            )}

            {/* ===================== 3. VERIFY OTP ===================== */}
            {mode === "forgot_otp" && (
              <form onSubmit={handleVerifyOtp} className="login-form cta-animate">
                <div className="input-group">
                  <input
                    type="text"
                    id="otpCode"
                    name="otpCode"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder=" "
                    required
                    maxLength={6}
                    className="login-input otp-input"
                    autoComplete="one-time-code"
                  />
                  <label htmlFor="otpCode" className="login-label">
                    6-Digit Verification Code
                  </label>
                </div>

                <div className="login-meta-row">
                  <span className="text-xs text-[#555]">Sent to {resetEmail}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      if (cooldown <= 0) handleRequestOtp(e);
                    }}
                    disabled={cooldown > 0 || loading}
                    className={`forgot-link-btn ${cooldown > 0 ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
                  </button>
                </div>

                <button
                  type="submit"
                  className="cta-btn"
                  style={{ marginTop: "4px" }}
                  disabled={loading || otpCode.length < 6}
                >
                  <span className="cta-btn-bg" />
                  <span className="cta-btn-text">
                    {loading ? "Verifying..." : "Verify Code"}
                  </span>
                  <span className="cta-btn-circle">
                    {loading ? (
                      <div className="spinner" />
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M5 13L13 5M13 5H6M13 5V12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                </button>

                <div className="back-link-row">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSuccessMsg(null);
                      setMode("forgot_email");
                    }}
                    className="back-btn-text"
                  >
                    ← Change Email
                  </button>
                </div>
              </form>
            )}

            {/* ===================== 4. RESET PASSWORD ===================== */}
            {mode === "forgot_new_password" && (
              <form onSubmit={handleResetPassword} className="login-form cta-animate">
                <div className="input-group">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    id="newPassword"
                    name="newPassword"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder=" "
                    required
                    className="login-input"
                    autoComplete="new-password"
                  />
                  <label htmlFor="newPassword" className="login-label">
                    New Secure Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="password-toggle-btn"
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                    tabIndex={-1}
                  >
                    {showNewPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                <div className="input-group">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    id="confirmPassword"
                    name="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder=" "
                    required
                    className="login-input"
                    autoComplete="new-password"
                  />
                  <label htmlFor="confirmPassword" className="login-label">
                    Confirm New Password
                  </label>
                </div>

                <button
                  type="submit"
                  className="cta-btn"
                  style={{ marginTop: "4px" }}
                  disabled={loading}
                >
                  <span className="cta-btn-bg" />
                  <span className="cta-btn-text">
                    {loading ? "Updating..." : "Update & Enter Mainframe"}
                  </span>
                  <span className="cta-btn-circle">
                    {loading ? (
                      <div className="spinner" />
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M5 13L13 5M13 5H6M13 5V12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                </button>

                <div className="back-link-row">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSuccessMsg(null);
                      setMode("login");
                    }}
                    className="back-btn-text"
                  >
                    ← Back to Login
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <style jsx global>{`
        .showcase-wrapper {
          --mx: 50vw;
          --my: 50vh;
          position: fixed;
          inset: 0;
          width: 100vw;
          height: 100vh;
          background: #e4e4e4;
          color: #111111;
          overflow: hidden;
          z-index: 100;
        }

        .showcase-header {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          height: 80px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 28px;
          z-index: 50;
        }

        .logo-link {
          display: flex;
          align-items: center;
          gap: 12px;
          text-decoration: none;
        }

        .logo-tag {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.18em;
          color: #111111;
          opacity: 0.8;
          text-transform: uppercase;
        }

        .return-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          font-weight: 500;
          color: #111111;
          background: rgba(255, 255, 255, 0.45);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(17, 17, 17, 0.12);
          border-radius: 9999px;
          padding: 8px 16px;
          text-decoration: none;
          transition: all 0.25s ease;
        }
        .return-btn:hover {
          background: rgba(255, 255, 255, 0.8);
          border-color: rgba(17, 17, 17, 0.25);
          transform: translateX(-3px);
        }

        /* ===== SPLASH ===== */
        .splash {
          position: fixed;
          inset: 0;
          width: 100vw;
          height: 100vh;
          z-index: 9999;
          pointer-events: none;
          overflow: hidden;
          animation: splashHide 0.3s ease forwards;
          animation-delay: 1.1s;
        }
        .splash-row {
          display: flex;
          width: 100%;
          height: 50%;
        }
        .splash-box {
          width: 20%;
          height: 100%;
          background: #75c5de;
        }
        .splash-row-top .splash-box {
          animation: splashTop 0.85s cubic-bezier(0.96, -0.02, 0.38, 1.01) forwards;
        }
        .splash-row-bottom .splash-box {
          animation: splashBottom 0.85s cubic-bezier(0.96, -0.02, 0.38, 1.01) forwards;
        }
        .splash-box:nth-child(1) { animation-delay: 0s; }
        .splash-box:nth-child(2) { animation-delay: 0.04s; }
        .splash-box:nth-child(3) { animation-delay: 0.08s; }
        .splash-box:nth-child(4) { animation-delay: 0.12s; }
        .splash-box:nth-child(5) { animation-delay: 0.16s; }

        @keyframes splashTop {
          from { transform: translateY(0%); }
          to { transform: translateY(-100%); }
        }
        @keyframes splashBottom {
          from { transform: translateY(0%); }
          to { transform: translateY(100%); }
        }
        @keyframes splashHide {
          to { opacity: 0; visibility: hidden; }
        }

        /* ===== HERO ===== */
        .hero {
          position: relative;
          width: 100%;
          height: 100vh;
          overflow: hidden;
          background: #e4e4e4;
        }

        .hero-big-text {
          position: absolute;
          bottom: -30px;
          left: 0;
          right: 0;
          z-index: 2;
          pointer-events: none;
          width: 100%;
          text-align: center;
        }
        @media (min-width: 768px) {
          .hero-big-text {
            bottom: -40px;
          }
        }
        .hero-big-text h2 {
          font-weight: 500;
          color: #f4f1e8;
          line-height: 80%;
          letter-spacing: -0.04em;
          white-space: nowrap;
          font-size: clamp(60px, 14vw, 350px);
          user-select: none;
        }

        .hero-base-img {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-repeat: no-repeat;
          background-position: 60% center;
          z-index: 5;
        }
        @media (min-width: 768px) {
          .hero-base-img {
            background-position: center;
          }
        }

        /* GPU accelerated spotlight reveal without heavy canvas loop */
        .hero-reveal-img {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-repeat: no-repeat;
          background-position: 60% center;
          z-index: 7;
          pointer-events: none;
          -webkit-mask-image: radial-gradient(
            circle 260px at var(--mx, 50%) var(--my, 50%),
            rgba(0, 0, 0, 1) 0%,
            rgba(0, 0, 0, 0.75) 45%,
            rgba(0, 0, 0, 0.2) 75%,
            transparent 100%
          );
          mask-image: radial-gradient(
            circle 260px at var(--mx, 50%) var(--my, 50%),
            rgba(0, 0, 0, 1) 0%,
            rgba(0, 0, 0, 0.75) 45%,
            rgba(0, 0, 0, 0.2) 75%,
            transparent 100%
          );
          -webkit-mask-repeat: no-repeat;
          mask-repeat: no-repeat;
        }
        @media (min-width: 768px) {
          .hero-reveal-img {
            background-position: center;
          }
        }

        .hero-content {
          position: relative;
          z-index: 10;
          display: flex;
          flex-direction: column;
          justify-content: center;
          width: 100%;
          max-width: 1600px;
          height: 100%;
          margin: 0 auto;
          padding: 100px 24px 40px 24px;
          pointer-events: none;
        }
        @media (min-width: 768px) {
          .hero-content {
            padding: 140px 60px 80px 60px;
          }
        }

        .hero-content-inner {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 20px;
          width: 100%;
          max-width: 480px;
          pointer-events: auto;
        }

        .hero-headline {
          font-size: 22px;
          font-weight: 500;
          line-height: 120%;
          letter-spacing: -0.02em;
          color: #111111;
          min-height: 54px;
        }
        @media (min-width: 768px) {
          .hero-headline {
            font-size: 28px;
          }
        }

        .word-reveal {
          opacity: 0;
          display: inline-block;
          margin-right: 0.3em;
          animation: wordReveal 0.35s ease forwards;
        }

        @keyframes wordReveal {
          from {
            opacity: 0;
            transform: translateY(8px);
            filter: blur(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0);
          }
        }

        /* ===== ALERTS ===== */
        .auth-alert {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 16px;
          border-radius: 14px;
          font-size: 13px;
          font-weight: 500;
          line-height: 1.4;
          width: 100%;
          max-width: 380px;
          animation: alertFadeIn 0.3s ease;
        }
        @keyframes alertFadeIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .error-alert {
          background: rgba(239, 68, 68, 0.12);
          border: 1px solid rgba(239, 68, 68, 0.35);
          color: #b91c1c;
        }
        .success-alert {
          background: rgba(16, 185, 129, 0.12);
          border: 1px solid rgba(16, 185, 129, 0.35);
          color: #047857;
        }

        /* ===== FORMS ===== */
        .login-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
          width: 100%;
          max-width: 380px;
        }

        .input-group {
          position: relative;
          width: 100%;
        }

        .login-input {
          width: 100%;
          background: rgba(255, 255, 255, 0.35);
          border: 1px solid rgba(17, 17, 17, 0.15);
          border-radius: 16px;
          padding: 24px 16px 8px 16px;
          font-size: 15px;
          color: #111111;
          outline: none;
          transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          font-family: inherit;
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.2), 0 4px 12px rgba(0, 0, 0, 0.03);
        }
        .login-input:hover {
          background: rgba(255, 255, 255, 0.55);
          border-color: rgba(17, 17, 17, 0.25);
        }
        .login-input:focus {
          background: rgba(255, 255, 255, 0.85);
          border-color: rgba(17, 17, 17, 0.5);
          box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.4), 0 8px 24px rgba(0, 0, 0, 0.08);
        }

        .otp-input {
          font-family: 'Courier New', Courier, monospace;
          font-size: 24px;
          letter-spacing: 8px;
          font-weight: 700;
          text-align: center;
          padding: 26px 16px 8px 16px;
        }

        .login-label {
          position: absolute;
          left: 16px;
          top: 17px;
          font-size: 15px;
          color: rgba(17, 17, 17, 0.6);
          pointer-events: none;
          transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          font-family: inherit;
        }
        .login-input:focus ~ .login-label,
        .login-input:not(:placeholder-shown) ~ .login-label {
          top: 7px;
          font-size: 10px;
          font-weight: 600;
          color: #111111;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }

        .password-toggle-btn {
          position: absolute;
          right: 14px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          color: rgba(17, 17, 17, 0.5);
          cursor: pointer;
          padding: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: color 0.2s ease;
        }
        .password-toggle-btn:hover {
          color: #111111;
        }

        .login-meta-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0 4px;
          margin-top: -4px;
        }

        .forgot-link-btn {
          background: none;
          border: none;
          font-size: 12.5px;
          font-weight: 500;
          color: #111111;
          opacity: 0.8;
          cursor: pointer;
          transition: all 0.2s ease;
          text-decoration: underline;
          text-underline-offset: 3px;
        }
        .forgot-link-btn:hover {
          opacity: 1;
          color: #0284c7;
        }

        .back-link-row {
          display: flex;
          justify-content: center;
          margin-top: 4px;
        }

        .back-btn-text {
          background: none;
          border: none;
          font-size: 13px;
          font-weight: 500;
          color: #111111;
          opacity: 0.75;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .back-btn-text:hover {
          opacity: 1;
          transform: translateX(-2px);
        }

        /* ===== CTA BUTTON ===== */
        .cta-btn {
          position: relative;
          overflow: hidden;
          display: flex;
          align-items: center;
          border: none;
          background: none;
          cursor: pointer;
          border-radius: 9999px;
          padding: 8px;
          gap: 12px;
          transition: opacity 0.2s ease;
        }
        .cta-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }
        .cta-btn-bg {
          position: absolute;
          top: 5px;
          bottom: 5px;
          left: 8px;
          width: calc(100% - 8px - 8px - 48px - 12px);
          border-radius: 9999px;
          background: white;
          z-index: 0;
          transition: width 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
        }
        @media (min-width: 768px) {
          .cta-btn-bg {
            width: calc(100% - 8px - 8px - 54px - 12px);
          }
        }
        .cta-btn:hover:not(:disabled) .cta-btn-bg {
          width: calc(100% - 16px);
        }
        .cta-btn-text {
          position: relative;
          z-index: 1;
          color: #111111;
          font-weight: 500;
          font-size: 15px;
          padding: 12px 30px;
          white-space: nowrap;
        }
        @media (min-width: 768px) {
          .cta-btn-text {
            font-size: 17px;
            padding: 16px 36px;
          }
        }
        .cta-btn-circle {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: #75c5de;
          flex-shrink: 0;
          transition: transform 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          box-shadow: 0 4px 12px rgba(117, 197, 222, 0.45);
        }
        @media (min-width: 768px) {
          .cta-btn-circle {
            width: 54px;
            height: 54px;
          }
        }
        .cta-btn:hover:not(:disabled) .cta-btn-circle {
          transform: translateX(-7px);
        }

        .spinner {
          width: 18px;
          height: 18px;
          border: 2px solid rgba(255, 255, 255, 0.3);
          border-radius: 50%;
          border-top-color: white;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @keyframes creatorSlideUp {
          from { transform: translateY(330px); }
          to { transform: translateY(0); }
        }
        .creator-text-animate {
          transform: translateY(330px);
          animation: creatorSlideUp 1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          animation-delay: 1.2s;
        }
      `}</style>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 bg-[#e4e4e4] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-[#75c5de] border-t-transparent animate-spin" />
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
