"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { STUDIO_CONTACT, StudioUser } from "@/lib/studio-data";
import { fetchUsers } from "@/lib/supabase/db";

type Role = "client" | "staff" | "admin";

interface RoleShellProps {
  role: Role;
  routeLabel: string;
  children: React.ReactNode;
  sidebarTitle?: string;
  sidebarLinks?: { href: string; label: string }[];
  requireClientAuth?: boolean;
}

export function RoleShell({
  role,
  routeLabel,
  children,
  sidebarTitle,
  sidebarLinks,
  requireClientAuth = false
}: RoleShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [dark, setDark] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [clientLabel, setClientLabel] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientList, setClientList] = useState<StudioUser[]>([]);
  const [staffName, setStaffName] = useState("Ar. Hakim Razak");
  const [staffList, setStaffList] = useState<StudioUser[]>([]);
  const [ready, setReady] = useState(!requireClientAuth);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("robeen_theme");
    if (savedTheme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
      setDark(true);
    }

    const savedStaff = localStorage.getItem("robeen_staff_name");
    if (savedStaff) {
      setStaffName(savedStaff);
    }
    void fetchUsers().then((list) => {
      const activeStaff = list.filter((u) => u.role === "staff" && u.active);
      setStaffList(activeStaff);
      if (!savedStaff && activeStaff.length > 0) {
        setStaffName(activeStaff[0].name);
      }
      const activeClients = list.filter((u) => u.role === "client" && u.active);
      setClientList(activeClients);
    });

    const syncClientAuth = () => {
      const clientAuthed = localStorage.getItem("robeen_client_signed_in") === "true";
      setSignedIn(clientAuthed);
      if (clientAuthed) {
        const cName = localStorage.getItem("robeen_client_name")?.trim();
        const cEmail = localStorage.getItem("robeen_client_email")?.trim();
        setClientLabel(cName || cEmail || "Client");
        setClientEmail(cEmail || "");
      } else {
        setClientLabel("");
        setClientEmail("");
      }
      return clientAuthed;
    };

    const clientAuthed = syncClientAuth();

    if (requireClientAuth && !clientAuthed) {
      const targetNext =
        pathname && pathname.startsWith("/dashboard") ? pathname : "/book";
      router.replace(`/login?next=${encodeURIComponent(targetNext)}`);
      return;
    }
    setReady(true);

    window.addEventListener("robeen-profile-updated", syncClientAuth);
    return () => window.removeEventListener("robeen-profile-updated", syncClientAuth);
  }, [pathname, requireClientAuth, router]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    if (next) {
      document.documentElement.setAttribute("data-theme", "dark");
      localStorage.setItem("robeen_theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("robeen_theme", "light");
    }
  }

  function handleClientBookClick(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
    if (role !== "client" || signedIn) return;
    if (href === "/book" || href.startsWith("/book?")) {
      e.preventDefault();
      router.push("/login?next=/book");
    } else if (href === "/dashboard" || href.startsWith("/dashboard/")) {
      e.preventDefault();
      router.push(`/login?next=${encodeURIComponent(href)}`);
    }
  }

  useEffect(() => {
    if (!showSignOutConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowSignOutConfirm(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showSignOutConfirm]);

  function handleSignOut() {
    setShowSignOutConfirm(false);
    localStorage.removeItem("robeen_client_signed_in");
    localStorage.removeItem("robeen_client_name");
    localStorage.removeItem("robeen_client_email");
    localStorage.removeItem("robeen_auth_role");
    localStorage.removeItem("robeen_auth_name");
    localStorage.removeItem("robeen_auth_email");
    setSignedIn(false);
    setClientLabel("");
    router.push("/");
  }

  const badgeStyle =
    role === "staff"
      ? { background: "var(--accent)", borderColor: "var(--accent)" }
      : role === "admin"
        ? { background: "var(--sage)", borderColor: "var(--sage)" }
        : undefined;

  const roleBadgeText =
    role === "staff" ? "Staff View" : role === "admin" ? "Admin View" : "Client View";

  const protoLinks =
    role === "client"
      ? [
          { href: "/", label: "/" },
          { href: "/login", label: "/login" },
          { href: "/book", label: "/book" },
          { href: "/book/details", label: "/book/details" },
          { href: "/dashboard", label: "/dashboard" },
          { href: "/profile", label: "/profile" }
        ]
      : role === "staff"
        ? [
            { href: "/staff/home", label: "/staff/home" },
            { href: "/staff/dashboard", label: "/staff/dashboard" },
            { href: "/staff/book", label: "/staff/book" },
            { href: "/staff/appointments/RDS-209", label: "/staff/appointments/[id]" },
            { href: "/staff/settings", label: "/staff/settings" },
            { href: "/staff/profile", label: "/staff/profile" }
          ]
        : [
            { href: "/admin/home", label: "/admin/home" },
            { href: "/admin/dashboard", label: "/admin/dashboard" },
            { href: "/admin/availability", label: "/admin/availability" },
            { href: "/admin/users", label: "/admin/users" },
            { href: "/admin/portfolio", label: "/admin/portfolio" }
          ];

  const navLinks =
    role === "client"
      ? [
          { href: "/", label: "Home Page" },
          { href: "/book", label: "Book Consultation" },
          { href: "/dashboard", label: "My Appointments" },
          ...(signedIn ? [{ href: "/profile", label: "Profile" }] : [])
        ]
      : role === "staff"
        ? [
            { href: "/staff/home", label: "Home Page" },
            { href: "/staff/dashboard", label: "Schedule" },
            { href: "/staff/book", label: "Book for Client" },
            { href: "/staff/settings", label: "Availability" },
            { href: "/staff/profile", label: "Profile" }
          ]
        : [
            { href: "/admin/home", label: "Home Page" },
            { href: "/admin/dashboard", label: "Overview" },
            { href: "/admin/availability", label: "Staff Availability" },
            { href: "/admin/users", label: "Users & Roles" },
            { href: "/admin/portfolio", label: "Past Projects" }
          ];

  if (!ready) {
    return null;
  }

  return (
    <>
      <div className="proto-bar">
        <div className="proto-bar-inner">
          <div className="proto-route">
            <span className="proto-badge" style={badgeStyle}>
              {roleBadgeText}
            </span>
            <span>Route: {routeLabel}</span>
          </div>
          <div className="proto-links">
            {protoLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => handleClientBookClick(e, item.href)}
                className={pathname === item.href || routeLabel === item.label ? "active" : ""}
              >
                {item.label}
              </Link>
            ))}
            {role !== "client" && (
              <Link href="/" style={{ borderColor: "#5C5A52", color: "#FFFFFF", marginLeft: 8 }}>
                Client View &rarr;
              </Link>
            )}
            {role !== "staff" && (
              <Link
                href="/staff/home"
                style={{
                  borderColor: "#5C5A52",
                  color: "#FFFFFF",
                  marginLeft: role === "client" ? 8 : 0
                }}
              >
                Staff View &rarr;
              </Link>
            )}
            {role !== "admin" && (
              <Link href="/admin/home" style={{ borderColor: "#5C5A52", color: "#FFFFFF" }}>
                Admin View &rarr;
              </Link>
            )}
          </div>
        </div>
      </div>

      <header className="site-header">
        <div className="header-inner">
          <Link
            href={role === "client" ? "/" : role === "staff" ? "/staff/home" : "/admin/home"}
            className="brand"
          >
            <img
              src="/logo/robeen_design_studio_logo.jpg"
              alt="Robeen Design Studio logo"
              className="brand-logo"
            />
            <span className="brand-mark">Robeen Design Studio</span>
            {role === "staff" && <span className="brand-sub">Staff Portal</span>}
            {role === "admin" && <span className="brand-sub">Admin Portal</span>}
          </Link>

          <nav className="nav-links">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => handleClientBookClick(e, item.href)}
                className={pathname === item.href ? "active" : ""}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              onClick={toggleTheme}
              className="btn btn-ghost btn-sm"
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              style={{ padding: "8px 10px" }}
            >
              {dark ? (
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              ) : (
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            {role === "client" ? (
              <>
                {signedIn ? (
                  <>
                    <select
                      aria-label="Switch active client"
                      title="Switch active client"
                      value={clientEmail || clientLabel}
                      onChange={(e) => {
                        const val = e.target.value;
                        const matched = clientList.find(
                          (c) => c.email === val || c.name === val
                        );
                        if (matched) {
                          localStorage.setItem("robeen_client_signed_in", "true");
                          localStorage.setItem("robeen_client_name", matched.name);
                          localStorage.setItem("robeen_client_email", matched.email);
                          setClientLabel(matched.name);
                          setClientEmail(matched.email);
                          window.dispatchEvent(new Event("robeen-profile-updated"));
                          window.dispatchEvent(new Event("robeen-client-switched"));
                        }
                      }}
                      style={{
                        width: "auto",
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: "var(--ink)",
                        background: "var(--surface-alt)",
                        border: "1px solid var(--border)",
                        padding: "5px 12px",
                        borderRadius: "var(--radius-pill)",
                        cursor: "pointer"
                      }}
                    >
                      {clientList.length === 0 ? (
                        <option value={clientEmail || clientLabel}>{clientLabel}</option>
                      ) : (
                        <>
                          {!clientList.some(
                            (c) =>
                              c.email.toLowerCase() === clientEmail.toLowerCase() ||
                              c.name === clientLabel
                          ) && (
                            <option value={clientEmail || clientLabel}>{clientLabel}</option>
                          )}
                          {clientList.map((c) => (
                            <option key={c.id} value={c.email}>
                              {c.name}
                            </option>
                          ))}
                        </>
                      )}
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowSignOutConfirm(true)}
                      className="btn btn-ghost btn-sm"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <Link href="/login" className="btn btn-secondary btn-sm">
                    Sign In
                  </Link>
                )}
                {pathname === "/" && (
                  <Link
                    href="/book"
                    onClick={(e) => handleClientBookClick(e, "/book")}
                    className="btn btn-primary btn-sm"
                  >
                    Book Session
                  </Link>
                )}
              </>
            ) : (
              <>
                {role === "staff" && (
                  <select
                    aria-label="Switch active staff"
                    title="Switch active staff"
                    value={staffName}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setStaffName(nextName);
                      localStorage.setItem("robeen_staff_name", nextName);
                      const matched = staffList.find((u) => u.name === nextName);
                      if (matched) {
                        localStorage.setItem("robeen_staff_email", matched.email);
                      }
                      window.dispatchEvent(new Event("robeen-staff-switched"));
                    }}
                    style={{
                      width: "auto",
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: "var(--ink)",
                      background: "var(--surface-alt)",
                      border: "1px solid var(--border)",
                      padding: "5px 12px",
                      borderRadius: "var(--radius-pill)",
                      cursor: "pointer"
                    }}
                  >
                    {staffList.length === 0 ? (
                      <option value={staffName}>{staffName}</option>
                    ) : (
                      staffList.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))
                    )}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => setShowSignOutConfirm(true)}
                  className="btn btn-ghost btn-sm"
                >
                  Sign Out
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {sidebarLinks ? (
        <main className="container">
          <div className="staff-layout">
            <aside className="staff-nav">
              <div className="staff-nav-title">{sidebarTitle || "Menu"}</div>
              {sidebarLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={pathname === link.href ? "active" : ""}
                >
                  {link.label}
                </Link>
              ))}
            </aside>
            <div>{children}</div>
          </div>
        </main>
      ) : (
        children
      )}

      <footer className="footer">
        <div>
          <strong>{STUDIO_CONTACT.name}</strong> &middot; {STUDIO_CONTACT.address}
        </div>
        <div style={{ marginTop: 4 }}>
          <span style={{ fontWeight: 600 }}>{STUDIO_CONTACT.phone}</span> &middot; Mon&ndash;Sun
        </div>
      </footer>

      {showSignOutConfirm && (
        <div
          className="gallery-backdrop open"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-dialog-title"
          style={{
            backdropFilter: "blur(5px)",
            WebkitBackdropFilter: "blur(5px)"
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSignOutConfirm(false);
          }}
        >
          <div className="gallery-modal" style={{ maxWidth: 430, padding: "24px 26px" }}>
            <p className="eyebrow" style={{ marginBottom: 6 }}>
              Confirm Sign Out
            </p>
            <h3 id="signout-dialog-title" style={{ marginBottom: 8 }}>
              Sign out of {STUDIO_CONTACT.name}?
            </h3>
            <p style={{ fontSize: 13.5, color: "var(--ink-muted)", marginBottom: 20 }}>
              {role === "staff"
                ? `You are currently signed in as ${staffName}.`
                : role === "admin"
                  ? "You are currently signed in to the Admin Portal."
                  : clientLabel
                    ? `You are currently signed in as ${clientLabel}.`
                    : "You are currently signed in to your client account."}{" "}
              You will be returned to the studio home page.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowSignOutConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger-outline btn-sm"
                onClick={handleSignOut}
              >
                Yes, Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
