import React from "react";
import Link from "next/link";
import {
  User,
  Code2,
  FolderOpen,
  Map,
  BarChart,
  Phone,
  ShieldCheck,
  ExternalLink,
  Sparkles,
  Cpu,
  Radio,
  FileText
} from "lucide-react";
import { getSession } from "@/app/actions/auth";

export default async function AdminDashboard() {
  const session = await getSession();

  const quickLinks = [
    { title: "01. Introduction", desc: "Hero headline, professional title, bio and resume", href: "/admin/introduction", icon: <User className="w-5 h-5 text-ice-400" /> },
    { title: "02. Technical Skills", desc: "Frontend, backend, databases, cloud and tooling", href: "/admin/skills", icon: <Code2 className="w-5 h-5 text-emerald-400" /> },
    { title: "03. Engineering Journey", desc: "Interactive career milestones and timeline", href: "/admin/journey", icon: <Map className="w-5 h-5 text-sky-400" /> },
    { title: "04. Featured Projects", desc: "Highlight your key engineering works", href: "/admin/projects", icon: <FolderOpen className="w-5 h-5 text-amber-400" /> },
    { title: "08. Live Metrics", desc: "Github stats, years active, projects completed", href: "/admin/metrics", icon: <BarChart className="w-5 h-5 text-violet-400" /> },
    { title: "12. Contact & Socials", desc: "Email, GitHub, LinkedIn, availability badge", href: "/admin/contact", icon: <Phone className="w-5 h-5 text-rose-400" /> },
  ];

  return (
    <main className="p-6 md:p-12 pt-20 md:pt-10 max-w-5xl mx-auto">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10 pb-8 border-b border-ink-3/50">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-emerald-400">
              Mainframe Online • Exclusive Owner Access
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-ice-50 tracking-tight">
            Studio Command Center
          </h1>
          <p className="text-ice-400 text-sm mt-1">
            Authenticated as <strong className="text-ice-200">{session?.email || "Administrator"}</strong>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ink-1/60 hover:bg-ink-2 border border-ink-3 text-ice-200 hover:text-white text-xs font-semibold tracking-wide transition-all shadow-sm"
          >
            <span>Live Portfolio</span>
            <ExternalLink size={14} />
          </Link>
        </div>
      </div>

      {/* Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <div className="p-5 rounded-2xl bg-ink-0/50 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden group">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-ice-500">Security Gate</span>
            <ShieldCheck className="size-5 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-ice-50">L3 Protected</div>
          <p className="text-xs text-ice-400 mt-1">Edge JWT + Session Cookie Guard</p>
        </div>

        <div className="p-5 rounded-2xl bg-ink-0/50 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden group">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-ice-500">3D Scene</span>
            <Cpu className="size-5 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-ice-50">Operational</div>
          <p className="text-xs text-ice-400 mt-1">Three.js Keyboard + Journey Module</p>
        </div>

        <div className="p-5 rounded-2xl bg-ink-0/50 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden group">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-ice-500">Content Engine</span>
            <Radio className="size-5 text-violet-400" />
          </div>
          <div className="text-2xl font-bold text-ice-50">Active Sync</div>
          <p className="text-xs text-ice-400 mt-1">Direct JSON persistence engine</p>
        </div>
      </div>

      {/* Section Quick Access */}
      <div className="mb-6">
        <h2 className="text-lg font-bold text-ice-100 mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-ice-400" />
          <span>Quick Content Editor Shortcuts</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quickLinks.map((item, index) => (
            <Link
              key={index}
              href={item.href}
              className="p-5 rounded-2xl bg-ink-0/40 hover:bg-ink-1/60 border border-ink-3/40 hover:border-ice-500/30 transition-all duration-300 flex items-start gap-4 group shadow-sm hover:shadow-lg hover:shadow-ice-500/5"
            >
              <div className="p-3 rounded-xl bg-ink-2/60 border border-ink-3 group-hover:scale-105 group-hover:border-ice-500/30 transition-all">
                {item.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-ice-100 group-hover:text-white text-base">
                    {item.title}
                  </h3>
                  <span className="text-xs font-mono text-ice-500 group-hover:text-ice-300 transition-colors">
                    Edit →
                  </span>
                </div>
                <p className="text-xs text-ice-400 mt-1 line-clamp-1">
                  {item.desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
