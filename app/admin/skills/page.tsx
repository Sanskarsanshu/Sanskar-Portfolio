"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle2, Code2 } from "lucide-react";

interface SkillCategory {
  category: string;
  items: string[];
}

export default function SkillsAdminPage() {
  const [skills, setSkills] = useState<SkillCategory[]>([
    { category: "Frontend", items: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Three.js", "GSAP"] },
    { category: "Backend", items: ["Node.js", "Express", "Python", "FastAPI", "RESTful APIs", "GraphQL"] },
    { category: "Databases", items: ["PostgreSQL", "MongoDB", "Redis", "Supabase", "Prisma"] },
    { category: "DevOps & Cloud", items: ["Docker", "AWS", "Vercel", "Git/GitHub", "CI/CD", "Linux"] },
  ]);
  const [newSkillInput, setNewSkillInput] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.skills) {
          setSkills(res.data.skills);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const saveSkills = async (updated: SkillCategory[]) => {
    setSkills(updated);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "skills", data: updated }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMsg("Technical skills updated successfully!");
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch {
      setStatusMsg("Failed to persist skills update.");
    }
  };

  const addSkill = (categoryIndex: number) => {
    const cat = skills[categoryIndex].category;
    const text = (newSkillInput[cat] || "").trim();
    if (!text) return;

    const updated = [...skills];
    updated[categoryIndex].items.push(text);
    saveSkills(updated);
    setNewSkillInput({ ...newSkillInput, [cat]: "" });
  };

  const removeSkill = (categoryIndex: number, skillIndex: number) => {
    const updated = [...skills];
    updated[categoryIndex].items.splice(skillIndex, 1);
    saveSkills(updated);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
            Professional • 02
          </span>
          <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-ice-50 to-ice-300 tracking-tight mt-1">
            Technical Skills Stack
          </h2>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
            <CheckCircle2 size={16} />
            <span>{statusMsg}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {skills.map((cat, catIdx) => (
          <div
            key={catIdx}
            className="p-6 rounded-[1.8rem] bg-ink-0/40 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <Code2 className="size-5 text-emerald-400" />
                <h3 className="font-bold text-ice-100 text-lg">{cat.category}</h3>
              </div>

              <div className="flex flex-wrap gap-2 mb-6">
                {cat.items.map((skill, sIdx) => (
                  <span
                    key={sIdx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ink-2/60 border border-ink-3 text-ice-200 text-xs font-mono group"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => removeSkill(catIdx, sIdx)}
                      className="opacity-40 hover:opacity-100 hover:text-red-400 transition-opacity"
                      title="Remove skill"
                    >
                      <Trash2 size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-ink-3/40">
              <input
                type="text"
                placeholder={`Add ${cat.category} skill...`}
                value={newSkillInput[cat.category] || ""}
                onChange={(e) =>
                  setNewSkillInput({ ...newSkillInput, [cat.category]: e.target.value })
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkill(catIdx);
                  }
                }}
                className="flex-1 bg-ink-1/60 border border-ink-3 rounded-xl px-3 py-2 text-xs text-ice-100 placeholder:text-ice-500/50 outline-none focus:border-emerald-500/50"
              />
              <button
                type="button"
                onClick={() => addSkill(catIdx)}
                className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition-colors"
                title="Add skill"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
