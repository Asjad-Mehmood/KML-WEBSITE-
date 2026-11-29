// Which of the 5,800 one-system pages (/convert/epsg/NNNN) search engines are asked to index.
// Thousands of near-identical pages make Google (and AdSense's review) rate the whole site as
// low value, so only the systems people really search for are indexed and in the sitemap: the
// converter's popular list and the UTM / MGA zones of the datums in wide use today. Every other
// page still works and is linked from its country page, with noindex, follow.
import { POPULAR_SYSTEMS } from "@/lib/geo/heroSystems";

const POPULAR = new Set(POPULAR_SYSTEMS.map((s) => s.code));

// "<datum> / UTM zone 33N", "GDA2020 / MGA zone 55"
const ZONE = /^(WGS 84|NAD83|NAD83\(2011\)|NAD83\(CSRS\)|ETRS89|SIRGAS 2000|ED50|GDA94|GDA2020) \/ (UTM|MGA) zone \d+[NS]?$/;

export function isIndexedSystem(s: { code: number; name: string }): boolean {
  return POPULAR.has(s.code) || ZONE.test(s.name);
}
