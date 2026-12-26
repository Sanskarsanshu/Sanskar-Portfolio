"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Phone, Mail, MapPin, Globe, Radio } from "lucide-react";
import { GithubIcon, LinkedinIcon, TwitterIcon } from "@/components/admin/BrandIcons";

interface ContactData {
  email: string;
  phone: string;
  location: string;
  status: string;
  github: string;
  linkedin: string;
  twitter: string;
  website: string;
}

export default function ContactAdminPage() {
  const [contact, setContact] = useState<ContactData>({
    email: "iamsanskar92@gmail.com",
    phone: "+91 82104 22765",
    location: "Bengaluru / India",
    status: "Available for Senior Roles & High-Impact Projects",
    github: "https://github.com/Sanskarsanshu",
    linkedin: "https://linkedin.com/in/sanskar-singh",
    twitter: "https://twitter.com/sanskar",
    website: "https://sanskarsingh.dev",
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/content")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data?.contact) {
          setContact((prev) => ({ ...prev, ...res.data.contact }));
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const saveContact = async (updated: ContactData) => {
    setContact(updated);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "contact", data: updated }),
      });
      const json = await res.json();
      if (json.success) {
        setStatusMsg("Contact details updated successfully!");
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch {
      setStatusMsg("Failed to persist contact details.");
    }
  };

  const updateField = (key: keyof ContactData, val: string) => {
    saveContact({ ...contact, [key]: val });
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-rose-400">
            Identity • 12
          </span>
          <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-ice-50 to-ice-300 tracking-tight mt-1">
            Contact & Social Profiles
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
        {/* Contact Info Card */}
        <div className="p-8 rounded-[1.8rem] bg-ink-0/40 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden flex flex-col gap-4 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-wider text-ice-300 pb-3 border-b border-ink-3/40 flex items-center gap-2">
            <Radio className="size-4 text-emerald-400" />
            <span>Direct Reach & Status</span>
          </h3>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ice-500 block mb-1">
              Public Administrator Email
            </label>
            <div className="flex items-center gap-2 bg-ink-1/60 border border-ink-3 rounded-xl px-3.5 py-2.5">
              <Mail className="size-4 text-rose-400 shrink-0" />
              <input
                type="email"
                value={contact.email}
                onChange={(e) => updateField("email", e.target.value)}
                className="bg-transparent text-xs text-ice-100 outline-none w-full"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ice-500 block mb-1">
              Phone / WhatsApp
            </label>
            <div className="flex items-center gap-2 bg-ink-1/60 border border-ink-3 rounded-xl px-3.5 py-2.5">
              <Phone className="size-4 text-rose-400 shrink-0" />
              <input
                type="text"
                value={contact.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                className="bg-transparent text-xs text-ice-100 outline-none w-full"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ice-500 block mb-1">
              Location / Timezone
            </label>
            <div className="flex items-center gap-2 bg-ink-1/60 border border-ink-3 rounded-xl px-3.5 py-2.5">
              <MapPin className="size-4 text-rose-400 shrink-0" />
              <input
                type="text"
                value={contact.location}
                onChange={(e) => updateField("location", e.target.value)}
                className="bg-transparent text-xs text-ice-100 outline-none w-full"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ice-500 block mb-1">
              Availability Badge Status
            </label>
            <input
              type="text"
              value={contact.status}
              onChange={(e) => updateField("status", e.target.value)}
              className="w-full bg-ink-1/60 border border-ink-3 rounded-xl px-3.5 py-2.5 text-xs text-emerald-300 outline-none focus:border-emerald-500/50"
            />
          </div>
        </div>

        {/* Social Links Card */}
        <div className="p-8 rounded-[1.8rem] bg-ink-0/40 border border-ink-3/40 backdrop-blur-xl relative overflow-hidden flex flex-col gap-4 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-wider text-ice-300 pb-3 border-b border-ink-3/40 flex items-center gap-2">
            <Globe className="size-4 text-sky-400" />
            <span>Online Presence & Social Links</span>
          </h3>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ice-500 block mb-1">
              GitHub URL
            </label>
            <div className="flex items-center gap-2 bg-ink-1/60 border border-ink-3 rounded-xl px-3.5 py-2.5">
              <GithubIcon className="size-4 text-ice-300 shrink-0" />
              <input
                type="text"
                value={contact.github}
                onChange={(e) => updateField("github", e.target.value)}
                className="bg-transparent text-xs text-ice-100 outline-none w-full"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ice-500 block mb-1">
              LinkedIn URL
            </label>
            <div className="flex items-center gap-2 bg-ink-1/60 border border-ink-3 rounded-xl px-3.5 py-2.5">
              <LinkedinIcon className="size-4 text-sky-400 shrink-0" />
              <input
                type="text"
                value={contact.linkedin}
                onChange={(e) => updateField("linkedin", e.target.value)}
                className="bg-transparent text-xs text-ice-100 outline-none w-full"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ice-500 block mb-1">
              Twitter / X URL
            </label>
            <div className="flex items-center gap-2 bg-ink-1/60 border border-ink-3 rounded-xl px-3.5 py-2.5">
              <TwitterIcon className="size-4 text-sky-300 shrink-0" />
              <input
                type="text"
                value={contact.twitter}
                onChange={(e) => updateField("twitter", e.target.value)}
                className="bg-transparent text-xs text-ice-100 outline-none w-full"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-ice-500 block mb-1">
              Personal Portfolio Domain
            </label>
            <div className="flex items-center gap-2 bg-ink-1/60 border border-ink-3 rounded-xl px-3.5 py-2.5">
              <Globe className="size-4 text-teal-400 shrink-0" />
              <input
                type="text"
                value={contact.website}
                onChange={(e) => updateField("website", e.target.value)}
                className="bg-transparent text-xs text-ice-100 outline-none w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
