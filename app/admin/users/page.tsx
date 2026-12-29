"use client";

import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import { DEFAULT_USERS, StudioUser } from "@/lib/studio-data";
import { addStaffUser, fetchUsers, setUserActive } from "@/lib/supabase/db";

const ADMIN_SIDEBAR = [
  { href: "/admin/dashboard", label: "System Overview" },
  { href: "/admin/availability", label: "Staff Availability" },
  { href: "/admin/users", label: "Users & Roles" },
  { href: "/admin/portfolio", label: "Past Projects" }
];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<StudioUser[]>(DEFAULT_USERS);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [showDefaultPassword, setShowDefaultPassword] = useState(false);
  const [notice, setNotice] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | StudioUser["role"]>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  useEffect(() => {
    void fetchUsers().then(setUsers);
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredUsers = users.filter((u) => {
    const matchesQuery =
      !normalizedQuery ||
      u.name.toLowerCase().includes(normalizedQuery) ||
      u.email.toLowerCase().includes(normalizedQuery);
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && u.active) ||
      (statusFilter === "inactive" && !u.active);
    return matchesQuery && matchesRole && matchesStatus;
  });

  const hasActiveFilters =
    searchQuery.trim() !== "" || roleFilter !== "all" || statusFilter !== "all";

  async function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    const created = await addStaffUser({
      fullName: newName.trim(),
      email: newEmail.trim(),
      phoneNumber: newPhone.trim()
    });
    if (created) {
      setUsers([created, ...users]);
      setNotice(
        `Added ${created.name} (Staff). Default password: 1234abcd (staff can change afterwards).`
      );
      setNewName("");
      setNewEmail("");
      setNewPhone("");
    } else {
      setNotice("Could not add staff account. Check if the email already exists.");
    }
  }

  return (
    <RoleShell
      role="admin"
      routeLabel="/admin/users"
      sidebarTitle="Admin Menu"
      sidebarLinks={ADMIN_SIDEBAR}
    >
      {notice && <div className="notice notice-sage">{notice}</div>}

      <p className="eyebrow">Access Control</p>
      <h1 style={{ marginBottom: 24, fontSize: 36 }}>Users &amp; Role Management</h1>

      <section className="panel" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 14 }}>Add Staff Account</h3>
        <form onSubmit={handleAddUser}>
          <div className="grid-2" style={{ gap: "12px 16px" }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="new_name">Username / Full Name</label>
              <input
                id="new_name"
                type="text"
                placeholder="e.g., Ar. Amirul Hadi"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="default_password">Default Password</label>
              <div style={{ position: "relative" }}>
                <input
                  id="default_password"
                  type={showDefaultPassword ? "text" : "password"}
                  value="1234abcd"
                  readOnly
                  style={{
                    background: "var(--surface-alt)",
                    color: "var(--ink-muted)",
                    fontFamily: "var(--font-mono)",
                    cursor: "default",
                    paddingRight: 40
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowDefaultPassword((prev) => !prev)}
                  aria-label={
                    showDefaultPassword ? "Hide default password" : "Show default password"
                  }
                  title={showDefaultPassword ? "Hide password" : "Show password"}
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    padding: 4,
                    cursor: "pointer",
                    color: "var(--ink-muted)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  {showDefaultPassword ? (
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              <p className="field-hint" style={{ marginBottom: 0 }}>
                Staff can change their default password afterwards.
              </p>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="new_email">Email Address</label>
              <input
                id="new_email"
                type="email"
                placeholder="amirul@robeenstudio.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="new_phone">Phone Number</label>
              <input
                id="new_phone"
                type="tel"
                placeholder="e.g., +60 12-300 1004"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                required
              />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
            <button type="submit" className="btn btn-primary btn-sm">
              + Add Staff Account
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            marginBottom: 14
          }}
        >
          <h3 style={{ margin: 0 }}>Registered Accounts</h3>
          <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>
            Showing {filteredUsers.length} of {users.length} accounts
          </span>
        </div>

        <div className="grid-3" style={{ marginBottom: 16, alignItems: "end" }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="user_search">Search User</label>
            <input
              id="user_search"
              type="text"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="role_filter">Filter by Role</label>
            <select
              id="role_filter"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as "all" | StudioUser["role"])}
            >
              <option value="all">All Roles</option>
              <option value="client">Client</option>
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="status_filter">Filter by Status</label>
            <div style={{ display: "flex", gap: 8 }}>
              <select
                id="status_filter"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "all" | "active" | "inactive")
                }
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setSearchQuery("");
                    setRoleFilter("all");
                    setStatusFilter("all");
                  }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name &amp; Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    style={{ textAlign: "center", padding: "24px 12px", color: "var(--ink-muted)" }}
                  >
                    No accounts match your search or filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                      <br />
                      <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>{u.email}</span>
                    </td>
                    <td>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: "var(--ink)"
                        }}
                      >
                        {u.role === "admin" ? "Admin" : u.role === "staff" ? "Staff" : "Client"}
                      </span>
                    </td>
                    <td>
                      <span className={`status ${u.active ? "status-confirmed" : "status-cancelled"}`}>
                        {u.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      {u.role === "admin" && u.active ? (
                        <span style={{ fontSize: 12.5, color: "var(--ink-faint)" }}>
                          Protected
                        </span>
                      ) : (
                        <button
                          type="button"
                          className={`btn btn-sm ${u.active ? "btn-danger-outline" : "btn-sage"}`}
                          onClick={async () => {
                            const nextActive = !u.active;
                            const ok = await setUserActive(u.id, nextActive);
                            if (ok) {
                              setUsers(
                                users.map((x) => (x.id === u.id ? { ...x, active: nextActive } : x))
                              );
                              setNotice(
                                `${u.name} is now ${nextActive ? "Active" : "Inactive"}.`
                              );
                            }
                          }}
                        >
                          {u.active ? "Deactivate" : "Activate"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </RoleShell>
  );
}
