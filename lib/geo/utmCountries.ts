import proj4 from "proj4";
import { systemByCode } from "@/lib/geo/epsgCatalog";

// "UTM to Lat Long" pages for the countries our users work in: /convert/<slug>, next to the grid
// pages. Each lists the country's WGS 84 UTM zones, a converter, worked city examples (computed
// with the same proj4 definitions the converter uses, so they always agree with it) and links to
// the country's older local-datum grids.

export interface UtmZone {
  zone: number;
  /** The places in the zone, for the "Which zone" table */
  places: string;
}

export interface UtmCountry {
  slug: string;
  country: string;
  /** "the UAE" reads better than "UAE" in sentences */
  inText: string;
  zones: UtmZone[];
  /** The zone most of the country's work is in: the converter opens on it */
  mainZone: number;
  /** City centres, latitude and longitude on WGS 84 */
  cities: { name: string; lat: number; lon: number }[];
  /** Slugs of the older grids' pages (lib/geo/gridPages.ts) */
  localGrids: string[];
  /** One country-specific paragraph about which zone and datum to expect */
  note: string;
}

export const UTM_COUNTRIES: UtmCountry[] = [
  {
    slug: "pakistan-utm-to-lat-long",
    country: "Pakistan",
    inText: "Pakistan",
    zones: [
      { zone: 41, places: "Western Balochistan: Gwadar, Turbat, Panjgur" },
      { zone: 42, places: "Karachi, Hyderabad, Quetta, Sukkur, Multan, Peshawar" },
      { zone: 43, places: "Lahore, Islamabad, Rawalpindi, Faisalabad, Sialkot, Gilgit" },
    ],
    mainZone: 43,
    cities: [
      { name: "Karachi", lat: 24.8607, lon: 67.0011 },
      { name: "Lahore", lat: 31.5204, lon: 74.3587 },
      { name: "Islamabad", lat: 33.6844, lon: 73.0479 },
      { name: "Quetta", lat: 30.1798, lon: 66.975 },
      { name: "Peshawar", lat: 34.0151, lon: 71.5249 },
      { name: "Gwadar", lat: 25.1264, lon: 62.3225 },
    ],
    localGrids: ["pakistan-kalianpur-1962-utm-zone-42n", "pakistan-kalianpur-1962-utm-zone-43n"],
    note:
      "Most of Pakistan is in zones 42N and 43N, split at 72°E, which runs between Peshawar and Islamabad. Western Balochistan, including Gwadar, is in zone 41N. Older Survey of Pakistan maps and some oil and gas records use the Kalianpur 1962 datum instead of WGS 84: same zones, but the numbers differ by a few hundred metres.",
  },
  {
    slug: "india-utm-to-lat-long",
    country: "India",
    inText: "India",
    zones: [
      { zone: 42, places: "Western Gujarat: Kutch, Jamnagar, Porbandar" },
      { zone: 43, places: "Mumbai, Delhi, Ahmedabad, Pune, Jaipur, Bangalore, Kochi" },
      { zone: 44, places: "Hyderabad, Chennai, Nagpur, Lucknow, Visakhapatnam" },
      { zone: 45, places: "Kolkata, Patna, Bhubaneswar, Siliguri" },
      { zone: 46, places: "Assam and the north-east: Guwahati, Shillong, Imphal" },
    ],
    mainZone: 43,
    cities: [
      { name: "Delhi", lat: 28.6139, lon: 77.209 },
      { name: "Mumbai", lat: 19.076, lon: 72.8777 },
      { name: "Bangalore", lat: 12.9716, lon: 77.5946 },
      { name: "Chennai", lat: 13.0827, lon: 80.2707 },
      { name: "Hyderabad", lat: 17.385, lon: 78.4867 },
      { name: "Kolkata", lat: 22.5726, lon: 88.3639 },
    ],
    localGrids: ["india-kalianpur-1975-utm-zone-43n", "india-kalianpur-1975-utm-zone-44n", "india-grid-zone-1", "india-grid-zone-2a", "india-grid-zone-3a", "india-grid-zone-4a"],
    note:
      "India spans five UTM zones, from 42N in western Gujarat to 46N in the north-east; zones 43N and 44N, split at 78°E, cover most of the country. Older Survey of India maps use the Kalianpur 1975 datum, either on the same UTM zones or on the Indian Lambert grid zones (I to IVb), and differ from WGS 84 by hundreds of metres.",
  },
  {
    slug: "saudi-arabia-utm-to-lat-long",
    country: "Saudi Arabia",
    inText: "Saudi Arabia",
    zones: [
      { zone: 37, places: "Jeddah, Makkah, Madinah, Tabuk, Yanbu" },
      { zone: 38, places: "Riyadh, Al Kharj, Buraydah, Abha" },
      { zone: 39, places: "Dammam, Al Khobar, Jubail, Al Ahsa (Hofuf)" },
    ],
    mainZone: 38,
    cities: [
      { name: "Riyadh", lat: 24.7136, lon: 46.6753 },
      { name: "Jeddah", lat: 21.4858, lon: 39.1925 },
      { name: "Makkah", lat: 21.3891, lon: 39.8579 },
      { name: "Madinah", lat: 24.5247, lon: 39.5692 },
      { name: "Dammam", lat: 26.4207, lon: 50.0888 },
    ],
    localGrids: ["ain-el-abd-utm-zone-37n", "ain-el-abd-utm-zone-38n", "ain-el-abd-utm-zone-39n"],
    note:
      "Saudi Arabia spans zones 37N (the west coast, west of 42°E), 38N (the centre, including Riyadh) and 39N (the Eastern Province, east of 48°E). Older surveys may be on the Ain el Abd 1970 datum: same zones, but the numbers differ from WGS 84 by a few hundred metres.",
  },
  {
    slug: "uae-utm-to-lat-long",
    country: "UAE",
    inText: "the UAE",
    zones: [
      { zone: 39, places: "Western Abu Dhabi emirate (Al Dhafra): Ruwais, Madinat Zayed, Ghayathi" },
      { zone: 40, places: "Abu Dhabi city, Al Ain, Dubai, Sharjah, Ajman, Fujairah, Ras Al Khaimah" },
    ],
    mainZone: 40,
    cities: [
      { name: "Abu Dhabi", lat: 24.4539, lon: 54.3773 },
      { name: "Dubai", lat: 25.2048, lon: 55.2708 },
      { name: "Sharjah", lat: 25.3463, lon: 55.4209 },
      { name: "Al Ain", lat: 24.2075, lon: 55.7447 },
      { name: "Ruwais", lat: 24.1103, lon: 52.7306 },
    ],
    localGrids: ["dubai-dltm", "nahrwan-1967-utm-zone-40n"],
    note:
      "Nearly all of the UAE is in zone 40N; only the far west of Abu Dhabi emirate, west of 54°E, is in zone 39N. Dubai work is usually on Dubai DLTM, a local grid on WGS 84, and older drawings may be on the Nahrwan 1967 datum.",
  },
  {
    slug: "oman-utm-to-lat-long",
    country: "Oman",
    inText: "Oman",
    zones: [
      { zone: 39, places: "The far west of Dhofar, west of 54°E, near the Yemen border" },
      { zone: 40, places: "Muscat, Sohar, Nizwa, Sur, Duqm, Salalah, Musandam" },
    ],
    mainZone: 40,
    cities: [
      { name: "Muscat", lat: 23.588, lon: 58.3829 },
      { name: "Sohar", lat: 24.347, lon: 56.7096 },
      { name: "Nizwa", lat: 22.9333, lon: 57.5333 },
      { name: "Duqm", lat: 19.6625, lon: 57.7062 },
      { name: "Salalah", lat: 17.0151, lon: 54.0924 },
    ],
    localGrids: ["oman-psd93-utm-zone-40n"],
    note:
      "Almost all of Oman, Salalah included, is in zone 40N; only the far west of Dhofar is in zone 39N. Oil and gas work often uses the PSD93 datum on the same zones, which differs from WGS 84 by a few hundred metres.",
  },
];

