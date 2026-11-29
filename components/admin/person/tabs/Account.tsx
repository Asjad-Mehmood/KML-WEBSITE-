"use client";

// Admin → a person → Account: profile, email confirmation, release emails, account controls and what admins changed (app/admin/people/[id]/[[...tab]]/page.tsx).
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail, Save, ScrollText, User } from "lucide-react";
import EmailConfirmPanel from "@/components/admin/EmailConfirmPanel";
import AccountControls from "@/components/admin/AccountControls";
import { adminFetch } from "@/components/admin/adminFetch";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { updatePerson } from "@/lib/admin/actions/people";
import { card, fmtDate, fmtDateTime, input, type Person } from "@/components/admin/person/parts";

export default function PersonAccount({ data }: { data: Person }) {
  const router = useRouter();
  const { toast: onToast } = useAdminFrame();
  const u = data.user;
  const reload = () => router.refresh();
  const initial = {
    name: u.name || "",
    email: u.email || "",
    organization: u.organization || "",
    role: u.role || "Surveyor",
    password: "",
  };
  const [editForm, setEditForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const profileChanged =
    editForm.name !== initial.name || editForm.email !== initial.email || editForm.organization !== initial.organization || editForm.role !== initial.role || !!editForm.password;
  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const r = await updatePerson(u.id, editForm);
    setSaving(false);
    if (r.ok) {
      onToast(`Saved ${editForm.name.trim()}`);
      setEditForm((f) => ({ ...f, password: "" }));
      reload();
    } else onToast(r.error, "error");
  };
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-5">
        <form onSubmit={saveProfile} className={`${card} p-5 space-y-4`}>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <User className="w-4 h-4 text-blue-400" /> Profile
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Name</span>
              <input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className={input} />
            </label>
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Email</span>
              <input type="email" required value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className={input} />
            </label>
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Organization</span>
              <input
                value={editForm.organization}
                onChange={(e) => setEditForm({ ...editForm, organization: e.target.value })}
                className={input}
                placeholder="Independent Surveyor"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Role</span>
              <select value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })} className={input}>
                {editForm.role && !["Surveyor", "Senior Surveyor", "Cadastral Lead", "Civil Engineer", "GIS Specialist", "ADMIN"].includes(editForm.role) && (
                  <option value={editForm.role}>{editForm.role} (as they typed it)</option>
                )}
                <option value="Surveyor">Surveyor</option>
                <option value="Senior Surveyor">Senior Surveyor</option>
                <option value="Cadastral Lead">Cadastral Lead</option>
                <option value="Civil Engineer">Civil Engineer</option>
                <option value="GIS Specialist">GIS Specialist</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">New password (optional)</span>
            <input
              type="password"
              autoComplete="new-password"
              value={editForm.password}
              onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
              className={input}
              placeholder="Leave empty to keep theirs"
            />
          </label>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500 font-mono">ID {u.id}</span>
            <button
              type="submit"
              disabled={saving || !profileChanged}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
            </button>
          </div>
        </form>

        <EmailConfirmPanel userId={u.id} status={data.emailStatus} isAdmin={u.role === "ADMIN"} fetcher={adminFetch} onChanged={reload} onToast={onToast} />

        <section className={`${card} p-5 space-y-3`}>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Mail className="w-4 h-4 text-blue-400" /> Release emails
          </h3>
          <p className="text-xs text-slate-400">
            {data.optedOut ? `Stopped them on ${fmtDate(data.optedOut)}; they get no more release emails.` : "They get an email when a program they use has a new version."}
          </p>
          {data.releaseEmails.length === 0 ? (
            <p className="text-xs text-slate-500">None sent yet.</p>
          ) : (
            <ul className="divide-y divide-slate-800 text-xs">
              {data.releaseEmails.map((r, i) => (
                <li key={i} className="py-2 flex items-start justify-between gap-3">
                  <span className="text-slate-200 min-w-0">
                    {r.subject}
                    {r.error && <span className="block text-[11px] text-rose-300 break-words">{r.error}</span>}
                  </span>
                  <span className={`shrink-0 font-semibold ${r.status === "sent" ? "text-emerald-300" : r.status === "failed" ? "text-rose-300" : "text-slate-400"}`}>
                    {r.status === "sent" ? `Sent ${fmtDate(r.sentAt)}` : r.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="space-y-5">
        <AccountControls userId={u.id} email={u.email} adminFetch={adminFetch} onToast={onToast} onChanged={reload} allData={data} />

        <section className={`${card} p-5 space-y-3`}>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <ScrollText className="w-4 h-4 text-blue-400" /> What admins changed
          </h3>
          {data.adminLog.length === 0 ? (
            <p className="text-xs text-slate-500">No admin has changed this account.</p>
          ) : (
            <ul className="divide-y divide-slate-800 text-xs">
              {data.adminLog.map((l) => (
                <li key={l.id} className="py-2">
                  <span className="flex flex-wrap justify-between gap-2">
                    <span className="font-semibold text-slate-200">{l.action}</span>
                    <span className="text-slate-500">{fmtDateTime(l.at)}</span>
                  </span>
                  <span className="block text-slate-400">by {l.adminEmail || "an admin"}</span>
                  {l.details && <span className="block text-[11px] text-slate-500 whitespace-pre-line break-words">{l.details}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
