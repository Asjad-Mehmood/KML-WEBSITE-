import ToolLanding from "../../../components/tools/ToolLanding";
import GuideTable from "../../../components/GuideTable";
import { toolMetadata } from "@/lib/geo/toolMeta";
import { fmt, slopeFromPercent } from "@/lib/geo/toolMath";
import SlopeClient from "./SlopeClient";

const SLUG = "slope-calculator";
export const metadata = toolMetadata(SLUG);

// The chart people look for ("slope percent to degrees"), worked out rather than typed in
const COMMON: [number, string][] = [
  [1, "Very gentle: large floors, sports pitches"],
  [2, "Drains and pipes, paved yards"],
  [2.5, "Road crossfall"],
  [5, "Easy ramp (1 in 20)"],
  [8.33, "Steepest usual wheelchair ramp (1 in 12)"],
  [10, "Steep road"],
  [15, "Very steep street"],
  [25, "Low-pitch roof, steep driveway"],
  [33.33, "Embankment at 1 : 3"],
  [50, "Embankment at 1 : 2"],
  [66.67, "Cut slope at 1 : 1.5"],
  [100, "45°: rise equals run"],
];

export default function Page() {
  return (
    <ToolLanding
      slug={SLUG}
      tool={<SlopeClient />}
      notes={
        <>
          <h2>How to calculate slope</h2>
          <p>
            Slope is how much a line rises (or falls) for each unit it goes along. Measure the <strong>rise</strong>, the change in
            height, and the <strong>run</strong>, the horizontal distance, in the same unit. Then:
          </p>
          <ul>
            <li><strong>Slope as a decimal:</strong> m = rise ÷ run</li>
            <li><strong>Percent (grade):</strong> rise ÷ run × 100</li>
            <li><strong>Angle in degrees:</strong> arctan(rise ÷ run)</li>
            <li><strong>1 in N:</strong> run ÷ rise, so 2% is 1 in 50</li>
            <li><strong>From two points:</strong> m = (y₂ − y₁) ÷ (x₂ − x₁)</li>
          </ul>

          <h2>Worked examples</h2>
          <ul>
            <li><strong>A drain:</strong> invert levels 45.260 and 44.810, 30 m apart. Rise = −0.450, so the slope is −0.450 ÷ 30 × 100 = <strong>−1.5%</strong>, about 1 in 67, falling.</li>
            <li><strong>A ramp:</strong> 0.5 m up over 6 m. 0.5 ÷ 6 × 100 = <strong>8.33%</strong>, which is 1 in 12 and 4.76°.</li>
            <li><strong>Two points:</strong> (2, 3) and (8, 6). m = (6 − 3) ÷ (8 − 2) = <strong>0.5</strong>, which is 50% or 26.57°, and the line is y = 0.5x + 2.</li>
            <li><strong>Finding the fall:</strong> a 30 m pipe at 2% falls 30 × 0.02 = <strong>0.6 m</strong>.</li>
          </ul>

          <h2>Slope percent, degrees and ratio chart</h2>
          <GuideTable
            head={["Percent", "Degrees", "1 in N", "Typical use"]}
            rows={COMMON.map(([p, use]) => {
              const s = slopeFromPercent(p);
              return [`${fmt(p, 2)}%`, `${fmt(s.degrees, 2)}°`, `1 in ${fmt(s.oneIn, 1)}`, use];
            })}
            caption="Rough guides only: always check the code or specification for your job."
          />

          <h2>Percent is not degrees</h2>
          <p>
            A 100% slope is 45°, not 90°, because percent compares rise with run while degrees measure the angle. For gentle slopes
            the two are close to proportional (1° is about 1.75%), but they part quickly: 30° is already 57.7%.
          </p>

          <h2>Levels along the whole line</h2>
          <p>
            Need the level at every chainage, a long section, crossfall and an Excel or PDF report? Use the free{" "}
            <a href="/slope-calculation">Slope Calculator app</a> for the browser and Windows. For more on slopes, see{" "}
            <a href="/guides/slope-percentage-degrees-ratio">slope in percent, degrees and 1 in N</a>.
          </p>
        </>
      }
    />
  );
}
