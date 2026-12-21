// Who is signed in, and what the backend keeps for them: liked songs, playlists, followed artists and shows,
// saved albums and episodes, mixes, recommendations and notifications.
import { create } from "zustand";

import {
  ApiError, followPodcast, getAccount, getCurrentUser, getLibrary, getMixes, getMyPlaylists, getNotifications,
  login as apiLogin, logout as apiLogout, markAllNotificationsRead, register as apiRegister, saveAlbum, saveEpisode,
  sendSongSignal, setNotificationRead,
  type AccountSnapshot, type ApiUser, type LibrarySnapshot, type MixDto, type NotificationDto,
} from "./api";
import { toPlaylist, useCatalog, type Playlist } from "./catalog";
import { songIdOf, trackIdOf } from "./format";
import { usePlayer } from "./player";

type Kept = "savedAlbums" | "followedShows" | "savedEpisodes";

type SessionState = {
  ready: boolean;
  user: ApiUser | null;
  account: AccountSnapshot | null;
  playlists: Playlist[];
  library: LibrarySnapshot | null;
  mixes: MixDto[];
  notifications: NotificationDto[];
  unread: number;
  savedAlbums: string[];
  followedShows: string[];
  savedEpisodes: string[];
  bootstrap: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<void>;
  register: (input: Parameters<typeof apiRegister>[0]) => Promise<void>;
  logout: () => Promise<void>;
  refreshLibrary: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  readNotification: (id: number) => void;
  readAllNotifications: () => void;
  /** Saves or follows at once, tells the backend, and puts it back if the backend refuses. Resolves to an error message, or null. */
  keep: (list: Kept, id: string, on: boolean) => Promise<string | null>;
  setAccount: (account: AccountSnapshot) => void;
};

const EMPTY = { user: null, account: null, playlists: [], library: null, mixes: [], notifications: [], unread: 0, savedAlbums: [], followedShows: [], savedEpisodes: [] };

export const useSession = create<SessionState>((set, get) => ({
  ready: false, ...EMPTY,
  bootstrap: async () => {
    try {
      const me = await getCurrentUser();
      set({ user: me.authenticated ? me.user : null, ready: true });
      if (me.authenticated) await get().refreshLibrary();
    } catch {
      set({ ready: true });
    }
  },
  login: async (identifier, password) => {
    const result = await apiLogin(identifier, password);
    set({ user: result.user });
    await Promise.all([get().refreshLibrary(), useCatalog.getState().load()]);
  },
  register: async (input) => {
    const result = await apiRegister(input);
    set({ user: result.user });
    await Promise.all([get().refreshLibrary(), useCatalog.getState().load()]);
  },
  logout: async () => {
    await apiLogout().catch((error: unknown) => {
      // Offline: the account still leaves this phone; the session ends on the server when it expires.
      if (!(error instanceof ApiError)) throw error;
    });
    set(EMPTY);
    void useCatalog.getState().load();
  },
  refreshLibrary: async () => {
    const [library, playlists, account, mixes] = await Promise.allSettled([getLibrary(), getMyPlaylists(), getAccount(), getMixes()]);
    if (library.status === "fulfilled") {
      const snapshot = library.value;
      const onServer = new Set(snapshot.likedTrackIds.map(trackIdOf));
      // Songs liked on this phone before logging in are sent up, so the account has them everywhere.
      for (const id of usePlayer.getState().liked.filter((liked) => !onServer.has(liked)).slice(0, 100)) {
        const songId = songIdOf(id);
        if (songId) void sendSongSignal(songId, { action: "like", liked: true }).catch(() => undefined);
      }
      set({
        library: snapshot,
        savedAlbums: snapshot.albums.map((album) => album.id),
        followedShows: snapshot.followedPodcastIds ?? [],
        savedEpisodes: snapshot.savedPodcastEpisodeIds ?? [],
      });
      usePlayer.getState().mergeLiked([...onServer]);
    }
    if (playlists.status === "fulfilled") {
      set({ playlists: playlists.value.playlists.filter((p) => !p.deleted && p.kind !== "Folder").map(toPlaylist) });
    }
    if (account.status === "fulfilled") set({ account: account.value });
    if (mixes.status === "fulfilled") set({ mixes: mixes.value.mixes });
    void get().refreshNotifications();
  },
  refreshNotifications: async () => {
    if (!get().user) return;
    const feed = await getNotifications().catch(() => null);
    if (feed) set({ notifications: feed.notifications, unread: feed.unreadCount });
  },
  readNotification: (id) => {
    const before = get().notifications;
    if (before.find((n) => n.id === id)?.readAt) return;
    set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)), unread: Math.max(0, s.unread - 1) }));
    setNotificationRead(id, true)
      .then((result) => set({ unread: result.unreadCount }))
      .catch(() => void get().refreshNotifications());
  },
  readAllNotifications: () => {
    const now = new Date().toISOString();
    set((s) => ({ notifications: s.notifications.map((n) => (n.readAt ? n : { ...n, readAt: now })), unread: 0 }));
    markAllNotificationsRead().catch(() => void get().refreshNotifications());
  },
  keep: async (list, id, on) => {
    const apply = (value: boolean) => set((s) => ({ [list]: value ? [...new Set([...s[list], id])] : s[list].filter((x) => x !== id) }) as Pick<SessionState, Kept>);
    apply(on);
    try {
      if (list === "savedAlbums") await saveAlbum(id, on);
      else if (list === "followedShows") await followPodcast(id, on);
      else await saveEpisode(id, on);
      return null;
    } catch (error) {
      apply(!on);
      return error instanceof ApiError ? error.message : "Could not save. Try again.";
    }
  },
  setAccount: (account) => set({ account }),
}));
