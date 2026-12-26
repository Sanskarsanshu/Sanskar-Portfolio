"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle2, Star, Quote } from "lucide-react";

interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  company: string;
  content: string;
  rating: number;
}

export default function TestimonialsAdminPage() {
  const [items, setItems] = useState<TestimonialItem[]>([
    {
      id: "t1",
      name: "Engineering Lead",
      role: "VP of Engineering",
      company: "Tech Systems",
      content: "Sanskar delivers clean, robust full stack systems with rare speed and architectural clarity. His depth in modern Next.js and backend microservices is stellar.",
      rating: 5,
    },
    {
      id: "t2",
      name: "Product Partner",
      role: "Lead Architect",
      company: "AI Labs",
      content: "One of the most dependable engineers I've worked with. He took our prototype to a bulletproof production grade app with comprehensive testing.",
      rating: 5,
    },
  ]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.testimonials) {
          setItems(res.data.testimonials);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const saveItems = async (updated: TestimonialItem[]) => {
    setItems(updated);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "testimonials", data: updated }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMsg("Testimonials updated successfully!");
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch {
      setStatusMsg("Failed to persist testimonials.");
    }
  };

  const addItem = () => {
    const fresh: TestimonialItem = {
      id: Date.now().toString(),
      name: "Client or Colleague Name",
      role: "Senior Developer / Director",
      company: "Company Name",
      content: "Write testimonial feedback and review.",
      rating: 5,
    };
    saveItems([fresh, ...items]);
  };

  const updateItem = (id: string, field: keyof TestimonialItem, val: any) => {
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
          <span className="text-xs font-bold uppercase tracking-widest text-yellow-400">
            Publishing • 09
          </span>
          <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-ice-50 to-ice-300 tracking-tight mt-1">
            Testimonials & Recommendations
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
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 text-xs font-semibold tracking-wide transition-all shadow-sm"
          >
            <Plus size={16} />
            <span>Add Review</span>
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
                <Quote className="size-5 text-yellow-400" />
                <input
                  type="text"
                  value={it.name}
                  onChange={(e) => updateItem(it.id, "name", e.target.value)}
                  className="bg-transparent font-bold text-ice-100 text-base md:text-lg outline-none border-b border-transparent focus:border-yellow-400 px-1"
                />
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 mr-2 text-yellow-400">
                  <Star size={14} fill="currentColor" />
                  <span className="text-xs font-mono font-bold">{it.rating}.0</span>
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Role
                </label>
                <input
                  type="text"
                  value={it.role}
                  onChange={(e) => updateItem(it.id, "role", e.target.value)}
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-4 py-2 text-xs text-ice-200 outline-none focus:border-yellow-400"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Company / Team
                </label>
                <input
                  type="text"
                  value={it.company}
                  onChange={(e) => updateItem(it.id, "company", e.target.value)}
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-4 py-2 text-xs text-ice-200 outline-none focus:border-yellow-400"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                Testimonial Text
              </label>
              <textarea
                value={it.content}
                rows={3}
                onChange={(e) => updateItem(it.id, "content", e.target.value)}
                className="w-full bg-ink-1/60 border border-ink-3 rounded-xl p-4 text-xs leading-relaxed text-ice-300 outline-none focus:border-yellow-400 resize-none"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
