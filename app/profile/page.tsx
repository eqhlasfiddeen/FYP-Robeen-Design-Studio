"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { fetchUserProfile, updateUserProfile } from "@/lib/supabase/db";

export default function ClientProfilePage() {
  const [profileId, setProfileId] = useState<string | undefined>(undefined);
  const [currentEmail, setCurrentEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ msg: string; kind: "sage" | "crimson" } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    const storedEmail = localStorage.getItem("robeen_client_email")?.trim() || "";
    const storedName = localStorage.getItem("robeen_client_name")?.trim() || "";
    setCurrentEmail(storedEmail);
    setEmail(storedEmail);
    setFullName(storedName);

    if (!storedEmail) {
      setLoading(false);
      return;
    }

    void fetchUserProfile(storedEmail).then((profile) => {
      if (profile) {
        setProfileId(profile.id);
        setFullName(profile.fullName || storedName);
        setEmail(profile.email || storedEmail);
        setCurrentEmail(profile.email || storedEmail);
        setPhoneNumber(profile.phoneNumber || "");
      }
      setLoading(false);
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setSaving(true);

    const res = await updateUserProfile({
      id: profileId,
      currentEmail,
      fullName,
      email,
      phoneNumber
    });

    setSaving(false);

    if (!res.ok) {
      setNotice({
        msg: res.error || "Could not update profile. Please check if the email is already in use.",
        kind: "crimson"
      });
      return;
    }

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    localStorage.setItem("robeen_client_name", cleanName);
    localStorage.setItem("robeen_client_email", cleanEmail);
    setCurrentEmail(cleanEmail);
    setEmail(cleanEmail);
    window.dispatchEvent(new Event("robeen-profile-updated"));

    setNotice({
      msg: "Profile settings updated and synced to your account.",
      kind: "sage"
    });
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);

    if (!currentPassword.trim()) {
      setNotice({ msg: "Please enter your current password.", kind: "crimson" });
      return;
    }
    if (newPassword.length < 8) {
      setNotice({
        msg: "New password must be at least 8 characters long.",
        kind: "crimson"
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setNotice({ msg: "New password and confirmation do not match.", kind: "crimson" });
      return;
    }

    setSavingPassword(true);
    const sb = getSupabaseBrowserClient();
    if (sb) {
      const { data: authData } = await sb.auth.getUser();
      if (authData?.user) {
        const { error } = await sb.auth.updateUser({ password: newPassword });
        if (error) {
          setSavingPassword(false);
          setNotice({ msg: error.message, kind: "crimson" });
          return;
        }
      }
    }

    if (currentEmail) {
      localStorage.setItem(`robeen_client_pw_${currentEmail}`, newPassword);
    }
    setSavingPassword(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setNotice({ msg: "Password updated successfully.", kind: "sage" });
  }

  return (
    <RoleShell role="client" routeLabel="/profile" requireClientAuth>
      <main className="container-narrow" style={{ maxWidth: 640 }}>
        {notice && (
          <div className={`notice ${notice.kind === "crimson" ? "notice-crimson" : "notice-sage"}`}>
            {notice.msg}
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 12,
            marginBottom: 24
          }}
        >
          <div>
            <p className="eyebrow">Account Settings</p>
            <h1 style={{ margin: 0, fontSize: 36 }}>Edit Profile</h1>
          </div>
          <Link href="/dashboard" className="btn btn-secondary btn-sm">
            My Appointments &rarr;
          </Link>
        </div>

        <section className="panel">
          {loading ? (
            <p style={{ fontSize: 14, color: "var(--ink-muted)", margin: 0 }}>
              Loading profile details...
            </p>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="profile_name">Full Name</label>
                <input
                  id="profile_name"
                  type="text"
                  placeholder="e.g., Aisyah Rahman"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label htmlFor="profile_email">Email Address</label>
                  <input
                    id="profile_email"
                    type="email"
                    placeholder="e.g., aisyah@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="profile_phone">Phone Number</label>
                  <input
                    id="profile_phone"
                    type="tel"
                    placeholder="e.g., +60 12-345 6789"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                  marginTop: 20
                }}
              >
                <Link href="/" className="btn btn-secondary">
                  Cancel
                </Link>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </form>
          )}
        </section>

        <section className="panel" style={{ marginTop: 24 }}>
          <p className="eyebrow">Security</p>
          <h3 style={{ marginBottom: 16 }}>Change Password</h3>
          <form onSubmit={handlePasswordSubmit}>
            <div className="form-group">
              <label htmlFor="current_password">Current Password</label>
              <input
                id="current_password"
                type="password"
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="new_password">New Password</label>
                <input
                  id="new_password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="confirm_password">Confirm New Password</label>
                <input
                  id="confirm_password"
                  type="password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: 12
              }}
            >
              <button type="submit" className="btn btn-primary" disabled={savingPassword}>
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </section>
      </main>
    </RoleShell>
  );
}
