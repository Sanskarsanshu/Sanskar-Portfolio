"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle2, FolderOpen, ExternalLink } from "lucide-react";
import { GithubIcon } from "@/components/admin/BrandIcons";

interface ProjectItem {
  id: string;
  title: string;
  category: string;
  description: string;
  tags: string[];
  githubUrl: string;
  liveUrl: string;
}

export default function ProjectsAdminPage() {
  const [projects, setProjects] = useState<ProjectItem[]>([
    {
      id: "p1",
      title: "CareerOS — AI Career Copilot",
      category: "Full Stack / AI",
      description: "AI-driven career operating system with resume intelligence, automated application tracking, and real-time candidate matchmaking.",
      tags: ["Next.js 14", "TypeScript", "FastAPI", "PostgreSQL", "Tailwind CSS"],
      githubUrl: "https://github.com/Sanskarsanshu/careeros",
      liveUrl: "https://careeros.demo.app",
    },
    {
      id: "p2",
      title: "MenuMaster & Restaurant Management System",
      category: "Full Stack System",
      description: "Comprehensive multi-role restaurant management engine with live ordering telemetry, kitchen status updates, and festival promotions.",
      tags: ["React", "Node.js", "Express", "MongoDB", "Socket.io"],
      githubUrl: "https://github.com/Sanskarsanshu/menu-management",
      liveUrl: "https://menumaster.demo.app",
    },
    {
      id: "p3",
      title: "Aerospace RAG AI Document Analyzer",
      category: "AI & Retrieval",
      description: "Domain-specific Retrieval Augmented Generation system analyzing technical aerospace telemetry and engineering schematics.",
      tags: ["Python", "LangChain", "ChromaDB", "FastAPI", "React"],
      githubUrl: "https://github.com/Sanskarsanshu/aerospace-rag",
      liveUrl: "https://aerorag.demo.app",
    },
  ]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.projects) {
          setProjects(res.data.projects);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const saveProjects = async (updated: ProjectItem[]) => {
    setProjects(updated);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "projects", data: updated }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMsg("Featured projects updated successfully!");
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch {
      setStatusMsg("Failed to persist projects update.");
    }
  };

  const addProject = () => {
    const fresh: ProjectItem = {
      id: Date.now().toString(),
      title: "New Featured Project",
      category: "Full Stack",
      description: "Write project overview, engineering challenges solved, and architecture highlights.",
      tags: ["Next.js", "TypeScript", "Node.js"],
      githubUrl: "https://github.com/Sanskarsanshu",
      liveUrl: "https://example.com",
    };
    saveProjects([fresh, ...projects]);
  };

  const updateItem = (id: string, field: keyof ProjectItem, val: any) => {
    const updated = projects.map((p) => (p.id === id ? { ...p, [field]: val } : p));
    saveProjects(updated);
  };

  const removeItem = (id: string) => {
    const updated = projects.filter((p) => p.id !== id);
    saveProjects(updated);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Portfolio • 05
          </span>
          <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-ice-50 to-ice-300 tracking-tight mt-1">
            Featured Projects
          </h2>
        </div>

        <div className="flex items-center gap-3">
          {statusMsg && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
              <CheckCircle2 size={16} />
              <span>{statusMsg}</span>
            </div>
          )}
          <button
            type="button"
            onClick={addProject}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold tracking-wide transition-all shadow-sm"
          >
            <Plus size={16} />
            <span>Add Project</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {projects.map((proj) => (
          <div
            key={proj.id}
            className="p-6 md:p-8 rounded-[1.8rem] bg-ink-0/40 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden flex flex-col gap-4 shadow-sm"
          >
            <div className="flex items-center justify-between pb-3 border-b border-ink-3/30">
              <div className="flex items-center gap-2">
                <FolderOpen className="size-5 text-amber-400" />
                <input
                  type="text"
                  value={proj.title}
                  onChange={(e) => updateItem(proj.id, "title", e.target.value)}
                  className="bg-transparent text-base md:text-lg font-bold text-ice-50 outline-none border-b border-transparent focus:border-amber-400 px-1"
                />
              </div>

              <button
                type="button"
                onClick={() => removeItem(proj.id)}
                className="p-1.5 rounded-lg text-ice-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                title="Remove Project"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Category Tag
                </label>
                <input
                  type="text"
                  value={proj.category}
                  onChange={(e) => updateItem(proj.id, "category", e.target.value)}
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-4 py-2 text-xs text-ice-200 outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Tech Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={proj.tags.join(", ")}
                  onChange={(e) =>
                    updateItem(
                      proj.id,
                      "tags",
                      e.target.value.split(",").map((t) => t.trim()).filter(Boolean)
                    )
                  }
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-4 py-2 text-xs text-ice-200 outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                Project Description
              </label>
              <textarea
                value={proj.description}
                rows={3}
                onChange={(e) => updateItem(proj.id, "description", e.target.value)}
                className="w-full bg-ink-1/60 border border-ink-3 rounded-xl p-4 text-xs leading-relaxed text-ice-300 outline-none focus:border-amber-400 resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="flex items-center gap-2 bg-ink-1/40 border border-ink-3 rounded-xl px-3 py-2">
                <GithubIcon className="size-3.5 text-ice-400 shrink-0" />
                <input
                  type="text"
                  placeholder="GitHub URL"
                  value={proj.githubUrl}
                  onChange={(e) => updateItem(proj.id, "githubUrl", e.target.value)}
                  className="bg-transparent text-xs text-ice-200 outline-none w-full"
                />
              </div>

              <div className="flex items-center gap-2 bg-ink-1/40 border border-ink-3 rounded-xl px-3 py-2">
                <ExternalLink size={14} className="text-ice-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Live Demo URL"
                  value={proj.liveUrl}
                  onChange={(e) => updateItem(proj.id, "liveUrl", e.target.value)}
                  className="bg-transparent text-xs text-ice-200 outline-none w-full"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
