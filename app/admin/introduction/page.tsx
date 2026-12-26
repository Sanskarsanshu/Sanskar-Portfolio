"use client";

import React, { useEffect, useState } from "react";
import EditableField from "@/components/admin/EditableField";
import { UploadCloud, CheckCircle2 } from "lucide-react";

export default function IntroductionAdminPage() {
  const [data, setData] = useState({
    name: "Sanskar Singh",
    title: "Full Stack Developer | Web Applications & Systems",
    bio: "I build full-stack systems, AI-powered applications, and reliable web products from architecture to deployment.",
    resumeUrl: "/resume.pdf",
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.introduction) {
          setData(res.data.introduction);
        }
      })
      .catch((err) => console.error("Failed to load intro content:", err));
  }, []);

  const saveField = async (field: string, value: string) => {
    const updated = { ...data, [field]: value };
    setData(updated);

    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "introduction", data: updated }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMsg(`Saved ${field} successfully!`);
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch {
      setStatusMsg("Failed to save changes. Please check server.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-ice-500">
            Profile Setup • 01
          </span>
          <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-ice-50 to-ice-300 tracking-tight mt-1">
            Introduction Setup
          </h2>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium animate-fadeIn">
            <CheckCircle2 size={16} />
            <span>{statusMsg}</span>
          </div>
        )}
      </div>

      <div className="p-8 md:p-10 rounded-[2rem] bg-ink-0/40 border border-ink-3/40 backdrop-blur-2xl shadow-2xl relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-ice-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <EditableField
            label="Name"
            initialValue={data.name}
            onSave={(val) => saveField("name", val)}
          />

          <EditableField
            label="Professional Title"
            initialValue={data.title}
            maxLength={100}
            onSave={(val) => saveField("title", val)}
          />

          <EditableField
            label="Introduction / Bio"
            initialValue={data.bio}
            multiline={true}
            maxLength={300}
            onSave={(val) => saveField("bio", val)}
          />

          <div className="flex flex-col mb-4 w-full">
            <div className="flex justify-between items-end mb-3 px-1">
              <label className="text-xs font-bold uppercase tracking-widest text-ice-400">
                Resume Document
              </label>
              <span className="text-xs text-ice-500 font-mono">Current: {data.resumeUrl}</span>
            </div>

            <div className="w-full flex items-center justify-center">
              <div className="w-full">
                <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-ink-3 hover:border-ice-500/40 rounded-2xl cursor-pointer bg-ink-1/30 hover:bg-ink-1/50 transition-all duration-300 group shadow-inner">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <div className="size-12 rounded-full bg-ice-500/10 flex items-center justify-center mb-3 group-hover:scale-110 group-hover:bg-ice-500/20 transition-all duration-300">
                      <UploadCloud className="w-6 h-6 text-ice-400 group-hover:text-ice-300 transition-colors" />
                    </div>
                    <p className="text-[14px] font-medium text-ice-300 group-hover:text-ice-100 transition-colors">
                      Upload your latest resume
                    </p>
                    <p className="text-xs text-ice-500/70 mt-1">PDF up to 5MB</p>
                  </div>
                  <input type="file" className="hidden" accept=".pdf" />
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
