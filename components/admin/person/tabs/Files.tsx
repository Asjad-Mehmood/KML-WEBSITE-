"use client";

// Admin → a person → Files: the files they opened or saved while signed in (app/admin/people/[id]/[[...tab]]/page.tsx).
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Eye as EyeIcon, FolderArchive, Trash2 } from "lucide-react";
import FileViewer, { type ViewerFile } from "@/components/FileViewer";
import { useAdminFrame } from "@/components/admin/AdminFrame";
import { deletePersonFile } from "@/lib/admin/actions/people";
import { derived } from "@/components/admin/person/derived";
import { Empty, Head, PLATFORM, SearchBox, Seg, Table, fmtDateTime, td, th, type Person } from "@/components/admin/person/parts";

export default function PersonFiles({ data }: { data: Person }) {
  const router = useRouter();
  const { toast } = useAdminFrame();
  const { counts, files } = derived(data);
  const [viewing, setViewing] = useState<ViewerFile | null>(null);
  const [fileDir, setFileDir] = useState<"all" | "import" | "export">("all");
  const [fileQ, setFileQ] = useState("");
  const filteredFiles = (() => {
    const q = fileQ.trim().toLowerCase();
    return files.filter((f) => (fileDir === "all" || f.direction === fileDir) && (!q || [f.fileName, f.crs, f.action].some((x) => x?.toLowerCase().includes(q))));
  })();
  const deleteFile = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" from their account? This can't be undone.`)) return;
    const r = await deletePersonFile(data.user.id, id);
    if (r.ok) {
      toast(`Deleted ${name}`);
      router.refresh();
    } else toast(r.error, "error");
  };
  return (
    <>
      <div className="space-y-4">
        <Head
          title="Files"
          text={`What they opened or saved while signed in${(counts?.files ?? 0) > files.length ? `: the newest ${files.length} of ${counts?.files.toLocaleString()}` : ""}.`}
        >
          <Seg
            value={fileDir}
            onChange={setFileDir}
            options={[
              ["all", "All"],
              ["import", "Opened"],
              ["export", "Saved"],
            ]}
          />
          <SearchBox value={fileQ} onChange={setFileQ} placeholder="Search files" />
        </Head>
        {filteredFiles.length === 0 ? (
          <Empty icon={FolderArchive} title={files.length ? "No file matches" : "No files yet"} text="Files they open or save in the web app or the Windows program show here." />
        ) : (
          <Table>
            <thead className="bg-slate-800/70 border-b border-slate-800">
              <tr>
                <th className={th}>When</th>
                <th className={th}>File</th>
                <th className={`${th} hidden sm:table-cell`}>Size</th>
                <th className={`${th} hidden md:table-cell`}>Points · grid</th>
                <th className={`${th} hidden lg:table-cell`}>Where</th>
                <th className={`${th} text-right`}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filteredFiles.map((f) => (
                <tr key={f.id} className="hover:bg-slate-800/30">
                  <td className={`${td} text-slate-400 whitespace-nowrap`}>{fmtDateTime(f.timestamp)}</td>
                  <td className={td}>
                    <span
                      className={`mr-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${f.direction === "import" ? "bg-emerald-500/15 text-emerald-300" : "bg-blue-500/15 text-blue-300"}`}
                    >
                      {f.direction === "import" ? "Opened" : "Saved"}
                    </span>
                    <span className="font-mono text-white break-all">{f.fileName}</span>
                  </td>
                  <td className={`${td} text-slate-300 font-mono whitespace-nowrap hidden sm:table-cell`}>{f.fileSizeFormatted}</td>
                  <td className={`${td} hidden md:table-cell`}>
                    {f.pointsCount != null ? <span className="font-mono text-cyan-300">{f.pointsCount.toLocaleString()}</span> : <span className="text-slate-500">—</span>}
                    {f.crs && (
                      <span className="block max-w-[200px] truncate text-[11px] text-amber-300" title={f.crs}>
                        {f.crs}
                      </span>
                    )}
                  </td>
                  <td className={`${td} text-slate-400 whitespace-nowrap hidden lg:table-cell`}>{PLATFORM[f.platform] ?? f.platform}</td>
                  <td className={`${td} text-right`}>
                    <span className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() =>
                          setViewing({
                            fileName: f.fileName,
                            url: f.downloadUrl,
                            size: f.fileSizeFormatted,
                          })
                        }
                        className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white cursor-pointer"
                        title="View"
                      >
                        <EyeIcon className="w-3.5 h-3.5" />
                      </button>
                      <a href={f.downloadUrl} download={f.fileName} className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white" title="Download">
                        <Download className="w-3.5 h-3.5" />
                      </a>
                      <button onClick={() => deleteFile(f.id, f.fileName)} className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>

      <FileViewer file={viewing} onClose={() => setViewing(null)} />
    </>
  );
}
