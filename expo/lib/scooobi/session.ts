// Who is signed in, and what the backend keeps for them: liked songs, playlists, followed artists and shows,
// saved albums and episodes, mixes, recommendations and notifications.
import { create } from "zustand";

import {
  ApiError, createPlaylist, followPodcast, getAccount, getCurrentUser, getLibrary, getMixes, getMyPlaylists, getNotifications,
  login as apiLogin, logout as apiLogout, markAllNotificationsRead, register as apiRegister, saveAlbum, saveEpisode,
  sendSongSignal, setNotificationRead, updatePlaylist,
  type AccountSnapshot, type ApiUser, type LibrarySnapshot, type MixDto, type NotificationDto,
} from "./api";
import { useAccounts } from "./accounts";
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
  /** Signs in as another account kept on this phone. Resolves to "login" when its password has to be typed again. */
  switchTo: (id: number) => Promise<"ok" | "login">;
  /** Makes a playlist on the backend and shows it at once. Resolves to its id, or throws with the backend's message. */
  createPlaylist: (name: string, firstTrack?: string) => Promise<string>;
  /** Adds a song to one of the listener's playlists; put back if the backend refuses. Resolves to an error message, or null. */
  addToPlaylist: (playlistId: string, trackId: string) => Promise<string | null>;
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
    if (get().user && get().user?.id !== result.user.id) usePlayer.setState({ liked: [] });
    set({ ...EMPTY, user: result.user });
    void useAccounts.getState().remember(result.user, identifier, password);
    await Promise.all([get().refreshLibrary(), useCatalog.getState().load()]);
  },
  register: async (input) => {
    const result = await apiRegister(input);
    set({ user: result.user });
    void useAccounts.getState().remember(result.user, input.email, input.password);
    await Promise.all([get().refreshLibrary(), useCatalog.getState().load()]);
  },
  logout: async () => {
    await apiLogout().catch((error: unknown) => {
      // Offline: the account still leaves this phone; the session ends on the server when it expires.
      if (!(error instanceof ApiError)) throw error;
    });
    // Liked songs belong to the account that just left; the next listener starts clean.
    if (get().user) usePlayer.setState({ liked: [] });
    set(EMPTY);
    void useCatalog.getState().load();
  },
  switchTo: async (id) => {
    const saved = useAccounts.getState().accounts.find((a) => a.id === id);
    const password = saved ? await useAccounts.getState().passwordFor(id) : null;
    if (!saved || !password) return "login";
    // Logging in as the other account replaces the session; if it fails the current one stays.
    await get().login(saved.identifier, password);
    return "ok";
  },
  createPlaylist: async (name, firstTrack) => {
    const songId = firstTrack ? songIdOf(firstTrack) : undefined;
    const result = await createPlaylist({
      client_id: `pl${Date.now()}${Math.floor(Math.random() * 1e6)}`, name, desc: "", kind: "Playlist", public: false,
      color: "#1ed760", track_ids: songId ? [songId] : [],
    });
    const made = toPlaylist(result.playlist);
    set((s) => ({ playlists: [made, ...s.playlists.filter((p) => p.id !== made.id)] }));
    return made.id;
  },
  addToPlaylist: async (playlistId, trackId) => {
    const before = get().playlists;
    const target = before.find((p) => p.id === playlistId);
    if (!target || target.trackIds.includes(trackId)) return target ? "That song is already in this playlist." : "Playlist not found.";
    const trackIds = [...target.trackIds, trackId];
    set({ playlists: before.map((p) => (p.id === playlistId ? { ...p, trackIds } : p)) });
    try {
      await updatePlaylist(playlistId, { track_ids: trackIds.flatMap((id) => songIdOf(id) ?? []) });
      return null;
    } catch (error) {
      set({ playlists: before });
      return error instanceof ApiError ? error.message : "Could not add the song. Try again.";
    }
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
