"use client";

// Admin → a person → Feedback: their reviews and contact-form messages (app/admin/people/[id]/[[...tab]]/page.tsx).
import { Inbox, Star } from "lucide-react";
import { APP_NAMES, Empty, Head, Stars, card, fmtDateTime, type Person } from "@/components/admin/person/parts";
import Link from "next/link";
import { reviewPath } from "@/lib/admin/routes";

export default function PersonFeedback({ data }: { data: Person }) {
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <Head title={`Reviews (${data.reviews.length})`} text="Their star ratings of the programs. Publish or hide them in Admin → Reviews." />
        {data.reviews.length === 0 ? (
          <Empty icon={Star} title="No reviews" />
        ) : (
          <ul className="space-y-2">
            {data.reviews.map((r) => (
              <li key={r.id} className={`${card} px-4 py-3`}>
                <div className="flex flex-wrap items-center gap-2">
                  <Stars n={r.rating} />
                  <Link href={reviewPath(r.id)} className="text-sm font-semibold text-white hover:text-blue-400">
                    {APP_NAMES[r.product] ?? r.product}
                  </Link>
                  {r.version && <span className="text-[11px] text-slate-500">v{r.version.replace(/^v/i, "")}</span>}
                  <span
                    className={`ml-auto px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      r.status === "published" ? "bg-emerald-500/15 text-emerald-300" : r.status === "hidden" ? "bg-slate-700 text-slate-300" : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {r.status === "pending" ? "Waiting" : r.status}
                  </span>
                </div>
                {r.comment ? <p className="mt-1 text-[13px] text-slate-300 whitespace-pre-line">{r.comment}</p> : <p className="mt-1 text-xs text-slate-500">No comment</p>}
                <p className="mt-1 text-[11px] text-slate-500">{fmtDateTime(r.updatedAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-3">
        <Head title={`Messages (${data.messages.length})`} text="What they sent through the contact form. Answer them in Admin → Messages." />
        {data.messages.length === 0 ? (
          <Empty icon={Inbox} title="No messages" />
        ) : (
          <ul className="space-y-2">
            {data.messages.map((m) => (
              <li key={m.id} className={`${card} px-4 py-3`}>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 font-bold">{m.topic}</span>
                  <span className="font-mono text-slate-500">{m.ref}</span>
                  <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${m.status === "new" ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-300"}`}>
                    {m.status}
                  </span>
                  <span className="ml-auto text-slate-500">{fmtDateTime(m.createdAt)}</span>
                </div>
                <p className="mt-1.5 text-[13px] text-slate-300 whitespace-pre-line break-words">{m.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
