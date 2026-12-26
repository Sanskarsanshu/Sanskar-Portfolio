"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle2, Trophy, Award } from "lucide-react";

interface RecognitionItem {
  id: string;
  title: string;
  issuer: string;
  year: string;
  description: string;
}

export default function RecognitionAdminPage() {
  const [items, setItems] = useState<RecognitionItem[]>([
    {
      id: "rec1",
      title: "Winner / Top Finalist — Smart India Hackathon",
      issuer: "Ministry of Education / AICTE",
      year: "2023",
      description: "Designed and engineered an automated problem-solving system tackling complex workflow automation.",
    },
    {
      id: "rec2",
      title: "Aerothon Hackathon National Finalist",
      issuer: "Aerospace Systems & Autonomous Tech",
      year: "2024",
      description: "Engineered high-throughput RAG pipeline for aircraft maintenance manual indexing and neural search.",
    },
  ]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.recognition) {
          setItems(res.data.recognition);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const saveItems = async (updated: RecognitionItem[]) => {
    setItems(updated);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "recognition", data: updated }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMsg("Recognition items updated successfully!");
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch {
      setStatusMsg("Failed to persist recognition items.");
    }
  };

  const addItem = () => {
    const fresh: RecognitionItem = {
      id: Date.now().toString(),
      title: "Award or Hackathon Honor",
      issuer: "Issuing Organization / Event",
      year: "2025",
      description: "Summary of recognition and engineering distinction.",
    };
    saveItems([fresh, ...items]);
  };

  const updateItem = (id: string, field: keyof RecognitionItem, val: string) => {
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
          <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Professional • 04
          </span>
          <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-ice-50 to-ice-300 tracking-tight mt-1">
            Recognition & Honors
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
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold tracking-wide transition-all shadow-sm"
          >
            <Plus size={16} />
            <span>Add Honor</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {items.map((it) => (
          <div
            key={it.id}
            className="p-6 md:p-8 rounded-[1.8rem] bg-ink-0/40 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden flex flex-col gap-4 shadow-sm"
          >
            <div className="flex items-center justify-between pb-3 border-b border-ink-3/30">
              <div className="flex items-center gap-2.5">
                <Trophy className="size-5 text-amber-400" />
                <input
                  type="text"
                  value={it.title}
                  onChange={(e) => updateItem(it.id, "title", e.target.value)}
                  className="bg-transparent font-bold text-ice-100 text-base md:text-lg outline-none border-b border-transparent focus:border-amber-400 px-1"
                />
              </div>

              <button
                type="button"
                onClick={() => removeItem(it.id)}
                className="p-1.5 rounded-lg text-ice-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                title="Remove"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Issuer / Organization
                </label>
                <input
                  type="text"
                  value={it.issuer}
                  onChange={(e) => updateItem(it.id, "issuer", e.target.value)}
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-4 py-2 text-xs text-ice-200 outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Year
                </label>
                <input
                  type="text"
                  value={it.year}
                  onChange={(e) => updateItem(it.id, "year", e.target.value)}
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-4 py-2 text-xs text-ice-200 outline-none focus:border-amber-400 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                Description
              </label>
              <textarea
                value={it.description}
                rows={2}
                onChange={(e) => updateItem(it.id, "description", e.target.value)}
                className="w-full bg-ink-1/60 border border-ink-3 rounded-xl p-3 text-xs leading-relaxed text-ice-300 outline-none focus:border-amber-400 resize-none"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
