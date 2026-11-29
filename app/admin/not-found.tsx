import Link from "next/link";
import { SearchX } from "lucide-react";

// An admin address with nothing behind it (an old link, a deleted person), inside the admin frame.
export default function AdminNotFound() {
  return (
    <div className="py-20 text-center space-y-3">
      <SearchX className="w-10 h-10 text-slate-500 mx-auto" aria-hidden />
      <h2 className="text-lg font-bold text-white">Nothing here</h2>
      <p className="text-sm text-slate-400">The link may be old, or the person or thing may have been deleted.</p>
      <p className="flex justify-center gap-2 text-sm">
        <Link href="/admin" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold">
          Dashboard
        </Link>
        <Link href="/admin/people" className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold">
          People
        </Link>
      </p>
    </div>
  );
}
