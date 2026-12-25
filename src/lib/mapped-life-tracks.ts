import "server-only";
import { lifeTrackRepository } from "@/lib/life-track";
import { displayMapCity } from "@/lib/life-map-places";
import { geocodeCity } from "@/lib/geocode-city";

const pending = new Map<string, Promise<[number, number] | null>>();

export async function publishedMappedLifeTracks() {
  return Promise.all(lifeTrackRepository.published().map(async entry => {
    if (entry.latitude != null && entry.longitude != null) return entry;
    const city = displayMapCity(entry.place, entry.city);
    let lookup = pending.get(city);
    if (!lookup) {
      lookup = geocodeCity(city);
      pending.set(city, lookup);
      void lookup.then(result => { if (!result) pending.delete(city); });
    }
    const coordinates = await lookup;
    return coordinates ? { ...entry, longitude: coordinates[0], latitude: coordinates[1] } : entry;
  }));
}
