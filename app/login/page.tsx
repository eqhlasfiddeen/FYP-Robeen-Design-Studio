"use client";

import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import { findUserByEmail, upsertClientUser } from "@/lib/supabase/db";

function LoginContent() {
  const router = useRouter();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("aisyah.rahman@example.com");
  const [password, setPassword] = useState("************");
  const [signupName, setSignupName] = useState("");
  const [signupPhone, setSignupPhone] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirmPassword, setSignupConfirmPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [signupError, setSignupError] = useState("");

  const passwordRules = [
    { label: "At least 8 characters", met: signupPassword.length >= 8 },
    { label: "At least 1 lowercase letter (a-z)", met: /[a-z]/.test(signupPassword) },
    { label: "At least 1 number (0-9)", met: /[0-9]/.test(signupPassword) },
    { label: "At least 1 special character (!@#$...)", met: /[^A-Za-z0-9]/.test(signupPassword) }
  ];
  const allPasswordRulesMet = passwordRules.every((r) => r.met);
  const passwordsMatch =
    signupConfirmPassword.length > 0 && signupPassword === signupConfirmPassword;

  const searchParams =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const nextUrl = searchParams?.get("next") || "/";
  const hasNext = Boolean(searchParams?.get("next"));

  function completeClientAuth(clientEmail: string, clientName?: string) {
    localStorage.setItem("robeen_client_signed_in", "true");
    localStorage.setItem("robeen_auth_role", "client");
    if (clientEmail) localStorage.setItem("robeen_client_email", clientEmail);
    if (clientName) localStorage.setItem("robeen_client_name", clientName);
    router.push(nextUrl);
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    const trimmedEmail = email.trim().toLowerCase();
    const matched = await findUserByEmail(trimmedEmail);

    if (matched) {
      if (!matched.active) {
        setAuthError("This account has been deactivated. Please contact an Admin.");
        return;
      }
      if (matched.role === "admin") {
        localStorage.removeItem("robeen_client_signed_in");
        localStorage.setItem("robeen_auth_role", "admin");
        localStorage.setItem("robeen_auth_name", matched.name);
        localStorage.setItem("robeen_auth_email", matched.email);
        router.push("/admin/home");
        return;
      }
      if (matched.role === "staff") {
        localStorage.removeItem("robeen_client_signed_in");
        localStorage.setItem("robeen_auth_role", "staff");
        localStorage.setItem("robeen_staff_name", matched.name);
        localStorage.setItem("robeen_auth_email", matched.email);
        router.push("/staff/home");
        return;
      }
      completeClientAuth(matched.email, matched.name);
      return;
    }

    await upsertClientUser({ email: trimmedEmail });
    completeClientAuth(email.trim());
  }

  return (
    <main className="container" style={{ paddingTop: 40, paddingBottom: 64 }}>
      {hasNext && (
        <div className="notice" style={{ maxWidth: 980, margin: "0 auto 20px" }}>
          {nextUrl.startsWith("/dashboard")
            ? "Please sign in or create an account to view your appointments."
            : "Please sign in or create an account to continue booking your consultation."}
        </div>
      )}

      <div className={`auth-shell${tab === "signup" ? " right-panel-active" : ""}`}>
        <div className="auth-mobile-switch">
          <button
            type="button"
            onClick={() => {
              setTab("signin");
              setAuthError("");
              setSignupError("");
            }}
            className={`btn btn-sm ${tab === "signin" ? "btn-primary" : "btn-secondary"}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("signup");
              setAuthError("");
              setSignupError("");
            }}
            className={`btn btn-sm ${tab === "signup" ? "btn-primary" : "btn-secondary"}`}
          >
            Create Account
          </button>
        </div>

        {/* Sign Up (Create Account) Form Container */}
        <div className="auth-form-container auth-sign-up-container">
          <p className="eyebrow">New Client</p>
          <h1 style={{ fontSize: 30, marginBottom: 6 }}>Create your account</h1>
          <p style={{ color: "var(--ink-muted)", fontSize: 13.5, marginBottom: 16 }}>
            Register once to schedule consultations, share your brief, and track updates.
          </p>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!allPasswordRulesMet) {
                setSignupError("Please ensure your password meets all requirements below.");
                return;
              }
              if (signupPassword !== signupConfirmPassword) {
                setSignupError("Passwords do not match. Please re-enter to confirm.");
                return;
              }
              setSignupError("");
              await upsertClientUser({
                email: signupEmail.trim(),
                fullName: signupName.trim(),
                phoneNumber: signupPhone.trim()
              });
              completeClientAuth(signupEmail.trim(), signupName.trim());
            }}
          >
            {signupError && (
              <div
                className="notice notice-crimson"
                style={{ marginBottom: 12, padding: "9px 12px", fontSize: 12.5 }}
              >
                {signupError}
              </div>
            )}
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label htmlFor="signup_name">Full Name</label>
                <input
                  id="signup_name"
                  type="text"
                  placeholder="e.g., Aisyah Rahman"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label htmlFor="signup_phone">Phone Number</label>
                <input
                  id="signup_phone"
                  type="tel"
                  placeholder="e.g., +60 12-345 6789"
                  value={signupPhone}
                  onChange={(e) => setSignupPhone(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="form-group" style={{ marginBottom: 12 }}>
              <label htmlFor="signup_email">Email Address</label>
              <input
                id="signup_email"
                type="email"
                placeholder="e.g., aisyah@example.com"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: 12 }}>
              <label htmlFor="signup_password">Password</label>
              <input
                id="signup_password"
                type="password"
                placeholder="Create a password"
                value={signupPassword}
                onChange={(e) => {
                  setSignupPassword(e.target.value);
                  setSignupError("");
                }}
                required
              />
              <div
                style={{
                  marginTop: 8,
                  padding: "9px 12px",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border)",
                  background: "var(--surface-alt)",
                  fontSize: 11.5
                }}
              >
                <div
                  style={{
                    fontWeight: 600,
                    color: "var(--ink)",
                    marginBottom: 5,
                    fontSize: 11,
                    textTransform: "uppercase",
                    letterSpacing: "0.04em"
                  }}
                >
                  Password Requirements
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 10px" }}>
                  {passwordRules.map((rule) => (
                    <div
                      key={rule.label}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        color: rule.met ? "var(--sage)" : "var(--ink-muted)",
                        fontWeight: rule.met ? 600 : 400
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: 11,
                          width: 12,
                          textAlign: "center"
                        }}
                      >
                        {rule.met ? "✓" : "○"}
                      </span>
                      <span>{rule.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 14 }}>
              <label htmlFor="signup_confirm_password">Confirm Password</label>
              <input
                id="signup_confirm_password"
                type="password"
                placeholder="Re-enter your password"
                value={signupConfirmPassword}
                onChange={(e) => {
                  setSignupConfirmPassword(e.target.value);
                  setSignupError("");
                }}
                required
              />
              {signupConfirmPassword.length > 0 && (
                <p
                  className="field-hint"
                  style={{
                    marginTop: 5,
                    color: passwordsMatch ? "var(--sage)" : "var(--crimson)",
                    fontWeight: 600
                  }}
                >
                  {passwordsMatch ? "✓ Passwords match" : "Passwords do not match"}
                </p>
              )}
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
              Create Account &amp; Continue &rarr;
            </button>
          </form>
        </div>

        {/* Sign In Form Container */}
        <div className="auth-form-container auth-sign-in-container">
          <p className="eyebrow">Account Access</p>
          <h1 style={{ fontSize: 34, marginBottom: 8 }}>Sign in to your workspace</h1>
          <p style={{ color: "var(--ink-muted)", fontSize: 14, marginBottom: 24 }}>
            Clients can view or book consultations. Studio staff and admins will be routed to their
            respective portals.
          </p>

          <form onSubmit={handleSignIn}>
            {authError && (
              <div
                className="notice notice-crimson"
                style={{ marginBottom: 16, padding: "10px 12px", fontSize: 13 }}
              >
                {authError}
              </div>
            )}
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setAuthError("");
                }}
                required
              />
              <p className="field-hint" style={{ marginTop: 6 }}>
                Registered staff or admin emails automatically open their designated portal.
              </p>
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 22 }}>
              <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
                Sign In &rarr;
              </button>
            </div>
          </form>
        </div>

        {/* Double-Slider Overlay */}
        <div className="auth-overlay-container">
          <div className="auth-overlay">
            <div className="auth-overlay-panel auth-overlay-left">
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 11,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "rgba(250, 248, 244, 0.72)",
                  marginBottom: 10
                }}
              >
                Already Registered?
              </span>
              <h2>Welcome Back.</h2>
              <p>
                Sign in with your client, studio staff, or admin email to review consultations and
                manage your schedule.
              </p>
              <button
                type="button"
                className="auth-overlay-btn"
                onClick={() => {
                  setTab("signin");
                  setAuthError("");
                  setSignupError("");
                }}
              >
                Sign In
              </button>
            </div>

            <div className="auth-overlay-panel auth-overlay-right">
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 11,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: "rgba(250, 248, 244, 0.72)",
                  marginBottom: 10
                }}
              >
                New to Robeen Design Studio?
              </span>
              <h2>Begin Your Space.</h2>
              <p>
                Create a client account to book consultations, share your design ideas, and track
                studio updates.
              </p>
              <button
                type="button"
                className="auth-overlay-btn"
                onClick={() => {
                  setTab("signup");
                  setAuthError("");
                  setSignupError("");
                }}
              >
                Create Account
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <RoleShell role="client" routeLabel="/login">
      <Suspense fallback={null}>
        <LoginContent />
      </Suspense>
    </RoleShell>
  );
}
