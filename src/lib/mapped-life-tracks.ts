import "server-only";
import { lifeTrackRepository } from "@/lib/life-track";
import { geocodeCity } from "@/lib/geocode-city";

export async function publishedMappedLifeTracks() {
  return Promise.all(lifeTrackRepository.published().map(async entry => {
    if (entry.latitude != null && entry.longitude != null) return entry;
    const coordinates = await geocodeCity(entry);
    return coordinates ? { ...entry, longitude: coordinates[0], latitude: coordinates[1] } : entry;
  }));
}
