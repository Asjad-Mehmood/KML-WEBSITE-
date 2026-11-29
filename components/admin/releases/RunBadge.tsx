// An email run's state in a few words: "Sending 120 of 400", "Paused", "Sent to 398, 2 failed".
import StatusBadge from "@/components/admin/ui/StatusBadge";

export default function RunBadge({ status, sent, total, failed }: { status: string; sent: number; total: number; failed: number }) {
  if (status === "sending") return <StatusBadge status="updated" label={`Sending ${sent.toLocaleString()} of ${total.toLocaleString()}`} />;
  if (status === "paused") return <StatusBadge status="behind" label={`Paused at ${sent.toLocaleString()} of ${total.toLocaleString()}`} />;
  return <StatusBadge status={failed ? "behind" : "current"} label={`Sent to ${sent.toLocaleString()}${failed ? `, ${failed} failed` : ""}`} />;
}
