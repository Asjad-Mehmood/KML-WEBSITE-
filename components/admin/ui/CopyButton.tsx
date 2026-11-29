"use client";

// Copies a text (an email address, the page's link) and says so for a moment.
import { useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";

export default function CopyButton({ text, label, link = false, className = "" }: { text?: string; label: string; link?: boolean; className?: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text ?? window.location.href);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      // nothing copied; the button just doesn't tick
    }
  };
  const Icon = done ? Check : link ? Link2 : Copy;
  return (
    <button type="button" onClick={copy} title={label} aria-label={label} className={`p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer ${className}`}>
      <Icon className={`w-3.5 h-3.5 ${done ? "text-emerald-400" : ""}`} aria-hidden />
    </button>
  );
}
