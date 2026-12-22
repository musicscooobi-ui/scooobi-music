import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable } from "react-native";

import { CollectionScreen } from "@/components/scooobi/CollectionScreen";
import { Icon } from "@/components/scooobi/Icon";
import { useToast } from "@/components/ui/Toast";
import { tick } from "@/lib/haptics";
import { useMixes } from "@/lib/scooobi/mixes";
import { getPlaylist } from "@/lib/scooobi/api";
import { likedGradient } from "@/lib/scooobi/brand";
import { toPlaylist, useCatalog, type Playlist, type Track } from "@/lib/scooobi/catalog";
import { pickColor } from "@/lib/scooobi/format";
import { usePlayer } from "@/lib/scooobi/player";
import { useSession } from "@/lib/scooobi/session";
import { useThemeColors } from "@/lib/theme";

/** Every list of songs that is not an artist: album, playlist, station, the weekly chart, liked, recents, new releases, a genre. */
export default function ListScreen() {
  const params = useLocalSearchParams<{ kind: string; id: string }>();
  const kind = String(params.kind);
  const id = decodeURIComponent(String(params.id));
  const c = useThemeColors();
  const catalog = useCatalog();
  const liked = usePlayer((s) => s.liked);
  const recent = usePlayer((s) => s.recent);
  const mine = useSession((s) => s.playlists);
  const user = useSession((s) => s.user);
  const savedAlbums = useSession((s) => s.savedAlbums);
  const mixes = useMixes();
  const toast = useToast();
  let action: ReactNode;
  const known = kind === "playlist" ? [...catalog.publicPlaylists, ...mine].find((p) => p.id === id) : undefined;
  const [fetched, setFetched] = useState<{ id: string; playlist: Playlist | null } | null>(null);
  const loading = catalog.status === "loading" || (kind === "playlist" && !known && fetched?.id !== id);

  useEffect(() => {
    if (kind !== "playlist" || known) return;
    let active = true;
    getPlaylist(id)
      .then((result) => { if (active) setFetched({ id, playlist: toPlaylist(result.playlist) }); })
      .catch(() => { if (active) setFetched({ id, playlist: null }); });
    return () => { active = false; };
  }, [kind, id, known]);

  const pick = (ids: string[]) => ids.flatMap((trackId): Track[] => { const found = catalog.tracks.find((t) => t.id === trackId); return found ? [found] : []; });
  const base = { color: c.secondary, tracks: [] as Track[], empty: "There are no songs here yet." };
  let view: Parameters<typeof CollectionScreen>[0] = { ...base, title: "Not found", kind: "This list is no longer available." };

  if (kind === "album") {
    const album = catalog.albums.find((a) => a.id === id);
    if (album) {
      const saved = savedAlbums.includes(album.databaseId);
      // Saving an album adds it to the listener's library on the backend.
      action = (
        <Pressable
          onPress={() => {
            if (!user) return router.push("/login");
            tick();
            void useSession.getState().keep("savedAlbums", album.databaseId, !saved).then((failure) => toast.show({ message: failure ?? (saved ? "Removed from Your Library" : "Added to Your Library") }));
          }}
          accessibilityRole="button"
          accessibilityLabel={saved ? "Remove from Your Library" : "Add to Your Library"}
          className="min-h-[48px] min-w-[48px] items-start justify-center active:opacity-60"
        >
          <Icon name={saved ? "checkmark.circle.fill" : "plus.circle"} size={28} color={saved ? c.primary : c.mutedForeground} />
        </Pressable>
      );
    }
    if (album) view = { ...base, title: album.name, kind: `${album.kind} · ${album.artist}${album.releaseDate ? ` · ${album.releaseDate.slice(0, 4)}` : ""}`, detail: album.description || undefined, color: album.color, image: album.image, tracks: catalog.tracks.filter((t) => t.albumId === album.databaseId) };
  } else if (kind === "playlist") {
    const playlist = known ?? fetched?.playlist;
    if (playlist) {
      const tracks = pick(playlist.trackIds);
      view = { ...base, title: playlist.name, kind: playlist.owner ? `Playlist · ${playlist.owner}` : "Playlist", detail: playlist.desc || undefined, color: playlist.color, image: playlist.image ?? tracks[0]?.cover, tracks, empty: "This playlist has no songs yet." };
    } else if (loading) view = { ...base, title: "Playlist", kind: "Loading…" };
  } else if (kind === "station") {
    const station = catalog.stations.find((s) => s.id === id);
    if (station) view = { ...base, title: station.name, kind: "Radio station", detail: station.description, color: station.color, image: station.image, tracks: pick(station.trackIds) };
  } else if (kind === "mix") {
    const mix = mixes.find((m) => m.id === id);
    if (mix) view = { ...base, title: mix.name, kind: `Mix · ${mix.sub}`, detail: mix.description, color: mix.color, image: mix.image, tracks: mix.tracks };
  } else if (kind === "chart") {
    const tracks = pick(catalog.chart);
    view = { ...base, title: "Scooobi 100", kind: "Chart · Updated weekly", detail: "The most-streamed Scooobi releases from the last 7 days.", color: c.primary, image: tracks[0]?.cover, tracks, ranked: true, empty: "The chart has no songs this week." };
  } else if (kind === "liked") {
    view = { ...base, title: "Liked Songs", kind: "Playlist", color: likedGradient[0], liked: true, tracks: pick(liked), empty: "Songs you like will appear here. Tap the heart on any song." };
  } else if (kind === "recent") {
    const tracks = pick(recent);
    view = { ...base, title: "Recents", kind: "Songs you played on this phone", color: tracks[0]?.color ?? c.secondary, image: tracks[0]?.cover, tracks, empty: "Songs you play will appear here." };
  } else if (kind === "new") {
    const tracks = [...catalog.tracks].sort((a, b) => Date.parse(b.releaseDate || "1970") - Date.parse(a.releaseDate || "1970"));
    view = { ...base, title: "New releases", kind: "Fresh music from Scooobi artists", color: tracks[0]?.color ?? c.secondary, image: tracks[0]?.cover, tracks };
  } else if (kind === "genre") {
    const tracks = catalog.tracks.filter((t) => t.genre === id);
    view = { ...base, title: id, kind: "Genre", color: pickColor(id), image: tracks[0]?.cover, tracks, empty: "No songs in this genre yet." };
  }
  return <CollectionScreen {...view} action={action} loading={loading} />;
}
