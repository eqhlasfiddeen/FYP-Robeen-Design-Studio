"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { RoleShell } from "@/components/RoleShell";
import { DEFAULT_PROJECTS, PortfolioProject } from "@/lib/studio-data";
import {
  createPortfolioProject,
  deletePortfolioProject,
  fetchPortfolioProjects,
  updatePortfolioProjectPhotos
} from "@/lib/supabase/db";

const ADMIN_SIDEBAR = [
  { href: "/admin/dashboard", label: "System Overview" },
  { href: "/admin/availability", label: "Staff Availability" },
  { href: "/admin/users", label: "Users & Roles" },
  { href: "/admin/portfolio", label: "Past Projects" }
];

function readFilesAsDataUrls(fileList: FileList): Promise<string[]> {
  return Promise.all(
    Array.from(fileList).map(
      (f) =>
        new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
          reader.readAsDataURL(f);
        })
    )
  );
}

export default function AdminPortfolioPage() {
  const [projects, setProjects] = useState<PortfolioProject[]>(DEFAULT_PROJECTS);
  const [title, setTitle] = useState("");
  const [meta, setMeta] = useState("");
  const [desc, setDesc] = useState("");
  const [notice, setNotice] = useState("");
  const newFilesRef = useRef<HTMLInputElement | null>(null);
  const cardInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    void fetchPortfolioProjects().then(setProjects);
  }, []);

  async function handleAddProject(e: React.FormEvent) {
    e.preventDefault();
    const files = newFilesRef.current?.files;
    const photos = files && files.length > 0 ? await readFilesAsDataUrls(files) : [];
    const created = await createPortfolioProject({
      meta: meta.trim().toUpperCase(),
      title: title.trim(),
      desc: desc.trim(),
      photos
    });
    if (created) {
      setProjects([created, ...projects]);
      setNotice(`Added "${created.title}" (${photos.length} photo(s)) to Past Studio Projects.`);
      setTitle("");
      setMeta("");
      setDesc("");
      if (newFilesRef.current) newFilesRef.current.value = "";
    }
  }

  return (
    <RoleShell
      role="admin"
      routeLabel="/admin/portfolio"
      sidebarTitle="Admin Menu"
      sidebarLinks={ADMIN_SIDEBAR}
    >
      {notice && <div className="notice notice-sage">{notice}</div>}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 16,
          marginBottom: 24
        }}
      >
        <div>
          <p className="eyebrow">Public Portfolio</p>
          <h1 style={{ margin: 0, fontSize: 36 }}>Past Studio Projects</h1>
        </div>
        <Link href="/" className="btn btn-secondary btn-sm">
          Preview on Client Home &rarr;
        </Link>
      </div>

      <section className="panel" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 14 }}>Add New Past Project</h3>
        <form onSubmit={handleAddProject}>
          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="proj_title">Project Name</label>
              <input
                id="proj_title"
                type="text"
                placeholder="e.g., Bangsar Courtyard Villa"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="proj_meta">Category &amp; Year</label>
              <input
                id="proj_meta"
                type="text"
                placeholder="e.g., BUNGALOW · 2026"
                value={meta}
                onChange={(e) => setMeta(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="proj_desc">Short Description</label>
            <input
              id="proj_desc"
              type="text"
              placeholder="e.g., Double-volume living space, timber louvers, and natural stone kitchen."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="proj_photo">Project Photos</label>
            <input ref={newFilesRef} id="proj_photo" type="file" accept="image/*" multiple />
            <p className="field-hint">
              Select one or more photos. Clicking the project on the Client Home Page displays all
              uploaded images.
            </p>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-primary btn-sm">
              + Add Past Project
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <h3 style={{ marginBottom: 16 }}>Published Projects on Client Home Page</h3>
        <div className="grid-3" style={{ gap: 20 }}>
          {projects.map((p) => (
            <div key={p.id} className="panel-alt" style={{ padding: 16 }}>
              {p.photos.length > 0 ? (
                <div className="portfolio-thumb" style={{ padding: 0, overflow: "hidden" }}>
                  <img
                    src={p.photos[0]}
                    alt={p.title}
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                  />
                </div>
              ) : (
                <div className="portfolio-thumb">
                  <span
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 11.5,
                      color: "var(--ink-faint)"
                    }}
                  >
                    No photos uploaded
                  </span>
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
                {p.meta} &middot; {p.photos.length} PHOTO{p.photos.length === 1 ? "" : "S"}
              </div>
              <h3 style={{ marginBottom: 4, fontSize: 18 }}>{p.title}</h3>
              <p style={{ fontSize: 13, color: "var(--ink-muted)", margin: "0 0 12px" }}>{p.desc}</p>

              {p.photos.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                  {p.photos.map((src, idx) => (
                    <div
                      key={idx}
                      style={{
                        position: "relative",
                        width: 44,
                        height: 44,
                        border: "1px solid var(--border)",
                        borderRadius: 3,
                        overflow: "hidden"
                      }}
                    >
                      <img
                        src={src}
                        alt={`Thumb ${idx + 1}`}
                        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                      />
                      <button
                        type="button"
                        title="Remove photo"
                        onClick={async () => {
                          const updatedPhotos = p.photos.filter((_, i) => i !== idx);
                          const ok = await updatePortfolioProjectPhotos(p.id, updatedPhotos);
                          if (ok) {
                            setProjects(
                              projects.map((x) =>
                                x.id === p.id ? { ...x, photos: updatedPhotos } : x
                              )
                            );
                            setNotice(`Removed photo from "${p.title}".`);
                          }
                        }}
                        style={{
                          position: "absolute",
                          top: 1,
                          right: 1,
                          width: 16,
                          height: 16,
                          border: "none",
                          borderRadius: 2,
                          background: "rgba(20,20,18,0.75)",
                          color: "#fff",
                          fontSize: 11,
                          lineHeight: 1,
                          cursor: "pointer",
                          padding: 0
                        }}
                      >
                        x
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <input
                  ref={(el) => {
                    cardInputRefs.current[p.id] = el;
                  }}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: "none" }}
                  onChange={async (e) => {
                    const files = e.target.files;
                    if (!files || files.length === 0) return;
                    const urls = await readFilesAsDataUrls(files);
                    const updatedPhotos = [...p.photos, ...urls];
                    const ok = await updatePortfolioProjectPhotos(p.id, updatedPhotos);
                    if (ok) {
                      setProjects(
                        projects.map((x) => (x.id === p.id ? { ...x, photos: updatedPhotos } : x))
                      );
                      setNotice(`Added ${urls.length} photo(s) to "${p.title}".`);
                    }
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => cardInputRefs.current[p.id]?.click()}
                >
                  + Add Photos
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={async () => {
                    const ok = await deletePortfolioProject(p.id);
                    if (ok) {
                      setProjects(projects.filter((x) => x.id !== p.id));
                      setNotice("Project removed from portfolio.");
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </RoleShell>
  );
}
