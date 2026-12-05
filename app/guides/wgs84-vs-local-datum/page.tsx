import Link from "next/link";
import GuideLayout from "../../../components/GuideLayout";
import GuideTable from "../../../components/GuideTable";
import { guideMetadata } from "@/lib/content/guideMeta";

const SLUG = "wgs84-vs-local-datum";
export const metadata = guideMetadata(SLUG);

// The shifts below were worked out with the converter's own definitions (EPSG datum shifts) and
// checked against PROJ: they agree to within half a metre. Karachi is left out on purpose: EPSG
// has more than one shift for Kalianpur 1962 there, and they differ by several metres.
export default function Guide() {
  return (
    <GuideLayout slug={SLUG}>
      <h2>Same zone, different datum</h2>
      <p>
        A <strong>datum</strong> fixes where the coordinate system sits on the earth: the shape of the ellipsoid and where its centre
        is. GPS and Google Earth use <strong>WGS 84</strong>. Many older maps and records use a <strong>local datum</strong> that was
        fitted to one country, such as Kalianpur in Pakistan and India, Ain el Abd 1970 in Saudi Arabia, Nahrwan 1967 in the UAE or
        PSD93 in Oman.
      </p>
      <p>
        The catch is that a local datum can use the very same UTM zone. A drawing in &ldquo;UTM zone 43N&rdquo; on Kalianpur 1962 and
        one in &ldquo;UTM zone 43N&rdquo; on WGS 84 have numbers that look alike, but the same easting and northing are two different
        places on the ground.
      </p>

      <h2>How far apart?</h2>
      <p>
        Here is the same point, a city centre, written in WGS 84 UTM and in the local datum on the same zone. The difference is what you
        get wrong if you pick the wrong one:
      </p>
      <GuideTable
        head={["Place", "Local grid", "WGS 84 grid", "ΔE (m)", "ΔN (m)", "Shift"]}
        rows={[
          ["Lahore", "Kalianpur 1962 / UTM 43N", "UTM 43N", "+97", "−264", "282 m"],
          ["Delhi", "Kalianpur 1975 / UTM 43N", "UTM 43N", "+95", "−260", "277 m"],
          ["Riyadh", "Ain el Abd 1970 / UTM 38N", "UTM 38N", "+66", "−13", "67 m"],
          ["Dubai", "Nahrwan 1967 / UTM 40N", "UTM 40N", "−123", "−418", "436 m"],
          ["Muscat", "PSD93 / UTM 40N", "UTM 40N", "−293", "−248", "384 m"],
        ]}
        caption="ΔE and ΔN are the local grid's numbers minus the WGS 84 ones for the same point, worked out with the EPSG datum shifts."
      />
      <p>
        So a file on the wrong datum doesn&apos;t land in the sea or in another country. It lands <strong>tens to a few hundred
        metres away</strong>, which is close enough to look right on a map and far enough to put a building on the wrong plot.
      </p>

      <h2>How to tell which one you have</h2>
      <ul>
        <li><strong>Read the title block or survey report.</strong> It should name the datum as well as the zone. &ldquo;UTM 43N&rdquo; alone is not enough.</li>
        <li><strong>Check a point you know.</strong> Convert one control point or a clear feature, such as a road junction, and look at it on the satellite image. A consistent offset of 100 to 400 m, the same way for every point, is the sign of a datum mix-up.</li>
        <li><strong>Look at the age and source.</strong> Old government maps, land records and oil and gas data are the most likely to be on a local datum. GPS work and most new projects are on WGS 84.</li>
        <li><strong>Try both.</strong> Convert the same point on both grids. The one that sits on the feature is your datum.</li>
      </ul>

      <h2>Converting from a local datum</h2>
      <p>
        Pick the grid by its full name and EPSG code, not just the zone. The converter then applies the published datum shift on the way
        to WGS 84. These shifts are good to a few metres. For work that has to fit the ground more closely, calibrate on control points
        you trust (see <Link href="/guides/site-calibration-local-grid">site calibration to a local grid</Link>).
      </p>
      <p>The grids above have their own pages, with the converter already set:</p>
      <ul>
        <li><Link href="/convert/pakistan-kalianpur-1962-utm-zone-43n">Kalianpur 1962 / UTM 43N (Pakistan)</Link> and <Link href="/convert/pakistan-kalianpur-1962-utm-zone-42n">42N</Link></li>
        <li><Link href="/convert/india-kalianpur-1975-utm-zone-43n">Kalianpur 1975 / UTM 43N (India)</Link> and the <Link href="/convert/india-grid-zone-1">Indian grid zones</Link></li>
        <li><Link href="/convert/ain-el-abd-utm-zone-38n">Ain el Abd 1970 / UTM 38N</Link> (also <Link href="/convert/ain-el-abd-utm-zone-37n">37N</Link> and <Link href="/convert/ain-el-abd-utm-zone-39n">39N</Link>)</li>
        <li><Link href="/convert/nahrwan-1967-utm-zone-40n">Nahrwan 1967 / UTM 40N (UAE)</Link></li>
        <li><Link href="/convert/oman-psd93-utm-zone-40n">PSD93 / UTM 40N (Oman)</Link></li>
      </ul>
      <p>
        For the WGS 84 zones, see UTM to Lat Long for <Link href="/convert/pakistan-utm-to-lat-long">Pakistan</Link>,{" "}
        <Link href="/convert/india-utm-to-lat-long">India</Link>, <Link href="/convert/saudi-arabia-utm-to-lat-long">Saudi Arabia</Link>,{" "}
        <Link href="/convert/uae-utm-to-lat-long">the UAE</Link> and <Link href="/convert/oman-utm-to-lat-long">Oman</Link>. And if your
        points are off by something other than a few hundred metres, see{" "}
        <Link href="/guides/points-in-wrong-place-google-earth">why survey points land in the wrong place</Link>.
      </p>
    </GuideLayout>
  );
}
