"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle2, PenTool, Layers } from "lucide-react";

interface ServiceItem {
  id: string;
  title: string;
  tagline: string;
  description: string;
  deliverables: string[];
}

export default function ServicesAdminPage() {
  const [services, setServices] = useState<ServiceItem[]>([
    {
      id: "srv1",
      title: "Full-Stack Web Systems",
      tagline: "End-to-End Enterprise & Consumer Applications",
      description: "Engineering scalable modern web platforms from reactive Next.js client layers to resilient cloud APIs and database schemas.",
      deliverables: ["Next.js & React 19", "Node.js & Python Services", "PostgreSQL / Redis", "Authentication & Roles"],
    },
    {
      id: "srv2",
      title: "AI & RAG Engine Architecture",
      tagline: "Custom Intelligent Copilots & Neural Retrieval",
      description: "Designing semantic retrieval pipelines, embedding caches, vector search stores and autonomous agent integration.",
      deliverables: ["LangChain & LlamaIndex", "Vector DBs (Chroma/Pinecone)", "Context Engineering", "Streaming Responses"],
    },
    {
      id: "srv3",
      title: "Interactive 3D & Creative Engineering",
      tagline: "WebGL, Spatial Interactions & Immersive Graphics",
      description: "Developing captivating interactive 3D web spaces with Three.js, React Three Fiber, GLSL shaders and smooth scroll physics.",
      deliverables: ["Three.js / R3F", "Custom Shaders & Lighting", "Lenis Smooth Scroll", "Optimized WebGL Pipelines"],
    },
  ]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.services) {
          setServices(res.data.services);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const saveServices = async (updated: ServiceItem[]) => {
    setServices(updated);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "services", data: updated }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMsg("Services updated successfully!");
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch {
      setStatusMsg("Failed to persist services.");
    }
  };

  const addService = () => {
    const fresh: ServiceItem = {
      id: Date.now().toString(),
      title: "New Engineering Service",
      tagline: "Core capability highlight",
      description: "Explain how you deliver value, engineering standards and deliverables.",
      deliverables: ["Key deliverable 1", "Key deliverable 2"],
    };
    saveServices([fresh, ...services]);
  };

  const updateItem = (id: string, field: keyof ServiceItem, val: any) => {
    const updated = services.map((s) => (s.id === id ? { ...s, [field]: val } : s));
    saveServices(updated);
  };

  const removeItem = (id: string) => {
    const updated = services.filter((s) => s.id !== id);
    saveServices(updated);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-pink-400">
            Publishing • 10
          </span>
          <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-ice-50 to-ice-300 tracking-tight mt-1">
            Services & Architectural Capabilities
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
            onClick={addService}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-pink-500/10 hover:bg-pink-500/20 text-pink-300 border border-pink-500/30 text-xs font-semibold tracking-wide transition-all shadow-sm"
          >
            <Plus size={16} />
            <span>Add Service</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {services.map((item) => (
          <div
            key={item.id}
            className="p-6 md:p-8 rounded-[1.8rem] bg-ink-0/40 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden flex flex-col gap-4 shadow-sm"
          >
            <div className="flex items-center justify-between pb-3 border-b border-ink-3/30">
              <div className="flex items-center gap-2.5">
                <PenTool className="size-5 text-pink-400" />
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => updateItem(item.id, "title", e.target.value)}
                  className="bg-transparent font-bold text-ice-100 text-base md:text-lg outline-none border-b border-transparent focus:border-pink-400 px-1"
                />
              </div>

              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="p-1.5 rounded-lg text-ice-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                title="Remove"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                Tagline
              </label>
              <input
                type="text"
                value={item.tagline}
                onChange={(e) => updateItem(item.id, "tagline", e.target.value)}
                className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-4 py-2 text-xs text-ice-200 outline-none focus:border-pink-400"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                Description
              </label>
              <textarea
                value={item.description}
                rows={2}
                onChange={(e) => updateItem(item.id, "description", e.target.value)}
                className="w-full bg-ink-1/60 border border-ink-3 rounded-xl p-3 text-xs leading-relaxed text-ice-300 outline-none focus:border-pink-400 resize-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                Deliverables & Tooling (comma-separated)
              </label>
              <input
                type="text"
                value={item.deliverables.join(", ")}
                onChange={(e) =>
                  updateItem(
                    item.id,
                    "deliverables",
                    e.target.value.split(",").map((d) => d.trim()).filter(Boolean)
                  )
                }
                className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-4 py-2 text-xs text-ice-300 outline-none focus:border-pink-400 font-mono"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
