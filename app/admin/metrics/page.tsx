"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, BarChart, Activity, Zap, GitCommit, Clock } from "lucide-react";

interface MetricsData {
  yearsExperience: string;
  projectsCompleted: string;
  openSourceContributions: string;
  uptime: string;
  totalCommits: string;
  codeReviews: string;
}

export default function MetricsAdminPage() {
  const [metrics, setMetrics] = useState<MetricsData>({
    yearsExperience: "3+",
    projectsCompleted: "25+",
    openSourceContributions: "500+",
    uptime: "99.9%",
    totalCommits: "1,400+",
    codeReviews: "180+",
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.metrics) {
          setMetrics((prev) => ({ ...prev, ...res.data.metrics }));
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const saveMetrics = async (updated: MetricsData) => {
    setMetrics(updated);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "metrics", data: updated }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMsg("Live portfolio metrics updated successfully!");
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch {
      setStatusMsg("Failed to persist metrics update.");
    }
  };

  const updateField = (key: keyof MetricsData, val: string) => {
    saveMetrics({ ...metrics, [key]: val });
  };

  const items: { label: string; key: keyof MetricsData; icon: any; hint: string }[] = [
    { label: "Years Experience", key: "yearsExperience", icon: Clock, hint: "Total professional engineering tenure" },
    { label: "Completed Projects", key: "projectsCompleted", icon: Zap, hint: "Full stack platforms and applications shipped" },
    { label: "Open Source Contributions", key: "openSourceContributions", icon: GitCommit, hint: "Merged PRs and community tools" },
    { label: "Platform Uptime", key: "uptime", icon: Activity, hint: "Reliability of live production infrastructure" },
    { label: "Total Code Commits", key: "totalCommits", icon: BarChart, hint: "GitHub repository total recorded commits" },
    { label: "Code Reviews & Audits", key: "codeReviews", icon: CheckCircle2, hint: "Architectural reviews and quality audits" },
  ];

  return (
    <div className="max-w-4xl mx-auto py-8 px-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-violet-400">
            Identity • 08
          </span>
          <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-ice-50 to-ice-300 tracking-tight mt-1">
            Telemetry & Metrics
          </h2>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
            <CheckCircle2 size={16} />
            <span>{statusMsg}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <div
              key={it.key}
              className="p-6 rounded-[1.8rem] bg-ink-0/40 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden flex flex-col justify-between group shadow-sm"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ice-500">
                  {it.label}
                </span>
                <Icon className="size-5 text-violet-400 group-hover:scale-110 transition-transform" />
              </div>

              <input
                type="text"
                value={metrics[it.key]}
                onChange={(e) => updateField(it.key, e.target.value)}
                className="bg-ink-1/60 border border-ink-3 rounded-2xl px-4 py-3 text-2xl font-bold font-mono text-ice-50 outline-none focus:border-violet-500/60 mb-2"
              />

              <p className="text-[11px] text-ice-500/70">{it.hint}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
