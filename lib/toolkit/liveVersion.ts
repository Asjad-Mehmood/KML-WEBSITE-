import { toolkitFeed } from "./feed";
import type { ToolkitToolId } from "./tools";

/**
 * A program's newest version, from the Survey Toolkit's feed (read from each program's latest
 * release and kept for ten minutes), so pages never show a version typed in by hand that has
 * gone stale. `fallback` stands in when the feed can't be read.
 */
export async function liveVersion(id: ToolkitToolId, fallback: string): Promise<string> {
  const feed = await toolkitFeed().catch(() => null);
  return feed?.tools.find((t) => t.id === id)?.version || fallback;
}
