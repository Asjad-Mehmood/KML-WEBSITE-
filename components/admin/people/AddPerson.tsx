"use client";

// Admin → People → Add a person: a new account, already confirmed; their page opens after.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus, X } from "lucide-react";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { createPerson } from "@/lib/admin/actions/people";
import { personPath } from "@/lib/admin/routes";

const input = "w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-white text-base sm:text-sm focus:outline-none focus:border-blue-500";
const label = "block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1";
const ROLES: [string, string][] = [
  ["Surveyor", "Surveyor"],
  ["Senior Surveyor", "Senior Surveyor"],
  ["Cadastral Lead", "Cadastral Lead"],
  ["Civil Engineer", "Civil Engineer"],
  ["GIS Specialist", "GIS Specialist"],
  ["ADMIN", "Administrator"],
];

export default function AddPerson() {
  const router = useRouter();
  const { toast } = useAdminFrame();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [f, setF] = useState({ name: "", email: "", organization: "", role: "Surveyor", password: "" });
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await createPerson(f);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast(`Added ${f.name.trim()}`);
    setOpen(false);
    setF({ name: "", email: "", organization: "", role: "Surveyor", password: "" });
    router.push(personPath(r.id!));
  };
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer">
        <UserPlus className="w-4 h-4" aria-hidden /> Add a person
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Add a person">
          <form onSubmit={save} className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <button type="button" onClick={() => setOpen(false)} className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer" aria-label="Close">
              <X className="w-4 h-4" aria-hidden />
            </button>
            <h3 className="text-lg font-bold text-white">Add a person</h3>
            <p className="text-xs text-slate-400">The account is confirmed already. Send them the password yourself.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className={label}>Name</span>
                <input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={input} />
              </label>
              <label className="block">
                <span className={label}>Email</span>
                <input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={input} />
              </label>
              <label className="block">
                <span className={label}>Organisation</span>
                <input value={f.organization} onChange={(e) => setF({ ...f, organization: e.target.value })} className={input} placeholder="Independent Surveyor" />
              </label>
              <label className="block">
                <span className={label}>Role</span>
                <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} className={input}>
                  {ROLES.map(([v, t]) => (
                    <option key={v} value={v}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block">
              <span className={label}>Password (8 characters or more)</span>
              <input type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} className={input} />
            </label>
            {error && <p className="text-xs font-semibold text-rose-300">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={busy} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold cursor-pointer disabled:opacity-50">
                {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />} Add
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
