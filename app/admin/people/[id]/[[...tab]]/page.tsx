import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import PersonHeader from "@/components/admin/person/PersonHeader";
import PersonNav from "@/components/admin/person/PersonNav";
import { isPersonTab, type PersonTab } from "@/components/admin/person/derived";
import PersonOverview from "@/components/admin/person/tabs/Overview";
import PersonFiles from "@/components/admin/person/tabs/Files";
import PersonPoints from "@/components/admin/person/tabs/Points";
import PersonJobs from "@/components/admin/person/tabs/Jobs";
import PersonActivity from "@/components/admin/person/tabs/Activity";
import PersonDownloads from "@/components/admin/person/tabs/Downloads";
import PersonDevices from "@/components/admin/person/tabs/Devices";
import PersonFeedback from "@/components/admin/person/tabs/Feedback";
import PersonAccount from "@/components/admin/person/tabs/Account";
import PersonDelete from "@/components/admin/person/PersonDelete";
import type { Person } from "@/components/admin/person/parts";
import { loadPerson } from "@/lib/admin/queries/person";
import { requireAdmin } from "@/lib/admin/session";

// Admin → a person: /admin/people/[id] (the summary) and one page per part of them
// (/admin/people/[id]/files …), each with its own address. Read on the server, as it is now.
type Params = { params: Promise<{ id: string; tab?: string[] }> };

const BODY: Record<PersonTab, (p: { data: Person }) => React.ReactNode> = {
  "": PersonOverview,
  files: PersonFiles,
  points: PersonPoints,
  jobs: PersonJobs,
  activity: PersonActivity,
  downloads: PersonDownloads,
  devices: PersonDevices,
  feedback: PersonFeedback,
  account: PersonAccount,
};

async function open({ params }: Params) {
  await requireAdmin();
  const { id, tab = [] } = await params;
  const t = tab[0] ?? "";
  if (tab.length > 1 || !isPersonTab(t)) notFound();
  const data = await loadPerson(decodeURIComponent(id));
  if (!data) notFound();
  return { data, tab: t };
}

export async function generateMetadata(p: Params): Promise<Metadata> {
  const { data } = await open(p);
  return { title: `${data.user.name} · Admin` };
}

export default async function PersonPage(p: Params) {
  const { data, tab } = await open(p);
  const Body = BODY[tab];
  return (
    <div className="space-y-5">
      <PersonHeader data={data} actions={<PersonDelete id={data.user.id} name={data.user.name} />} />
      <PersonNav data={data} />
      {data.failed.length > 0 && (
        <p className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden /> Some parts couldn&apos;t be read: {data.failed.join(", ")}. Refresh to try again; the rest is up to date.
        </p>
      )}
      <Body data={data} />
    </div>
  );
}
