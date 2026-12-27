"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import {
  DEFAULT_PROJECTS,
  PortfolioProject,
  STUDIO_CONTACT
} from "@/lib/studio-data";
import { fetchPortfolioProjects, fetchUsers } from "@/lib/supabase/db";

interface StudioHomeViewProps {
  role: "client" | "staff" | "admin";
  routeLabel: string;
}

const ROLE_STEPS: Record<
  StudioHomeViewProps["role"],
  { title: string; desc: string }[]
> = {
  client: [
    {
      title: "Select Date & Time",
      desc: "Browse live studio availability and lock a dedicated consultation window."
    },
    {
      title: "Share Your Brief",
      desc: "Tell us your property type, renovation scope, design ideas, and budget."
    },
    {
      title: "Meet With Our Team",
      desc: "Consult in person or online and track your booking status anytime."
    }
  ],
  staff: [
    {
      title: "Review Schedule",
      desc: "Check upcoming client consultations, confirm requests, or reschedule slots."
    },
    {
      title: "Book for Walk-Ins",
      desc: "Create consultation bookings on behalf of phone, WhatsApp, or walk-in clients."
    },
    {
      title: "Request Date Blocks",
      desc: "Submit unavailable dates for Admin approval before they close on the calendar."
    }
  ],
  admin: [
    {
      title: "Approve Date Blocks",
      desc: "Review staff block-out requests and control studio availability."
    },
    {
      title: "Manage Staff Accounts",
      desc: "Add new staff accounts and activate or deactivate user access."
    },
    {
      title: "Curate Portfolio",
      desc: "Upload and organize Past Studio Projects showcased across the studio portals."
    }
  ]
};

const PILLAR_BACKGROUNDS = [
  "/images/pillar-1.jpg",
  "/images/pillar-2.jpg",
  "/images/pillar-3.jpg"
];

