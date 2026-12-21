// The listener catalogue, loaded once from the backend and shaped the way the site shapes it:
// tracks, plus the artists and albums derived from them, stations, the weekly chart and popular artists.
import { create } from "zustand";

import {
  ApiError, getCatalog, getPopularArtists, getPublicPlaylists, getStations, getTop100, mediaUrl,
  type CatalogSong, type RemotePlaylist,
} from "./api";
import { pickColor, slug, trackIdOf } from "./format";

export type Track = {
  id: string; songId: string; title: string; artist: string; artistId: string; creatorId: number;
  album: string; albumId: string | null; genre: string; duration: number; color: string;
  src?: string; cover?: string; explicit: boolean; plays: number; releaseDate: string;
  lyrics: { t: number | null; l: string }[]; credits: { name: string; role: string }[];
};
export type Artist = {
  id: string; creatorId: number; name: string; color: string; image?: string; banner?: string;
  bio: string; verified: boolean; monthlyListeners: number; followers: number; isFollowing: boolean;
};
export type Album = {
  id: string; databaseId: string; name: string; artist: string; artistId: string; color: string;
  image?: string; kind: string; releaseDate: string; description: string;
};
export type Station = { id: string; name: string; description: string; color: string; image?: string; trackIds: string[] };
export type Playlist = { id: string; name: string; desc: string; color: string; image?: string; trackIds: string[]; owner: string };

type CatalogState = {
  status: "loading" | "ready" | "error";
  error: string | null;
  tracks: Track[]; artists: Artist[]; albums: Album[]; stations: Station[];
  chart: string[]; popularArtists: string[]; publicPlaylists: Playlist[];
  load: () => Promise<void>;
  setFollowing: (creatorId: number, following: boolean, followers?: number) => void;
};

const RADIO_COLORS = ["#D8FF69", "#D7A6FF", "#93E8D8", "#FF786A", "#FFD66E", "#9DD8FF", "#F2A5D4"];

export function toPlaylist(p: RemotePlaylist): Playlist {
  return {
    id: p.id, name: p.name, desc: p.desc, color: p.color || pickColor(p.id), image: mediaUrl(p.imageId),
    trackIds: p.tracks.map(trackIdOf), owner: p.ownerName ?? "",
  };
}

function shape(songs: CatalogSong[]) {
  const tracks: Track[] = [];
  const artists = new Map<string, Artist>();
  const albums = new Map<string, Album>();
  for (const s of songs) {
    const artistId = `b-${slug(s.artist)}`;
    if (!artists.has(artistId)) {
      const info = s.artistInfo;
      artists.set(artistId, {
        id: artistId, creatorId: s.artistId, name: s.artist, color: pickColor(artistId),
        image: mediaUrl(info?.avatarId), banner: mediaUrl(info?.bannerId), bio: info?.bio ?? "",
        verified: info?.verified ?? false, monthlyListeners: info?.monthlyListeners ?? 0,
        followers: info?.followers ?? 0, isFollowing: info?.isFollowing ?? false,
      });
    }
    if (s.albumId && !albums.has(s.albumId)) {
      albums.set(s.albumId, {
        id: `b-${s.albumId}`, databaseId: s.albumId, name: s.album, artist: s.artist, artistId,
        color: pickColor(s.albumId), image: mediaUrl(s.albumInfo?.coverId ?? s.coverId),
        kind: s.albumInfo?.kind ?? "Album", releaseDate: s.albumInfo?.releaseDate ?? "",
        description: s.albumInfo?.description ?? "",
      });
    }
    if (s.mediaType === "video") continue;
    const id = trackIdOf(s.id);
    tracks.push({
      id, songId: s.id, title: s.title, artist: s.artist, artistId, creatorId: s.artistId, album: s.album,
      albumId: s.albumId, genre: s.genre, duration: s.duration || s.videoDuration || 0, color: pickColor(id),
      src: mediaUrl(s.audioId), cover: mediaUrl(s.coverId), explicit: s.explicit, plays: s.plays ?? 0,
      releaseDate: s.releaseDate ?? "", lyrics: (s.lyrics ?? []).filter((line) => line.l.trim()), credits: s.credits ?? [],
    });
  }
  return { tracks, artists: [...artists.values()], albums: [...albums.values()] };
}

export const useCatalog = create<CatalogState>((set, get) => ({
  status: "loading", error: null, tracks: [], artists: [], albums: [], stations: [], chart: [], popularArtists: [], publicPlaylists: [],
  load: async () => {
    if (!get().tracks.length) set({ status: "loading", error: null });
    try {
      const catalog = await getCatalog();
      set({ ...shape(catalog.songs), status: "ready", error: null });
    } catch (error) {
      set({ status: get().tracks.length ? "ready" : "error", error: error instanceof ApiError ? error.message : "The music catalogue could not be loaded." });
      return;
    }
    // The shelves below are extras: a failure leaves that shelf out and the rest of the screen stays.
    const [chart, popular, stations, playlists] = await Promise.allSettled([getTop100(), getPopularArtists(), getStations(), getPublicPlaylists()]);
    set({
      chart: chart.status === "fulfilled" ? chart.value.songs.map((song) => trackIdOf(song.id)) : get().chart,
      popularArtists: popular.status === "fulfilled" ? popular.value.artists.map((artist) => artist.routeId) : get().popularArtists,
      stations: stations.status === "fulfilled"
        ? stations.value.stations.map((station) => ({
            id: station.id, name: station.name, description: station.description || `${station.artistName} Radio`,
            color: RADIO_COLORS[[...station.id].reduce((a, c) => a + c.charCodeAt(0), 0) % RADIO_COLORS.length],
            image: mediaUrl(station.avatarId ?? station.fallbackImageId), trackIds: station.trackIds.map(trackIdOf),
          }))
        : get().stations,
      publicPlaylists: playlists.status === "fulfilled" ? playlists.value.playlists.filter((p) => !p.deleted).map(toPlaylist) : get().publicPlaylists,
    });
  },
  setFollowing: (creatorId, following, followers) =>
    set((s) => ({
      artists: s.artists.map((a) =>
        a.creatorId === creatorId
          ? { ...a, isFollowing: following, followers: followers ?? Math.max(0, a.followers + (following === a.isFollowing ? 0 : following ? 1 : -1)) }
          : a,
      ),
    })),
}));

export const trackById = (id: string) => useCatalog.getState().tracks.find((t) => t.id === id);
