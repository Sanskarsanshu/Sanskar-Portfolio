"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle2, Briefcase, ExternalLink } from "lucide-react";
import { GithubIcon } from "@/components/admin/BrandIcons";

interface OtherProject {
  id: string;
  name: string;
  description: string;
  stars: number;
  forks: number;
  language: string;
  url: string;
}

export default function OtherProjectsAdminPage() {
  const [items, setItems] = useState<OtherProject[]>([
    {
      id: "op1",
      name: "mstrymessage",
      description: "Anonymous messaging platform with cryptographically secure feedback links and verified user dashboards.",
      stars: 12,
      forks: 4,
      language: "TypeScript",
      url: "https://github.com/Sanskarsanshu/mstrymessage",
    },
    {
      id: "op2",
      name: "3D-interactive-journey",
      description: "WebGL Three.js spatial experience with fluid camera movements, shader materials and physics.",
      stars: 28,
      forks: 9,
      language: "JavaScript / GLSL",
      url: "https://github.com/Sanskarsanshu/Sanskar-Portfolio",
    },
  ]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.otherProjects) {
          setItems(res.data.otherProjects);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const saveItems = async (updated: OtherProject[]) => {
    setItems(updated);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "otherProjects", data: updated }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMsg("Other projects updated successfully!");
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch {
      setStatusMsg("Failed to persist other projects.");
    }
  };

  const addItem = () => {
    const fresh: OtherProject = {
      id: Date.now().toString(),
      name: "repo-name",
      description: "Brief summary of utility, algorithms, or tool.",
      stars: 0,
      forks: 0,
      language: "TypeScript",
      url: "https://github.com/Sanskarsanshu",
    };
    saveItems([fresh, ...items]);
  };

  const updateItem = (id: string, field: keyof OtherProject, val: any) => {
    const updated = items.map((it) => (it.id === id ? { ...it, [field]: val } : it));
    saveItems(updated);
  };

  const removeItem = (id: string) => {
    const updated = items.filter((it) => it.id !== id);
    saveItems(updated);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-ice-400">
            Portfolio • 06
          </span>
          <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-ice-50 to-ice-300 tracking-tight mt-1">
            Other Projects & Repositories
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
            onClick={addItem}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ice-500/10 hover:bg-ice-500/20 text-ice-300 border border-ice-500/30 text-xs font-semibold tracking-wide transition-all shadow-sm"
          >
            <Plus size={16} />
            <span>Add Repo</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {items.map((it) => (
          <div
            key={it.id}
            className="p-6 rounded-[1.8rem] bg-ink-0/40 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden flex flex-col justify-between gap-4 shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-ink-3/30 mb-3">
                <div className="flex items-center gap-2">
                  <GithubIcon className="size-4 text-ice-400" />
                  <input
                    type="text"
                    value={it.name}
                    onChange={(e) => updateItem(it.id, "name", e.target.value)}
                    className="bg-transparent font-bold text-ice-100 outline-none text-sm font-mono border-b border-transparent focus:border-ice-400 px-1"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(it.id)}
                  className="p-1.5 rounded-lg text-ice-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  title="Remove"
                >
                  <Trash2 size={15} />
                </button>
              </div>

              <textarea
                value={it.description}
                rows={2}
                onChange={(e) => updateItem(it.id, "description", e.target.value)}
                className="w-full bg-ink-1/60 border border-ink-3 rounded-xl p-3 text-xs leading-relaxed text-ice-300 outline-none focus:border-ice-400 resize-none mb-3"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-ink-3/30">
              <input
                type="text"
                value={it.language}
                onChange={(e) => updateItem(it.id, "language", e.target.value)}
                className="bg-ink-2/60 border border-ink-3 rounded-lg px-2.5 py-1 text-[11px] font-mono text-ice-300 outline-none w-28"
                placeholder="Language"
              />

              <div className="flex items-center gap-1.5 flex-1">
                <ExternalLink size={12} className="text-ice-500 shrink-0" />
                <input
                  type="text"
                  value={it.url}
                  onChange={(e) => updateItem(it.id, "url", e.target.value)}
                  className="bg-transparent text-[11px] font-mono text-ice-400 outline-none w-full"
                  placeholder="URL"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