export const utmCountryBySlug = (slug: string) => UTM_COUNTRIES.find((c) => c.slug === slug);

export const zoneOf = (lon: number) => Math.floor((lon + 180) / 6) + 1;
export const utmCode = (zone: number) => 32600 + zone;
/** Longitude range and central meridian of a northern UTM zone */
export const zoneLimits = (zone: number) => {
  const west = zone * 6 - 186;
  return { west, east: west + 6, cm: west + 3 };
};

export type CityExample = { name: string; zone: number; lat: number; lon: number; e: number; n: number };

/** Each city's easting and northing in its own WGS 84 UTM zone, with the converter's proj4 definition */
export function cityExamples(c: UtmCountry): CityExample[] {
  const out: CityExample[] = [];
  for (const city of c.cities) {
    const zone = zoneOf(city.lon);
    const sys = systemByCode(utmCode(zone));
    if (!sys) continue;
    const [e, n] = proj4("EPSG:4326", sys.def).forward([city.lon, city.lat]);
    if (Number.isFinite(e) && Number.isFinite(n)) out.push({ ...city, zone, e, n });
  }
  return out;
}

/** The questions on the page, also given to Google as FAQPage */
export function utmFaqs(c: UtmCountry): { q: string; a: string }[] {
  const zones = c.zones.map((z) => `${z.zone}N`);
  const list = zones.length > 1 ? `${zones.slice(0, -1).join(", ")} and ${zones[zones.length - 1]}` : zones[0];
  return [
    {
      q: `Which UTM zone is ${c.inText} in?`,
      a: `${c.country} is in UTM zone${zones.length > 1 ? "s" : ""} ${list} (northern hemisphere). The zone depends on longitude: each zone is 6° wide, so look up your site's longitude in the table on this page.`,
    },
    {
      q: "How do I know which zone my coordinates are in?",
      a: "Eastings repeat in every zone, so the numbers alone can't tell you. Take the zone from the survey report, the drawing's title block or the project's location. If points land about 600 km east or west of where they should be, the zone is wrong.",
    },
    {
      q: "Is this WGS 84?",
      a: `Yes: the converter on this page uses WGS 84 UTM, the datum of GPS and Google Earth. Older ${c.inText} maps may use a local datum on the same zones; their pages are linked below, and the converter applies the datum shift for them.`,
    },
    {
      q: "Why are my points in the wrong place?",
      a: "The usual causes are the wrong zone, easting and northing swapped, or a local datum mistaken for WGS 84 (points a few hundred metres off). Check one known point first.",
    },
    {
      q: "Can I convert a whole Excel file?",
      a: "Yes. Excel to KML converts a whole Excel or CSV sheet of eastings and northings to latitude and longitude, KML, KMZ and DXF, in the browser or on Windows, for free.",
    },
  ];
}
