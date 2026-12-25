// What is playing and what comes next. The audio itself lives in audio-engine.tsx, which follows this store.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { sendSongSignal } from "./api";
import { trackById, useCatalog } from "./catalog";
import { pickNext, songIdOf } from "./format";

type PlayerState = {
  current: string;
  playing: boolean;
  queue: string[];
  sequence: string[];
  sequenceIndex: number;
  shuffle: boolean;
  repeat: boolean;
  liked: string[];
  recent: string[];
  /** Playback position and length in seconds, written by the audio engine. */
  position: number;
  duration: number;
  /** A seek the engine has not applied yet. */
  seekRequest: { to: number; n: number } | null;
  menuTrack: string | null;
  /** The song whose share sheet is open, and the song being added to a playlist. */
  shareTrack: string | null;
  addTrack: string | null;
  sleepOpen: boolean;
  /** When the sleep timer stops the music (ms), or after the song that is playing. */
  sleepAt: number | null;
  sleepAfterTrack: boolean;
  play: (id: string, list?: string[]) => void;
  playList: (ids: string[], shuffle?: boolean) => void;
  toggle: () => void;
  next: (ended?: boolean) => void;
  previous: () => void;
  seek: (seconds: number) => void;
  toggleLike: (id: string) => boolean;
  mergeLiked: (ids: string[]) => void;
  addToQueue: (id: string) => void;
  playNext: (id: string) => void;
  removeFromQueue: (index: number) => void;
  set: (patch: Partial<PlayerState>) => void;
};

/** Tells the backend about a play or a like; it only records them for signed-in listeners. */
function signal(trackId: string, payload: { action: "play" } | { action: "like"; liked: boolean }) {
  const songId = songIdOf(trackId);
  if (songId) void sendSongSignal(songId, payload).catch(() => undefined);
}

export const usePlayer = create<PlayerState>()(
  persist(
    (set, get) => ({
      current: "", playing: false, queue: [], sequence: [], sequenceIndex: -1, shuffle: false, repeat: false,
      liked: [], recent: [], position: 0, duration: 0, seekRequest: null, menuTrack: null, shareTrack: null, addTrack: null, sleepOpen: false, sleepAt: null, sleepAfterTrack: false,
      play: (id, list) => {
        const track = trackById(id);
        if (!track) return;
        const sequence = list?.length ? list : get().sequence.includes(id) ? get().sequence : [];
        set((s) => ({
          current: id, playing: true, sequence, sequenceIndex: sequence.indexOf(id),
          position: s.current === id ? s.position : 0, duration: track.duration,
          recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 20),
        }));
        signal(id, { action: "play" });
      },
      playList: (ids, shuffle) => {
        const list = ids.filter((id) => trackById(id));
        if (!list.length) return;
        if (shuffle !== undefined) set({ shuffle });
        get().play(shuffle ? list[Math.floor(Math.random() * list.length)] : list[0], list);
      },
      toggle: () => set((s) => (s.current ? { playing: !s.playing } : { playing: false })),
      next: (ended) => {
        const s = get();
        const pool = useCatalog.getState().tracks.map((t) => t.id);
        const result = pickNext({ current: s.current, queue: s.queue, sequence: s.sequence, sequenceIndex: s.sequenceIndex, pool, shuffle: s.shuffle });
        if (!result.id || (ended && result.id === s.current)) {
          set({ playing: false, position: 0 });
          return;
        }
        set({ queue: result.queue });
        const keepList = result.sequenceIndex >= 0 || s.sequence.includes(result.id);
        get().play(result.id, keepList ? s.sequence : undefined);
        if (!keepList) set({ sequence: [], sequenceIndex: -1 });
      },
      previous: () => {
        const s = get();
        if (s.position > 3) return s.seek(0);
        const list = s.sequence.length ? s.sequence : useCatalog.getState().tracks.map((t) => t.id);
        const at = list.indexOf(s.current);
        if (at > 0) s.play(list[at - 1], s.sequence.length ? s.sequence : undefined);
        else s.seek(0);
      },
      seek: (seconds) => set((s) => ({ position: seconds, seekRequest: { to: seconds, n: (s.seekRequest?.n ?? 0) + 1 } })),
      toggleLike: (id) => {
        const on = get().liked.includes(id);
        set((s) => ({ liked: on ? s.liked.filter((x) => x !== id) : [id, ...s.liked] }));
        signal(id, { action: "like", liked: !on });
        return !on;
      },
      mergeLiked: (ids) => set((s) => ({ liked: [...new Set([...ids, ...s.liked])] })),
      addToQueue: (id) => set((s) => ({ queue: s.queue.includes(id) ? s.queue : [...s.queue, id] })),
      playNext: (id) => set((s) => ({ queue: [id, ...s.queue.filter((x) => x !== id)] })),
      removeFromQueue: (index) => set((s) => ({ queue: s.queue.filter((_, i) => i !== index) })),
      set: (patch) => set(patch),
    }),
    {
      name: "scooobi-player",
      storage: createJSONStorage(() => AsyncStorage),
      // Playback always starts paused after a relaunch; the last song stays in the bar, ready to resume.
      partialize: (s) => ({ current: s.current, shuffle: s.shuffle, repeat: s.repeat, liked: s.liked, recent: s.recent, queue: s.queue }),
    },
  ),
);

/** The songs that follow the current one, in the order they will play. */
export function upNext(s: Pick<PlayerState, "queue" | "sequence" | "sequenceIndex" | "shuffle">): string[] {
  const rest = s.shuffle || s.sequenceIndex < 0 ? [] : s.sequence.slice(s.sequenceIndex + 1);
  return [...s.queue, ...rest.filter((id) => !s.queue.includes(id))];
}
