"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle2, Image as ImageIcon, Video, Eye } from "lucide-react";

interface GalleryItem {
  id: string;
  title: string;
  type: "image" | "video";
  url: string;
  caption: string;
}

export default function GalleryAdminPage() {
  const [items, setItems] = useState<GalleryItem[]>([
    {
      id: "g1",
      title: "3D Spatial Journey Showcase",
      type: "video",
      url: "/showcase.mp4",
      caption: "Real-time WebGL spatial interactive journey demonstration.",
    },
    {
      id: "g2",
      title: "Mainframe Telemetry Interface",
      type: "image",
      url: "https://soft-zoom-63098134.figma.site/_assets/v11/5c9f982199fde1d9b85a20e5396f0fa7bacaf9a3.png?w=2560",
      caption: "Creative studio spotlight authentication architecture.",
    },
  ]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.gallery) {
          setItems(res.data.gallery);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const saveItems = async (updated: GalleryItem[]) => {
    setItems(updated);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "gallery", data: updated }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMsg("Gallery updated successfully!");
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch {
      setStatusMsg("Failed to persist gallery.");
    }
  };

  const addItem = () => {
    const fresh: GalleryItem = {
      id: Date.now().toString(),
      title: "New Media Asset",
      type: "image",
      url: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200",
      caption: "Asset caption or context",
    };
    saveItems([fresh, ...items]);
  };

  const updateItem = (id: string, field: keyof GalleryItem, val: any) => {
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
          <span className="text-xs font-bold uppercase tracking-widest text-teal-400">
            Portfolio • 11
          </span>
          <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-ice-50 to-ice-300 tracking-tight mt-1">
            Personal Gallery & Media Slideshow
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
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-semibold tracking-wide transition-all shadow-sm"
          >
            <Plus size={16} />
            <span>Add Asset</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {items.map((it) => (
          <div
            key={it.id}
            className="p-6 rounded-[1.8rem] bg-ink-0/40 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden flex flex-col justify-between gap-4 shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-ink-3/30 mb-3">
                <div className="flex items-center gap-2">
                  {it.type === "video" ? (
                    <Video className="size-4 text-teal-400" />
                  ) : (
                    <ImageIcon className="size-4 text-teal-400" />
                  )}
                  <input
                    type="text"
                    value={it.title}
                    onChange={(e) => updateItem(it.id, "title", e.target.value)}
                    className="bg-transparent font-bold text-ice-100 text-sm outline-none border-b border-transparent focus:border-teal-400 px-1"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={it.type}
                    onChange={(e) => updateItem(it.id, "type", e.target.value)}
                    className="bg-ink-2/60 border border-ink-3 rounded-lg px-2 py-1 text-[11px] font-mono text-ice-300 outline-none"
                  >
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeItem(it.id)}
                    className="p-1.5 rounded-lg text-ice-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    title="Remove"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="mb-3">
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Media URL
                </label>
                <input
                  type="text"
                  value={it.url}
                  onChange={(e) => updateItem(it.id, "url", e.target.value)}
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-3 py-2 text-xs font-mono text-ice-200 outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Caption
                </label>
                <input
                  type="text"
                  value={it.caption}
                  onChange={(e) => updateItem(it.id, "caption", e.target.value)}
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-3 py-2 text-xs text-ice-300 outline-none focus:border-teal-400"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
