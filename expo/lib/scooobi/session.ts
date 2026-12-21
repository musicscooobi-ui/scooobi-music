// Who is signed in, and what the backend keeps for them: liked songs, playlists, followed artists.
import { create } from "zustand";

import {
  ApiError, getAccount, getCurrentUser, getLibrary, getMyPlaylists, login as apiLogin, logout as apiLogout,
  register as apiRegister, type AccountSnapshot, type ApiUser, type LibrarySnapshot,
} from "./api";
import { toPlaylist, useCatalog, type Playlist } from "./catalog";
import { trackIdOf } from "./format";
import { usePlayer } from "./player";

type SessionState = {
  ready: boolean;
  user: ApiUser | null;
  account: AccountSnapshot | null;
  playlists: Playlist[];
  library: LibrarySnapshot | null;
  bootstrap: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<void>;
  register: (input: Parameters<typeof apiRegister>[0]) => Promise<void>;
  logout: () => Promise<void>;
  refreshLibrary: () => Promise<void>;
  setAccount: (account: AccountSnapshot) => void;
};

export const useSession = create<SessionState>((set, get) => ({
  ready: false, user: null, account: null, playlists: [], library: null,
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
    await get().refreshLibrary();
  },
  logout: async () => {
    await apiLogout().catch((error: unknown) => {
      // Offline: the account still leaves this phone; the session ends on the server when it expires.
      if (!(error instanceof ApiError)) throw error;
    });
    set({ user: null, account: null, playlists: [], library: null });
    void useCatalog.getState().load();
  },
  refreshLibrary: async () => {
    const [library, playlists, account] = await Promise.allSettled([getLibrary(), getMyPlaylists(), getAccount()]);
    if (library.status === "fulfilled") {
      set({ library: library.value });
      usePlayer.getState().mergeLiked(library.value.likedTrackIds.map(trackIdOf));
    }
    if (playlists.status === "fulfilled") {
      set({ playlists: playlists.value.playlists.filter((p) => !p.deleted && p.kind !== "Folder").map(toPlaylist) });
    }
    if (account.status === "fulfilled") set({ account: account.value });
  },
  setAccount: (account) => set({ account }),
}));
