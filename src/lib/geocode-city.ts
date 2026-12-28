import "server-only";
import divisions from "china-area-data/data.json";
import { locatePlace } from "@/lib/life-map-places";
import type { LifeTrack } from "@/lib/life-track";

type Location = Pick<LifeTrack, "place" | "province" | "city" | "published" | "longitude" | "latitude">;
const regions: Record<string, Record<string, string>> = divisions;
const municipalities = new Set(["110000", "120000", "310000", "500000"]);
const pending = new Map<string, Promise<[number, number] | null>>();

// Only names from the existing region picker, verified against the local dataset,
// are eligible for an external lookup. Never use the free-text display label.
function validatedCity(entry: Location): string | null {
  const province = Object.entries(regions["86"]).find(([, name]) => name === entry.province);
  if (!province) return null;
  const [code, name] = province;
  const cities = Object.values(regions[code] || {});
  if (municipalities.has(code)) {
    return !entry.city || cities.includes(entry.city) ? name : null;
  }
  return entry.city && cities.includes(entry.city) && /(?:市|自治州|地区|盟)$/.test(entry.city)
    ? entry.city : null;
}

export async function geocodeCity(entry: Location): Promise<[number, number] | null> {
  if (entry.longitude != null || entry.latitude != null) {
    return entry.longitude != null && entry.latitude != null
      ? [entry.longitude, entry.latitude] : null;
  }
  const city = validatedCity(entry);
  // Built-in city coordinates do not need the network, even for a draft.
  const known = city ? locatePlace(city) : locatePlace(entry.city || "") || locatePlace(entry.place);
  if (known) return known;
  if (!entry.published || !city) return null;

  let lookup = pending.get(city);
  if (!lookup) {
    lookup = fetchCityCoordinates(city);
    pending.set(city, lookup);
    void lookup.then(result => { if (!result) pending.delete(city); });
  }
  return lookup;
}

// Send only the city name to the geocoder, never event details or addresses.
async function fetchCityCoordinates(city: string): Promise<[number, number] | null> {
  const name = city.trim().replace(/市$/, "");
  if (!name || name.length > 30) return null;
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", name);
    url.searchParams.set("count", "10");
    url.searchParams.set("language", "zh");
    const response = await fetch(url, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    if (!response.ok) return null;
    const data = await response.json() as { results?: { name: string; country_code: string; longitude: number; latitude: number }[] };
    const result = data.results?.find(item => item.country_code === "CN" && item.name.replace(/市$/, "") === name &&
      item.longitude >= 73 && item.longitude <= 135.5 && item.latitude >= 18 && item.latitude <= 54);
    return result ? [result.longitude, result.latitude] : null;
  } catch {
    return null;
  }
}
