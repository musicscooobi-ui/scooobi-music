// Pure helpers shared by the Scooobi screens. No react-native imports, so `bun test` can run them.

/** m:ss for a number of seconds. */
export function formatTime(seconds: number): string {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** "3 min 20 sec" / "1 hr 4 min" for a list's total length. */
export function formatTotal(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return `${h} hr ${m} min`;
  return `${m} min ${s % 60} sec`;
}

/** 1,234 → "1.2K". */
export function compactNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(Math.max(0, Math.round(n)));
}

/** The route id the site gives an artist or album name. */
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const COLORS = ["#5b4b8a", "#a0522d", "#2f6f7e", "#8a3045", "#55703a", "#8a6d2b"];
/** The site's stable colour for an id, used behind covers and in the player. */
export const pickColor = (id: string) => COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

/** Catalogue track ids are "b_<uuid>"; the backend's song id is the uuid. */
export const songIdOf = (trackId: string) => /^b_([0-9a-f-]{36})$/i.exec(trackId)?.[1];
export const trackIdOf = (songId: string) => (songId.startsWith("b_") ? songId : `b_${songId}`);

/** What plays after `current`: the queue first, then the list being played, then the rest of the catalogue. */
export function pickNext(input: {
  current: string; queue: string[]; sequence: string[]; sequenceIndex: number; pool: string[]; shuffle: boolean; random?: () => number;
}): { id: string | null; queue: string[]; sequenceIndex: number } {
  const { current, queue, sequence, sequenceIndex, pool, shuffle } = input;
  const random = input.random ?? Math.random;
  if (queue.length) return { id: queue[0], queue: queue.slice(1), sequenceIndex };
  if (sequence.length) {
    if (shuffle && sequence.length > 1) {
      const others = sequence.map((_, i) => i).filter((i) => i !== sequenceIndex);
      const index = others[Math.floor(random() * others.length)];
      return { id: sequence[index], queue, sequenceIndex: index };
    }
    if (sequenceIndex + 1 < sequence.length) return { id: sequence[sequenceIndex + 1], queue, sequenceIndex: sequenceIndex + 1 };
  }
  if (!pool.length) return { id: null, queue, sequenceIndex };
  const at = pool.indexOf(current);
  return { id: pool[(at + 1) % pool.length], queue, sequenceIndex: -1 };
}
