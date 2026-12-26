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

/** "3 min ago", "2 h ago", "5 d ago" for a timestamp. */
export function timeAgo(iso: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - Date.parse(iso)) / 60000));
  if (!Number.isFinite(minutes)) return "";
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  return `${Math.floor(minutes / 1440)} d ago`;
}

/** DD/MM/YYYY typed by a listener → YYYY-MM-DD, or null when it is not a real date. */
export function parseBirthDate(text: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!match) return null;
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day || year < 1900) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Scooobi accounts are for listeners aged 13 and over. */
export function isOldEnough(isoDate: string, today = new Date()): boolean {
  const minimum = new Date(today.getFullYear() - 13, today.getMonth(), today.getDate());
  return new Date(`${isoDate}T00:00:00`) <= minimum;
}

type Rankable = { id: string; artistId: string; genre: string; plays: number };
/**
 * Songs for one listener, from what they played and liked on this phone: songs by the artists and in the genres
 * they return to come first, songs they have not heard before ones they have. No history gives no picks.
 */
export function recommend(input: { tracks: Rankable[]; recent: string[]; liked: string[]; limit?: number }): { id: string; reason: "artist" | "genre" }[] {
  const byId = new Map(input.tracks.map((t) => [t.id, t]));
  const artists = new Map<string, number>();
  const genres = new Map<string, number>();
  const add = (id: string, weight: number) => {
    const track = byId.get(id);
    if (!track) return;
    artists.set(track.artistId, (artists.get(track.artistId) ?? 0) + weight);
    if (track.genre) genres.set(track.genre, (genres.get(track.genre) ?? 0) + weight);
  };
  input.recent.forEach((id, index) => add(id, 1 / (1 + index)));
  input.liked.forEach((id) => add(id, 1.5));
  if (!artists.size) return [];
  const heard = new Set(input.recent);
  const latest = new Set(input.recent.slice(0, 2));
  return input.tracks
    .filter((t) => !latest.has(t.id))
    .map((t) => {
      const artist = artists.get(t.artistId) ?? 0;
      const genre = genres.get(t.genre) ?? 0;
      return { id: t.id, reason: artist > 0 ? ("artist" as const) : ("genre" as const), score: 3 * artist + 2 * genre + (heard.has(t.id) ? 0 : 1) + Math.log10(1 + t.plays) * 0.2, match: artist + genre };
    })
    .filter((t) => t.match > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, input.limit ?? 12)
    .map(({ id, reason }) => ({ id, reason }));
}

/** A listener is on Premium when their plan is not the free one and has not run out. */
export function isPremium(account: { plan: string; plan_expires_at: string | null } | null, now = Date.now()): boolean {
  if (!account?.plan || account.plan.trim().toLowerCase().replace(/^scooobi\s+/i, "") === "free") return false;
  if (!account.plan_expires_at) return true;
  const expiry = Date.parse(account.plan_expires_at);
  return Number.isFinite(expiry) && expiry > now;
}

/** Videos play for listeners whose plan is running and includes video, as on the site. */
export function canWatchVideos(account: { plan: string; plan_expires_at: string | null; entitlements?: { videos?: boolean } } | null, now = Date.now()): boolean {
  return Boolean(account?.entitlements?.videos) && isPremium(account, now);
}

/** "UGX 9,900" for a plan price. */
export function formatPrice(amount: number, currency: string): string {
  return `${currency} ${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

/** Whether a sleep timer set for `sleepAt` (ms) should stop the music now. */
export const sleepDue = (sleepAt: number | null, now = Date.now()) => sleepAt != null && now >= sleepAt;

/** The launch screen stays up for at least this long. */
export const SPLASH_MIN_MS = 3000;

/** Milliseconds the launch screen still has to stay up, given when the app started and the time now. */
export function splashRemaining(startedAt: number, now: number): number {
  return Math.max(0, SPLASH_MIN_MS - (now - startedAt));
}
