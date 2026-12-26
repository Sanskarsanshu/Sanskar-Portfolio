"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle2, Map, Calendar, Briefcase } from "lucide-react";

interface Milestone {
  id: string;
  year: string;
  title: string;
  company: string;
  description: string;
}

export default function JourneyAdminPage() {
  const [milestones, setMilestones] = useState<Milestone[]>([
    {
      id: "1",
      year: "2024 - Present",
      title: "Senior Full Stack & AI Systems Engineer",
      company: "Independent / Creative Tech Studio",
      description: "Architecting end-to-end full stack web platforms, real-time systems, 3D interactive portfolio interfaces and AI RAG pipelines.",
    },
    {
      id: "2",
      year: "2023 - 2024",
      title: "Full Stack Web Developer",
      company: "Engineering & Products",
      description: "Engineered scalable REST/GraphQL APIs, microservices, and reactive web interfaces using Next.js, React, Node.js, and TypeScript.",
    },
    {
      id: "3",
      year: "2022 - 2023",
      title: "Software Engineering & Computer Science",
      company: "Academic & Open Source",
      description: "Authored foundational open source libraries, competitive programming problem solving, and modern distributed systems.",
    },
  ]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.journey) {
          setMilestones(res.data.journey);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const saveMilestones = async (updated: Milestone[]) => {
    setMilestones(updated);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "journey", data: updated }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMsg("Engineering journey milestones updated successfully!");
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch {
      setStatusMsg("Failed to update journey milestones.");
    }
  };

  const addMilestone = () => {
    const fresh: Milestone = {
      id: Date.now().toString(),
      year: "2025",
      title: "New Role / Milestone",
      company: "Company or Project Name",
      description: "Describe key engineering achievements and tech stack applied.",
    };
    saveMilestones([fresh, ...milestones]);
  };

  const updateItem = (id: string, field: keyof Milestone, val: string) => {
    const updated = milestones.map((m) => (m.id === id ? { ...m, [field]: val } : m));
    saveMilestones(updated);
  };

  const removeItem = (id: string) => {
    const updated = milestones.filter((m) => m.id !== id);
    saveMilestones(updated);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-sky-400">
            Professional • 03
          </span>
          <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-ice-50 to-ice-300 tracking-tight mt-1">
            Engineering Journey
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
            onClick={addMilestone}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/30 text-xs font-semibold tracking-wide transition-all shadow-sm"
          >
            <Plus size={16} />
            <span>Add Milestone</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {milestones.map((item) => (
          <div
            key={item.id}
            className="p-6 md:p-8 rounded-[1.8rem] bg-ink-0/40 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden flex flex-col gap-4 shadow-sm"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-ink-3/30">
              <div className="flex items-center gap-2">
                <Calendar className="size-4 text-sky-400" />
                <input
                  type="text"
                  value={item.year}
                  onChange={(e) => updateItem(item.id, "year", e.target.value)}
                  className="bg-transparent border-b border-transparent hover:border-ink-3 focus:border-sky-400 outline-none text-xs font-mono text-sky-300 font-bold px-1"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="p-1.5 rounded-lg text-ice-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  title="Delete Milestone"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Role / Title
                </label>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => updateItem(item.id, "title", e.target.value)}
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-4 py-2.5 text-sm text-ice-100 font-semibold outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Organization / Company
                </label>
                <input
                  type="text"
                  value={item.company}
                  onChange={(e) => updateItem(item.id, "company", e.target.value)}
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-4 py-2.5 text-sm text-ice-200 outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                Description / Highlights
              </label>
              <textarea
                value={item.description}
                rows={3}
                onChange={(e) => updateItem(item.id, "description", e.target.value)}
                className="w-full bg-ink-1/60 border border-ink-3 rounded-xl p-4 text-xs leading-relaxed text-ice-300 outline-none focus:border-sky-400 resize-none"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
