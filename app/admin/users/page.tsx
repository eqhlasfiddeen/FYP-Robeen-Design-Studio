"use client";

import { useEffect, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import { DEFAULT_USERS, StudioUser, getUsersList } from "@/lib/studio-data";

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
  const [newRole, setNewRole] = useState<"staff" | "admin">("staff");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setUsers(getUsersList());
  }, []);

  function persist(next: StudioUser[], msg: string) {
    setUsers(next);
    localStorage.setItem("robeen_users", JSON.stringify(next));
    setNotice(msg);
  }

  function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    const added: StudioUser = {
      id: `u${Date.now()}`,
      name: newName.trim(),
      email: newEmail.trim(),
      role: newRole,
      active: true
    };
    persist([added, ...users], `Added ${added.name} (${added.role}) to registered accounts.`);
    setNewName("");
    setNewEmail("");
    setNewRole("staff");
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
        <h3 style={{ marginBottom: 14 }}>Add Staff or Admin Account</h3>
        <form onSubmit={handleAddUser}>
          <div className="grid-3">
            <div className="form-group">
              <label htmlFor="new_name">Full Name</label>
              <input
                id="new_name"
                type="text"
                placeholder="e.g., Ar. Amirul Hadi"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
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
            <div className="form-group">
              <label htmlFor="new_role">Role</label>
              <select
                id="new_role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as "staff" | "admin")}
                required
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-primary btn-sm">
              + Add Account
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <h3 style={{ marginBottom: 14 }}>Registered Accounts</h3>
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
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong>
                    <br />
                    <span style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>{u.email}</span>
                  </td>
                  <td>
                    <select
                      value={u.role}
                      onChange={(e) => {
                        const role = e.target.value as StudioUser["role"];
                        const next = users.map((x) => (x.id === u.id ? { ...x, role } : x));
                        persist(next, `Updated ${u.name}'s role to ${role.toUpperCase()}.`);
                      }}
                      style={{ width: "auto", padding: "6px 10px", fontSize: 13 }}
                    >
                      <option value="client">Client</option>
                      <option value="staff">Staff</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    <span className={`status ${u.active ? "status-confirmed" : "status-cancelled"}`}>
                      {u.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${u.active ? "btn-danger-outline" : "btn-sage"}`}
                      onClick={() => {
                        const next = users.map((x) =>
                          x.id === u.id ? { ...x, active: !x.active } : x
                        );
                        persist(next, `${u.name} is now ${!u.active ? "Active" : "Inactive"}.`);
                      }}
                    >
                      {u.active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </RoleShell>
  );
}
