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
    { label: "At least 1 uppercase letter (A-Z)", met: /[A-Z]/.test(signupPassword) },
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
    <main className="container-narrow" style={{ maxWidth: 540 }}>
      {hasNext && (
        <div className="notice">
          Please sign in or create an account to continue booking your consultation.
        </div>
      )}

      <div className="panel">
        <div
          style={{
            display: "flex",
            gap: 8,
            marginBottom: 20,
            borderBottom: "1px solid var(--border)",
            paddingBottom: 14
          }}
        >
          <button
            type="button"
            onClick={() => setTab("signin")}
            className={`btn btn-sm ${tab === "signin" ? "btn-primary" : "btn-secondary"}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setTab("signup")}
            className={`btn btn-sm ${tab === "signup" ? "btn-primary" : "btn-secondary"}`}
          >
            Create Account
          </button>
        </div>

        {tab === "signin" ? (
          <div>
            <p className="eyebrow">Account Access</p>
            <h1 style={{ fontSize: 34 }}>Sign in to your workspace</h1>
            <p style={{ color: "var(--ink-muted)", fontSize: 14, marginBottom: 24 }}>
              Clients can view or book consultations. Studio staff and admins will be routed to
              their respective portals.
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
                <button type="submit" className="btn btn-primary">
                  Sign In &rarr;
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div>
            <p className="eyebrow">New Client</p>
            <h1 style={{ fontSize: 34 }}>Create your account</h1>
            <p style={{ color: "var(--ink-muted)", fontSize: 14, marginBottom: 24 }}>
              Register once to schedule consultations, share your project brief, and track updates.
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
                  style={{ marginBottom: 16, padding: "10px 12px", fontSize: 13 }}
                >
                  {signupError}
                </div>
              )}
              <div className="form-group">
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
              <div className="form-group">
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
              <div className="form-group">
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
              <div className="form-group">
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
                    marginTop: 10,
                    padding: "10px 12px",
                    borderRadius: "var(--radius)",
                    border: "1px solid var(--border)",
                    background: "var(--surface-alt)",
                    fontSize: 12
                  }}
                >
                  <div
                    style={{
                      fontWeight: 600,
                      color: "var(--ink)",
                      marginBottom: 6,
                      fontSize: 11.5,
                      textTransform: "uppercase",
                      letterSpacing: "0.04em"
                    }}
                  >
                    Password Requirements
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {passwordRules.map((rule) => (
                      <div
                        key={rule.label}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          color: rule.met ? "var(--sage)" : "var(--ink-muted)",
                          fontWeight: rule.met ? 600 : 400
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "var(--font-mono)",
                            fontSize: 11.5,
                            width: 14,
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

              <div className="form-group">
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
                      marginTop: 6,
                      color: passwordsMatch ? "var(--sage)" : "var(--crimson)",
                      fontWeight: 600
                    }}
                  >
                    {passwordsMatch ? "✓ Passwords match" : "Passwords do not match"}
                  </p>
                )}
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 8 }}>
                Create Account &amp; Continue &rarr;
              </button>
            </form>
          </div>
        )}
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