export function StudioHomeView({ role, routeLabel }: StudioHomeViewProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<PortfolioProject[]>(DEFAULT_PROJECTS);
  const [activeProject, setActiveProject] = useState<PortfolioProject | null>(null);
  const [staffName, setStaffName] = useState("Ar. Hakim Razak");
  const [adminName, setAdminName] = useState("Eqhlas Fiddeen");
  const [pillarsVisible, setPillarsVisible] = useState(false);
  const [projectsVisible, setProjectsVisible] = useState(false);
  const pillarsSectionRef = useRef<HTMLElement | null>(null);
  const projectsSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    void fetchPortfolioProjects().then(setProjects);
    if (role === "staff") {
      const savedStaff = localStorage.getItem("robeen_staff_name");
      if (savedStaff) {
        setStaffName(savedStaff);
      } else {
        void fetchUsers().then((list) => {
          const firstActiveStaff = list.find((u) => u.role === "staff" && u.active);
          if (firstActiveStaff) setStaffName(firstActiveStaff.name);
        });
      }
    }
    if (role === "admin") {
      const savedRole = localStorage.getItem("robeen_auth_role");
      const savedAdmin = savedRole === "admin" ? localStorage.getItem("robeen_auth_name") : null;
      if (savedAdmin) {
        setAdminName(savedAdmin);
      } else {
        void fetchUsers().then((list) => {
          const firstActiveAdmin = list.find((u) => u.role === "admin" && u.active);
          if (firstActiveAdmin) setAdminName(firstActiveAdmin.name);
        });
      }
    }
    const handleStaffSwitch = () => {
      const updated = localStorage.getItem("robeen_staff_name");
      if (updated) setStaffName(updated);
    };
    window.addEventListener("robeen-staff-switched", handleStaffSwitch);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveProject(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("robeen-staff-switched", handleStaffSwitch);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [role]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setPillarsVisible(true);
      setProjectsVisible(true);
      return;
    }

    const observeSection = (
      el: HTMLElement | null,
      onReveal: () => void
    ) => {
      if (!el) return undefined;
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            onReveal();
            observer.disconnect();
          }
        },
        { threshold: 0.28 }
      );
      observer.observe(el);
      return observer;
    };

    const obsPillars = observeSection(pillarsSectionRef.current, () => setPillarsVisible(true));
    const obsProjects = observeSection(projectsSectionRef.current, () => setProjectsVisible(true));

    return () => {
      obsPillars?.disconnect();
      obsProjects?.disconnect();
    };
  }, []);

  function goToBook(e: React.MouseEvent<HTMLAnchorElement>) {
    if (role === "client" && localStorage.getItem("robeen_client_signed_in") !== "true") {
      e.preventDefault();
      router.push("/login?next=/book");
    }
  }

  return (
    <RoleShell role={role} routeLabel={routeLabel}>
      <main className="container apple-home-main" style={{ paddingTop: 12, paddingBottom: 64 }}>
        <section className="apple-home-section-1">
          <div style={{ maxWidth: 700 }}>
            <h1 className="apple-home-hero-title" style={{ marginBottom: 20 }}>
              {role === "staff"
                ? `Welcome back, ${staffName}.`
                : role === "admin"
                  ? `Welcome back, ${adminName}.`
                  : "Thoughtful spaces begin with a structured conversation."}
            </h1>
            <p className="lead apple-home-hero-lead" style={{ marginBottom: 32 }}>
              {role === "staff"
                ? "Review your assigned consultations, book sessions for walk-in clients, and keep studio availability up to date."
                : role === "admin"
                  ? "Approve staff date blocks, manage studio accounts, and curate Past Studio Projects across the platform."
                  : "Schedule a face-to-face or virtual consultation with our studio team. Pick an open time slot and share your project brief ahead of our meeting."}
            </p>
            <div
              className="apple-home-hero-cta"
              style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}
            >
              {role === "client" && (
                <Link href="/book" onClick={goToBook} className="btn btn-primary">
                  Book a Consultation &rarr;
                </Link>
              )}
              {role === "staff" && (
                <>
                  <Link href="/staff/book" className="btn btn-primary">
                    Book for Client &rarr;
                  </Link>
                  <Link href="/staff/dashboard" className="btn btn-secondary">
                    View Schedule
                  </Link>
                </>
              )}
              {role === "admin" && (
                <>
                  <Link href="/admin/portfolio" className="btn btn-primary">
                    Manage Past Projects &rarr;
                  </Link>
                  <Link href="/admin/dashboard" className="btn btn-secondary">
                    System Overview
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>

        <section
          ref={pillarsSectionRef}
          className={`apple-home-section-2 apple-scroll-reveal${pillarsVisible ? " is-visible" : ""}`}
        >
          {ROLE_STEPS[role].map((step, idx) => (
            <div key={step.title} className="apple-home-pillar apple-pillar-card">
              <div
                className="apple-pillar-card-bg"
                style={{ backgroundImage: `url(${PILLAR_BACKGROUNDS[idx % PILLAR_BACKGROUNDS.length]})` }}
                aria-hidden="true"
              />
              <div className="apple-pillar-card-scrim" aria-hidden="true" />
              <div className="apple-pillar-card-content">
                <div className="apple-pillar-step-num">
                  {String(idx + 1).padStart(2, "0")}
                </div>
                <h3 style={{ marginBottom: 8 }}>{step.title}</h3>
                <p style={{ fontSize: 14, margin: 0 }}>{step.desc}</p>
              </div>
            </div>
          ))}
        </section>

        <section
          ref={projectsSectionRef}
          className={`apple-home-section-3 apple-scroll-reveal${projectsVisible ? " is-visible" : ""}`}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: 16,
              marginBottom: 32
            }}
          >
            <div>
              <p className="eyebrow">Selected Works</p>
              <h2 style={{ margin: 0 }}>Past Studio Projects</h2>
            </div>
            {role === "client" ? (
              <Link
                href="/book"
                onClick={goToBook}
                style={{
                  fontSize: 13.5,
                  color: "var(--ink-muted)",
                  textDecoration: "underline",
                  textUnderlineOffset: 5
                }}
              >
                Discuss a similar project &rarr;
              </Link>
            ) : role === "staff" ? (
              <Link
                href="/staff/book"
                style={{
                  fontSize: 13.5,
                  color: "var(--ink-muted)",
                  textDecoration: "underline",
                  textUnderlineOffset: 5
                }}
              >
                Book a client consultation &rarr;
              </Link>
            ) : (
              <Link
                href="/admin/portfolio"
                style={{
                  fontSize: 13.5,
                  color: "var(--ink-muted)",
                  textDecoration: "underline",
                  textUnderlineOffset: 5
                }}
              >
                Manage past projects &rarr;
              </Link>
            )}
          </div>

          <div className="grid-3" style={{ gap: 28 }}>
            {projects.map((p) => {
              const countTag =
                p.photos.length > 1
                  ? ` · ${p.photos.length} PHOTOS`
                  : p.photos.length === 1
                    ? " · 1 PHOTO"
                    : "";
              return (
                <article
                  key={p.id}
                  className="portfolio-card"
                  onClick={() => setActiveProject(p)}
                >
                  {p.photos.length > 0 ? (
                    <div className="portfolio-thumb" style={{ padding: 0, overflow: "hidden" }}>
                      <img
                        src={p.photos[0]}
                        alt={p.title}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block"
                        }}
                      />
                    </div>
                  ) : (
                    <div className="portfolio-thumb">
                      <svg
                        viewBox="0 0 220 150"
                        width="100%"
                        height="100%"
                        fill="none"
                        stroke="var(--ink-muted)"
                        strokeWidth="1.25"
                      >
                        <rect x="20" y="34" width="180" height="92" />
                        <line x1="20" y1="68" x2="200" y2="68" />
                        <rect x="44" y="68" width="46" height="58" fill="var(--bg)" />
                        <rect x="128" y="82" width="48" height="44" fill="var(--border)" />
                        <circle cx="152" cy="51" r="8" stroke="var(--accent)" />
                      </svg>
                    </div>
                  )}
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 11,
                      color: "var(--ink-faint)",
                      marginBottom: 4
                    }}
                  >
                    {p.meta}
                    {countTag}
                  </div>
                  <h3 style={{ marginBottom: 4 }}>{p.title}</h3>
                  <p style={{ fontSize: 13.5, color: "var(--ink-muted)", margin: 0 }}>{p.desc}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section
          style={{
            borderTop: "1px solid var(--border)",
            marginTop: 56,
            paddingTop: 40
          }}
        >
          <div className="grid-2" style={{ gap: 24, alignItems: "start" }}>
            <div>
              <p className="eyebrow">Visit Our Studio</p>
              <h3 style={{ marginBottom: 8 }}>{STUDIO_CONTACT.name}</h3>
              <p
                style={{
                  fontSize: 14,
                  color: "var(--ink-muted)",
                  margin: "0 0 10px",
                  maxWidth: "46ch"
                }}
              >
                {STUDIO_CONTACT.address}
              </p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  STUDIO_CONTACT.address
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontSize: 13.5,
                  fontWeight: 600,
                  textDecoration: "underline",
                  textUnderlineOffset: 4
                }}
              >
                Open in Google Maps &rarr;
              </a>
            </div>
            <div>
              <p className="eyebrow">Contact</p>
              <h3 style={{ marginBottom: 8 }}>Studio Inquiries</h3>
              <p style={{ fontSize: 14, color: "var(--ink-muted)", margin: "0 0 10px" }}>
                For urgent booking inquiries, site visit coordination, or consultation assistance:
              </p>
              <p style={{ fontSize: 15, fontWeight: 600, margin: 0, color: "var(--ink)" }}>
                {STUDIO_CONTACT.phone}
              </p>
            </div>
          </div>
        </section>
      </main>

      {activeProject && (
        <div
          className="gallery-backdrop open"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveProject(null);
          }}
        >
          <div className="gallery-modal">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 16
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 11,
                    color: "var(--accent)",
                    marginBottom: 4
                  }}
                >
                  {activeProject.meta}
                </div>
                <h2 style={{ margin: "0 0 6px" }}>{activeProject.title}</h2>
                <p style={{ color: "var(--ink-muted)", fontSize: 14, margin: 0 }}>
                  {activeProject.desc}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setActiveProject(null)}
              >
                Close
              </button>
            </div>
            <div className="gallery-grid">
              {activeProject.photos.length > 0 ? (
                activeProject.photos.map((src, idx) => (
                  <img key={idx} src={src} alt={`${activeProject.title} - Photo ${idx + 1}`} />
                ))
              ) : (
                <div className="notice" style={{ gridColumn: "1 / -1", margin: 0 }}>
                  No photos uploaded for this project yet. Admins can upload multiple project photos
                  from the Admin Portal (<code>/admin/portfolio</code>).
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </RoleShell>
  );
}
