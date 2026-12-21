// What Home makes for one listener: mixes and song picks. A signed-in listener gets the ones the Scooobi backend
// builds from their plays and likes; a guest gets the same idea from what was played on this phone.
import { useMemo } from "react";

import { useCatalog, type Track } from "./catalog";
import { recommend, slug, trackIdOf } from "./format";
import { usePlayer } from "./player";
import { useSession } from "./session";

export type MixView = { id: string; name: string; sub: string; description: string; color: string; image?: string; tracks: Track[] };

// The label strips on mix cards, from the site's radio colours.
export const LABEL_COLORS = ["#D8FF69", "#D7A6FF", "#93E8D8", "#FF786A", "#FFD66E", "#9DD8FF", "#F2A5D4"];
const labelColor = (key: string) => LABEL_COLORS[[...key].reduce((a, ch) => a + ch.charCodeAt(0), 0) % LABEL_COLORS.length];
const names = (tracks: Track[]) => {
  const list = [...new Set(tracks.map((t) => t.artist))].slice(0, 3);
  return list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list[0] ?? "";
};

export function useMixes(): MixView[] {
  const tracks = useCatalog((s) => s.tracks);
  const artists = useCatalog((s) => s.artists);
  const remote = useSession((s) => s.mixes);
  return useMemo(() => {
    const byId = new Map(tracks.map((t) => [t.id, t]));
    const fromBackend = remote.flatMap((mix): MixView[] => {
      const list = mix.trackIds.flatMap((id) => byId.get(trackIdOf(id)) ?? []);
      return list.length ? [{ id: mix.id, name: mix.name, sub: mix.artists.length ? mix.artists.slice(0, 3).join(", ") : names(list), description: mix.description || `A mix made for you${mix.genre ? ` · ${mix.genre}` : ""}`, color: labelColor(mix.id), image: list[0].cover, tracks: list }] : [];
    });
    if (fromBackend.length) return fromBackend;
    const byPlays = (list: Track[]) => [...list].sort((a, b) => b.plays - a.plays);
    const genres = [...new Set(tracks.map((t) => t.genre).filter(Boolean))];
    const genreMixes = genres.map((genre): MixView => {
      const list = byPlays(tracks.filter((t) => t.genre === genre));
      return { id: `genre-${slug(genre)}`, name: `${genre} Mix`, sub: names(list), description: `The ${genre} songs listeners play most on Scooobi.`, color: labelColor(genre), image: list[0]?.cover, tracks: list };
    });
    const artistMixes = artists.map((artist): MixView => {
      const list = byPlays(tracks.filter((t) => t.creatorId === artist.creatorId));
      return { id: `artist-${artist.id}`, name: `${artist.name} Mix`, sub: `The best of ${artist.name}`, description: `${artist.name}'s most played songs, back to back.`, color: labelColor(artist.id), image: artist.image ?? list[0]?.cover, tracks: list };
    });
    return [...genreMixes, ...artistMixes].filter((mix) => mix.tracks.length > 1).slice(0, 10);
  }, [tracks, artists, remote]);
}

export type Pick = { track: Track; reason: string };

/** Songs picked for this listener from their play history, with the reason shown under each one. */
export function usePicks(): Pick[] {
  const tracks = useCatalog((s) => s.tracks);
  const fromBackend = useSession((s) => s.library?.recommendations?.songs);
  const recent = usePlayer((s) => s.recent);
  const liked = usePlayer((s) => s.liked);
  return useMemo(() => {
    const byId = new Map(tracks.map((t) => [t.id, t]));
    const remote = (fromBackend ?? []).flatMap((song): Pick[] => {
      const track = byId.get(trackIdOf(song.id));
      return track ? [{ track, reason: song.reason || `Because you listen to ${track.artist}` }] : [];
    });
    if (remote.length) return remote;
    return recommend({ tracks, recent, liked }).flatMap((pick): Pick[] => {
      const track = byId.get(pick.id);
      return track ? [{ track, reason: pick.reason === "artist" ? `Because you listen to ${track.artist}` : `Because you like ${track.genre}` }] : [];
    });
  }, [tracks, fromBackend, recent, liked]);
}
