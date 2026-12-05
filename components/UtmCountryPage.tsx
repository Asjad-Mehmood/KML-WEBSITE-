import Link from "next/link";
import { ArrowRight, CheckCircle2, Download, MapPin } from "lucide-react";
import PageShell from "./PageShell";
import GridConverter from "./GridConverter";
import WebAppLink from "./WebAppLink";
import { BreadcrumbStructuredData } from "./StructuredData";
import { systemByCode, toRow } from "@/lib/geo/epsgCatalog";
import { fmtDeg, fmtGrid } from "@/lib/geo/epsgExample";
import { gridBySlug } from "@/lib/geo/gridPages";
import { type UtmCountry, cityExamples, utmCode, utmFaqs, zoneLimits } from "@/lib/geo/utmCountries";
import { jsonLd } from "@/lib/content/site";

const deg = (v: number) => `${Math.abs(v)}°${v >= 0 ? "E" : "W"}`;
const h2 = "text-xl sm:text-2xl font-bold tracking-tight text-slate-900 mt-12 mb-3";
const th = "px-3 py-2 font-semibold";
const td = "px-3 py-2";

/** A country's "UTM to Lat Long" page: its zones, a converter on the main zone, worked city examples and FAQ */
export default function UtmCountryPage({ c }: { c: UtmCountry }) {
  const main = systemByCode(utmCode(c.mainZone));
  const examples = cityExamples(c);
  const faqs = utmFaqs(c);
  const locals = c.localGrids.map(gridBySlug).filter((g) => g !== undefined);
  const zoneRange = c.zones.length > 1 ? `${c.zones[0].zone}N–${c.zones[c.zones.length - 1].zone}N` : `${c.zones[0].zone}N`;
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <PageShell>
      <BreadcrumbStructuredData name={`UTM to Lat Long: ${c.country}`} path={`/convert/${c.slug}`} parents={[{ name: "Grid converters", path: "/convert" }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqLd) }} />
      <div className="max-w-[1140px] mx-auto px-5 sm:px-8">
        <nav aria-label="Breadcrumb" className="text-[12.5px] text-slate-500 mb-5">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/" className="hover:text-[#0071e3]">Home</Link></li>
            <li aria-hidden>/</li>
            <li><Link href="/convert" className="hover:text-[#0071e3]">Grid converters</Link></li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-slate-700 font-medium">UTM to Lat Long: {c.country}</li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,600px)] gap-8 lg:gap-12 items-start">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-[11.5px] font-semibold mb-4">
              <MapPin className="w-3.5 h-3.5" aria-hidden /> WGS 84 · UTM zones {zoneRange}
            </p>
            <h1 className="text-[30px] sm:text-[38px] font-extrabold tracking-tight leading-[1.12] text-slate-900 text-balance">
              UTM to Lat Long Converter for {c.country}
            </h1>
            <p className="mt-4 text-[16px] text-slate-600 leading-relaxed">
              Convert UTM eastings and northings in {c.inText} to latitude and longitude. The converter opens on zone {c.mainZone}N; pick
              another zone in its list if your site is in one. For the other way, use Lat Long to UTM.
            </p>
            <ul className="mt-5 space-y-2 text-[14px] text-slate-700">
              <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" aria-hidden /> Every zone of {c.inText}, with the cities in each</li>
              <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" aria-hidden /> Worked examples to check your own conversion against</li>
              <li className="flex gap-2"><CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" aria-hidden /> Whole Excel or CSV sheets to KML, KMZ and DXF, free</li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <WebAppLink className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white text-[14px] font-semibold">
                Convert a whole Excel file <ArrowRight className="w-4 h-4" aria-hidden />
              </WebAppLink>
              <Link href="/tools/latlong-to-utm" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-[14px] font-semibold">
                Lat Long to UTM
              </Link>
            </div>
          </div>
          <div className="min-w-0">{main && <GridConverter row={toRow(main)} />}</div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-10 lg:gap-12">
          <div className="min-w-0 text-[15px] text-slate-700 leading-relaxed">
            <h2 className={h2}>Which UTM zone is {c.inText} in?</h2>
            <p>{c.note}</p>
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-[13.5px]">
                <thead className="bg-slate-50 text-left text-slate-500">
                  <tr>
                    <th scope="col" className={th}>Zone</th>
                    <th scope="col" className={th}>EPSG</th>
                    <th scope="col" className={`${th} whitespace-nowrap`}>Longitudes</th>
                    <th scope="col" className={th}>Places</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {c.zones.map((z) => {
                    const l = zoneLimits(z.zone);
                    return (
                      <tr key={z.zone}>
                        <th scope="row" className={`${td} text-left font-semibold text-slate-900 whitespace-nowrap`}>
                          <Link href={gridBySlug(`utm-zone-${z.zone}n`) ? `/convert/utm-zone-${z.zone}n` : `/convert/epsg/${utmCode(z.zone)}`} className="text-[#0071e3] hover:underline">{z.zone}N</Link>
                        </th>
                        <td className={`${td} font-mono`}>{utmCode(z.zone)}</td>
                        <td className={`${td} whitespace-nowrap`}>{deg(l.west)} to {deg(l.east)}</td>
                        <td className={td}>{z.places}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <h2 className={h2}>Worked examples</h2>
            <p>
              City centres in {c.inText}, each in its own zone, worked out with the same definitions the converter uses. Enter an easting and
              northing above (with the zone shown) and you should get the latitude and longitude in the table.
            </p>
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-[13px] whitespace-nowrap">
                <thead className="bg-slate-50 text-left text-slate-500">
                  <tr>
                    <th scope="col" className={th}>City</th>
                    <th scope="col" className={th}>Zone</th>
                    <th scope="col" className={`${th} text-right`}>Easting (m)</th>
                    <th scope="col" className={`${th} text-right`}>Northing (m)</th>
                    <th scope="col" className={th}>Latitude</th>
                    <th scope="col" className={th}>Longitude</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-slate-800">
                  {examples.map((x) => (
                    <tr key={x.name}>
                      <th scope="row" className={`${td} font-sans font-medium text-slate-700 text-left`}>{x.name}</th>
                      <td className={`${td} font-sans`}>{x.zone}N</td>
                      <td className={`${td} text-right`}>{fmtGrid(x.e)}</td>
                      <td className={`${td} text-right`}>{fmtGrid(x.n)}</td>
                      <td className={td}>{fmtDeg(x.lat, "N", "S")}</td>
                      <td className={td}>{fmtDeg(x.lon, "E", "W")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h2 className={h2}>How to use it</h2>
            <ol className="list-decimal pl-5 space-y-2">
              <li>In the converter, pick the zone your coordinates are in (WGS 84 / UTM zone …N).</li>
              <li>Enter the easting and northing in metres.</li>
              <li>Read the latitude and longitude, or open the point on the map. For the other direction, use <Link href="/tools/latlong-to-utm" className="text-[#0071e3] font-medium hover:underline">Lat Long to UTM</Link>.</li>
            </ol>

            <h2 className={h2}>Converting many points</h2>
            <p>
              For a whole survey, use <Link href="/features" className="text-[#0071e3] font-medium hover:underline">Excel to KML</Link>: paste your rows
              from Excel or open a CSV file, search for the grid&apos;s EPSG code ({c.zones.map((z) => utmCode(z.zone)).join(", ")}) and save a KML or
              KMZ for Google Earth, or a DXF for CAD. It&apos;s free in the <WebAppLink className="text-[#0071e3] font-medium hover:underline">web app</WebAppLink> and on Windows.
            </p>

            <h2 className={h2}>Questions</h2>
            <div className="space-y-4">
              {faqs.map((f) => (
                <div key={f.q}>
                  <h3 className="font-semibold text-slate-900">{f.q}</h3>
                  <p className="mt-1">{f.a}</p>
                </div>
              ))}
            </div>
          </div>

          <aside className="min-w-0 space-y-5 lg:mt-12">
            <section className="rounded-2xl border border-slate-200 overflow-hidden">
              <h2 className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-[14px] font-bold text-slate-900">UTM zone parameters</h2>
              <dl className="divide-y divide-slate-100 text-[13.5px]">
                {[
                  ["Datum", "WGS 84"],
                  ["Projection", "Transverse Mercator"],
                  ["Scale factor", "0.9996"],
                  ["False easting", "500,000 m"],
                  ["False northing", "0 m (northern hemisphere)"],
                  ["Central meridians", c.zones.map((z) => deg(zoneLimits(z.zone).cm)).join(", ")],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-4 py-2">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="text-slate-900 text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
            {locals.length > 0 && (
              <section className="rounded-2xl border border-slate-200 p-4">
                <h2 className="text-[14px] font-bold text-slate-900">Older and local grids in {c.inText}</h2>
                <ul className="mt-2 space-y-1.5 text-[13.5px]">
                  {locals.map((g) => (
                    <li key={g.slug}>
                      <Link href={`/convert/${g.slug}`} className="text-[#0071e3] hover:underline">{g.name}</Link>
                      <span className="text-slate-500"> · EPSG:{g.code}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-[13.5px] text-slate-700">
              <p className="font-semibold text-slate-900">Free for surveyors</p>
              <p className="mt-1">Excel to KML converts whole sheets with levels, boundaries and site photos.</p>
              <Link href="/download" className="mt-3 inline-flex items-center gap-1.5 font-semibold text-[#0071e3] hover:underline">
                <Download className="w-4 h-4" aria-hidden /> Windows app
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </PageShell>
  );
}
