import "server-only";
import { locatePlace } from "@/lib/life-map-places";

// Send only the city name to the geocoder, never event details or addresses.
export async function geocodeCity(city: string): Promise<[number, number] | null> {
  const known = locatePlace(city);
  if (known) return known;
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
