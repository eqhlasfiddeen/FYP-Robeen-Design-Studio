"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import { DEFAULT_USERS, StudioUser } from "@/lib/studio-data";
import { fetchUsers, findUserByEmail, upsertClientUser } from "@/lib/supabase/db";

function LoginContent() {
  const router = useRouter();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("aisyah.rahman@example.com");
  const [password, setPassword] = useState("************");
  const [signupName, setSignupName] = useState("");
  const [signupPhone, setSignupPhone] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [staffMembers, setStaffMembers] = useState<StudioUser[]>(
    DEFAULT_USERS.filter((u) => u.role === "staff" && u.active)
  );
  const [selectedStaff, setSelectedStaff] = useState("Ar. Hakim Razak");
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    void fetchUsers().then((all) => {
      const activeStaff = all.filter((u) => u.role === "staff" && u.active);
      if (activeStaff.length > 0) {
        setStaffMembers(activeStaff);
        const saved = localStorage.getItem("robeen_staff_name");
        if (saved && activeStaff.some((s) => s.name === saved)) {
          setSelectedStaff(saved);
        } else {
          setSelectedStaff(activeStaff[0].name);
        }
      }
    });
  }, []);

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

            <div className="divider"></div>

            <p className="eyebrow" style={{ marginBottom: 10 }}>
              Team Access
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="form-group" style={{ marginBottom: 4 }}>
                <label htmlFor="staff_account" style={{ fontSize: 12 }}>
                  Staff Account
                </label>
                <select
                  id="staff_account"
                  value={selectedStaff}
                  onChange={(e) => setSelectedStaff(e.target.value)}
                >
                  {staffMembers.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  localStorage.setItem("robeen_staff_name", selectedStaff);
                  router.push("/staff/home");
                }}
              >
                Sign In as Staff &rarr; Staff Home
              </button>
              <Link href="/admin/home" className="btn btn-secondary">
                Sign In as Admin &rarr; Admin Home
              </Link>
            </div>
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
                await upsertClientUser({
                  email: signupEmail.trim(),
                  fullName: signupName.trim(),
                  phoneNumber: signupPhone.trim()
                });
                completeClientAuth(signupEmail.trim(), signupName.trim());
              }}
            >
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
                  onChange={(e) => setSignupPassword(e.target.value)}
                  required
                />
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
