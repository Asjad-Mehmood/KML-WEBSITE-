// The free tools at /tools/<slug>. Each page file lives in app/tools/<slug>/.
export type ToolGroup = "Coordinates" | "Measure" | "Survey calculations" | "Convert units";

export interface Tool {
  slug: string;
  /** the name in lists and headings */
  name: string;
  /** the page title (search results) */
  title: string;
  description: string;
  group: ToolGroup;
}

export const TOOL_GROUPS: ToolGroup[] = ["Coordinates", "Measure", "Survey calculations", "Convert units"];

export const TOOLS: Tool[] = [
  {
    slug: "coordinates-on-map",
    name: "Coordinates on a map",
    title: "Find Coordinates on a Map: Latitude, Longitude and UTM",
    description:
      "Click the map, search a place or use your location to get its latitude and longitude, DMS, UTM zone and easting/northing, with a Google Maps link.",
    group: "Coordinates",
  },
  {
    slug: "dms-to-decimal",
    name: "DMS ↔ decimal degrees",
    title: "DMS to Decimal Degrees Converter (and Back)",
    description:
      "Convert degrees, minutes and seconds such as 25°11'35\"N to decimal degrees and back — one value or a whole list pasted from Excel.",
    group: "Coordinates",
  },
  {
    slug: "latlong-to-utm",
    name: "Lat/long ↔ UTM",
    title: "Lat Long to UTM Converter (and UTM to Lat Long)",
    description:
      "Convert latitude and longitude to UTM easting, northing and zone on WGS 84, or UTM back to latitude and longitude. The zone is worked out for you.",
    group: "Coordinates",
  },
  {
    slug: "distance-bearing",
    name: "Distance and bearing",
    title: "Distance and Bearing Calculator Between Two Points",
    description:
      "Distance and bearing between two points from latitude and longitude (WGS 84) or grid eastings and northings, and the point at a bearing and distance.",
    group: "Measure",
  },
  {
    slug: "plot-area",
    name: "Plot area from coordinates",
    title: "Plot Area Calculator from Corner Coordinates",
    description:
      "Paste a plot's corners as eastings and northings or latitude and longitude and get its area in m², hectares, acres, kanal and marla, and the perimeter.",
    group: "Measure",
  },
  {
    slug: "slope-calculator",
    name: "Slope and gradient",
    title: "Slope Calculator: Percent, Degrees, Ratio & Rise over Run",
    description:
      "Free slope calculator: enter rise and run, two points or two levels and get the slope in percent, degrees and ratio, with a diagram and formulas.",
    group: "Measure",
  },
  {
    slug: "traverse-adjustment",
    name: "Traverse and level adjustment",
    title: "Traverse Adjustment Calculator: Bowditch & Least Squares",
    description:
      "Adjust a loop or link traverse by Bowditch, Transit or least squares, and close level runs by rise and fall or HI, with misclosure and a printable report.",
    group: "Survey calculations",
  },
  {
    slug: "horizontal-curve",
    name: "Horizontal curve",
    title: "Horizontal Curve Calculator: Chainages and Setting Out",
    description:
      "Road curve from radius and deflection angle: tangent and curve length, long chord, external, TC and CT chainages and a setting-out table of deflections.",
    group: "Survey calculations",
  },
  {
    slug: "area-converter",
    name: "Land area units",
    title: "Land Area Converter: Acre, Hectare, Kanal, Marla, m², ft²",
    description:
      "Convert land and floor areas between square metres, square feet, acres, hectares, kanal, marla, feddan, dunam, guntha and cents.",
    group: "Convert units",
  },
  {
    slug: "length-converter",
    name: "Length units",
    title: "Length Converter: Feet, US Survey Feet, Chains, Metres",
    description:
      "Convert lengths between metres, feet, US survey feet, yards, miles, nautical miles, chains, links, rods, karam and gaz.",
    group: "Convert units",
  },
];

export const toolBySlug = (slug: string) => TOOLS.find((t) => t.slug === slug);
