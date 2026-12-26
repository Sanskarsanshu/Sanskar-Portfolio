"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle2, FileText, Calendar, ExternalLink } from "lucide-react";

interface ArticleItem {
  id: string;
  title: string;
  date: string;
  readTime: string;
  excerpt: string;
  tags: string[];
  url: string;
}

export default function BlogAdminPage() {
  const [articles, setArticles] = useState<ArticleItem[]>([
    {
      id: "a1",
      title: "Building Production-Grade RAG Systems with Vector Caching",
      date: "Oct 2024",
      readTime: "6 min read",
      excerpt: "Deep dive into reducing latency and token costs when building enterprise retrieval-augmented generation pipelines.",
      tags: ["AI", "RAG", "FastAPI", "Python"],
      url: "https://medium.com/@sanskar",
    },
    {
      id: "a2",
      title: "Mastering Three.js & Shader Materials in Next.js App Router",
      date: "Sep 2024",
      readTime: "8 min read",
      excerpt: "Architectural blueprint for embedding reactive 3D WebGL scenes without compromising Lighthouse scores and mobile FPS.",
      tags: ["WebGL", "Three.js", "Next.js", "Performance"],
      url: "https://medium.com/@sanskar",
    },
  ]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.blog) {
          setArticles(res.data.blog);
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const saveArticles = async (updated: ArticleItem[]) => {
    setArticles(updated);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "blog", data: updated }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMsg("Articles updated successfully!");
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch {
      setStatusMsg("Failed to persist articles.");
    }
  };

  const addArticle = () => {
    const fresh: ArticleItem = {
      id: Date.now().toString(),
      title: "New Technical Post",
      date: "Oct 2025",
      readTime: "5 min read",
      excerpt: "Overview of technical topic, architectural decisions, and learnings.",
      tags: ["Engineering", "Web Dev"],
      url: "https://medium.com",
    };
    saveArticles([fresh, ...articles]);
  };

  const updateItem = (id: string, field: keyof ArticleItem, val: any) => {
    const updated = articles.map((a) => (a.id === id ? { ...a, [field]: val } : a));
    saveArticles(updated);
  };

  const removeItem = (id: string) => {
    const updated = articles.filter((a) => a.id !== id);
    saveArticles(updated);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">
            Publishing • 07
          </span>
          <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-ice-50 to-ice-300 tracking-tight mt-1">
            Technical Blog & Articles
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
            onClick={addArticle}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-semibold tracking-wide transition-all shadow-sm"
          >
            <Plus size={16} />
            <span>Add Article</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        {articles.map((item) => (
          <div
            key={item.id}
            className="p-6 md:p-8 rounded-[1.8rem] bg-ink-0/40 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden flex flex-col gap-4 shadow-sm"
          >
            <div className="flex items-center justify-between pb-3 border-b border-ink-3/30">
              <div className="flex items-center gap-2.5">
                <FileText className="size-5 text-indigo-400" />
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => updateItem(item.id, "title", e.target.value)}
                  className="bg-transparent font-bold text-ice-100 text-base md:text-lg outline-none border-b border-transparent focus:border-indigo-400 px-1"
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Publication Date
                </label>
                <input
                  type="text"
                  value={item.date}
                  onChange={(e) => updateItem(item.id, "date", e.target.value)}
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-3.5 py-2 text-xs text-ice-200 outline-none focus:border-indigo-400 font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Read Time
                </label>
                <input
                  type="text"
                  value={item.readTime}
                  onChange={(e) => updateItem(item.id, "readTime", e.target.value)}
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-3.5 py-2 text-xs text-ice-200 outline-none focus:border-indigo-400"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={item.tags.join(", ")}
                  onChange={(e) =>
                    updateItem(
                      item.id,
                      "tags",
                      e.target.value.split(",").map((t) => t.trim()).filter(Boolean)
                    )
                  }
                  className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-3.5 py-2 text-xs text-ice-200 outline-none focus:border-indigo-400 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-ice-400 block mb-1">
                Excerpt / Summary
              </label>
              <textarea
                value={item.excerpt}
                rows={2}
                onChange={(e) => updateItem(item.id, "excerpt", e.target.value)}
                className="w-full bg-ink-1/60 border border-ink-3 rounded-xl p-3.5 text-xs leading-relaxed text-ice-300 outline-none focus:border-indigo-400 resize-none"
              />
            </div>

            <div className="flex items-center gap-2 bg-ink-1/40 border border-ink-3 rounded-xl px-3 py-2">
              <ExternalLink size={14} className="text-ice-400 shrink-0" />
              <input
                type="text"
                placeholder="Article URL"
                value={item.url}
                onChange={(e) => updateItem(item.id, "url", e.target.value)}
                className="bg-transparent text-xs text-ice-200 outline-none w-full"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
