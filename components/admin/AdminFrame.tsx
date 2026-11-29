"use client";

// The frame around every admin page (app/admin/layout.tsx): the menu, the header, the search,
// the toasts and the person quick view. The open screen comes from the address
// (lib/admin/routes.ts); Refresh loads only the open page again.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";
import { SearchButton } from "@/components/admin/AdminSearch";
import { adminFetch } from "@/components/admin/adminFetch";
import { adminGroups, type AdminCounts } from "@/components/admin/nav";
import { adminPath, adminScreen, pathFromHash, personPath } from "@/lib/admin/routes";
import type { AdminUser } from "@/lib/admin/session";

const AdminSearch = dynamic(() => import("@/components/admin/AdminSearch"));
const PersonPeek = dynamic(() => import("@/components/admin/person/PersonPeek"));

type ToastKind = "success" | "error";
interface Frame {
  toast: (message: string, kind?: ToastKind) => void;
  /** numbers the open screen knows, for the menu */
  setCounts: (c: AdminCounts) => void;
  /** a person in the side panel; the address becomes theirs, so a reload opens the full page */
  peek: (userId: string) => void;
}
const FrameContext = createContext<Frame>({ toast: () => {}, setCounts: () => {}, peek: () => {} });
export const useAdminFrame = () => useContext(FrameContext);

/** Fired by Refresh, for screens that load in the browser (components/admin/LegacyScreen.tsx) */
export const ADMIN_REFRESH_EVENT = "admin:refresh";

export default function AdminFrame({ admin, counts: serverCounts, children }: { admin: AdminUser; counts: AdminCounts; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const screen = useMemo(() => adminScreen(pathname, new URLSearchParams(search.toString())), [pathname, search]);

  const [screenCounts, setScreenCounts] = useState<AdminCounts>({});
  const counts = useMemo(() => ({ ...serverCounts, ...screenCounts }), [serverCounts, screenCounts]);
  const setCounts = useCallback((c: AdminCounts) => setScreenCounts((o) => ({ ...o, ...c })), []);

  const [toastNow, setToastNow] = useState<{ message: string; kind: ToastKind; n: number } | null>(null);
  const toast = useCallback((message: string, kind: ToastKind = "success") => setToastNow({ message, kind, n: Date.now() }), []);
  useEffect(() => {
    if (!toastNow) return;
    const t = setTimeout(() => setToastNow(null), 3500);
    return () => clearTimeout(t);
  }, [toastNow]);

  // the quick view: open while the address is the person's, closed by Back or any other page
  const [peeked, setPeeked] = useState<{ id: string; path: string } | null>(null);
  const peek = useCallback((id: string) => {
    const path = personPath(id);
    window.history.pushState(null, "", path);
    setPeeked({ id, path });
  }, []);
  const peekOpen = !!peeked && pathname === peeked.path;
  const closePeek = useCallback(() => {
    if (window.location.pathname === peeked?.path) window.history.back();
    setPeeked(null);
  }, [peeked]);

  // Old links (/admin#mail, in emails and the apps) open their new address
  useEffect(() => {
    if (pathname !== "/admin" || !window.location.hash) return;
    const to = pathFromHash(window.location.hash);
    if (to) router.replace(to);
  }, [pathname, router]);

  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName));
      if ((e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [refreshing, startRefresh] = useTransition();
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setUpdatedAt(Date.now()), 0);
    return () => clearTimeout(t);
  }, [pathname]);
  const refresh = () => {
    window.dispatchEvent(new Event(ADMIN_REFRESH_EVENT));
    startRefresh(() => router.refresh());
    setUpdatedAt(Date.now());
  };

  const logout = async () => {
    try {
      await adminFetch("/api/admin/auth", { method: "DELETE" });
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      // signed out below all the same
    }
    try {
      localStorage.removeItem("surveyor_session");
      localStorage.removeItem("surveyor_auth_token");
    } catch {
      // storage blocked
    }
    window.location.replace("/");
  };

  const groups = adminGroups(counts, screen);
  const frame = useMemo(() => ({ toast, setCounts, peek }), [toast, setCounts, peek]);

  return (
    <FrameContext.Provider value={frame}>
      <AdminShell
        headerExtra={<SearchButton onOpen={() => setSearchOpen(true)} />}
        groups={groups}
        active={screen?.section ?? ""}
        activeSub={screen?.part ?? ""}
        admin={admin}
        onLogout={logout}
        onRefresh={refresh}
        refreshing={refreshing}
        updatedAt={updatedAt}
      >
        {children}
      </AdminShell>

      {toastNow && (
        <div
          role="status"
          key={toastNow.n}
          className={`fixed bottom-6 right-6 z-[60] px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border text-sm font-semibold ${
            toastNow.kind === "success" ? "bg-emerald-950/90 text-emerald-200 border-emerald-500/30" : "bg-rose-950/90 text-rose-200 border-rose-500/30"
          }`}
        >
          {toastNow.kind === "success" ? <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden /> : <AlertTriangle className="w-4 h-4 text-rose-400" aria-hidden />}
          <span>{toastNow.message}</span>
        </div>
      )}

      {searchOpen && (
        <AdminSearch
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          groups={groups}
          adminFetch={adminFetch}
          onSection={(id) => router.push(adminPath(id))}
          onAccount={(id) => router.push(personPath(id))}
        />
      )}
      {peekOpen && peeked && <PersonPeek userId={peeked.id} onClose={closePeek} />}
    </FrameContext.Provider>
  );
}
