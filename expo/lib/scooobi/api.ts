// Scooobi backend client. The backend is the Django service the scooobi.com site uses:
// session cookies plus a CSRF token on every POST. Phones keep the cookies in the system cookie store.
import { Platform } from "react-native";

import previewSnapshot from "./preview-snapshot.json";

export const API_BASE = "https://api.scooobi.com/api";
const SITE_ORIGIN = "https://www.scooobi.com";
const MEDIA_ORIGIN = API_BASE.replace(/\/api$/, "");

/** Absolute URL for a cover, avatar or audio path the backend returns. */
export function mediaUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.replace(/^\/+/, "");
  if (clean.startsWith("api/") || clean.startsWith("media/")) return encodeURI(`${MEDIA_ORIGIN}/${clean}`);
  return encodeURI(`${MEDIA_ORIGIN}/media/${clean}`);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// A browser may only call the backend from scooobi.com, so the browser-rendered view cannot log in or save.
const PREVIEW_BLOCKED = "This preview can't reach Scooobi accounts. It works in the app installed on a phone.";
const OFFLINE = "Can't connect to Scooobi. Check your internet connection and try again.";

// The backend's CSRF check wants the site's origin; a browser sets its own, so only phones send these.
const originHeaders: Record<string, string> =
  Platform.OS === "web" ? {} : { Origin: SITE_ORIGIN, Referer: `${SITE_ORIGIN}/` };

async function request<T>(path: string, init?: { method?: string; body?: string; headers?: Record<string, string> }): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: init?.method ?? "GET",
      body: init?.body,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...originHeaders,
        ...init?.headers,
      },
    });
  } catch {
    // The browser-rendered view cannot call the backend until the backend allows its address,
    // so public catalogue reads fall back to a saved copy of the live responses there.
    const saved = Platform.OS === "web" && !init?.method ? (previewSnapshot as Record<string, unknown>)[path] : undefined;
    if (saved) return saved as T;
    throw new ApiError(Platform.OS === "web" ? PREVIEW_BLOCKED : OFFLINE, 0);
  }
  const payload = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) throw new ApiError(payload.error ?? "The request could not be completed.", response.status);
  return payload as T;
}

async function csrfToken(): Promise<string> {
  const payload = await request<{ csrf?: string }>("/auth/csrf/");
  if (!payload.csrf) throw new ApiError("A secure session could not be started. Try again.", 0);
  return payload.csrf;
}

async function post<T>(path: string, body?: unknown): Promise<T> {
  const token = await csrfToken();
  return request<T>(path, { method: "POST", headers: { "X-CSRFToken": token }, body: JSON.stringify(body ?? {}) });
}

// ---- Types (shapes the backend returns) ----
export type ApiUser = { id: number; email: string; username: string; display_name: string };

export type CatalogSong = {
  id: string; title: string; artist: string; artistId: number; album: string; albumId: string | null;
  duration: number; videoDuration: number; audioId: string | null; videoId: string | null; coverId: string | null;
  explicit: boolean; desc: string; releaseDate: string; listeners: number; plays: number;
  mediaType: "audio" | "video" | "audio_video"; genre: string;
  albumInfo: null | { kind: string; description: string; releaseDate: string; coverId: string | null; label: string };
  lyrics: { t: number | null; l: string }[];
  credits: { name: string; role: string }[];
  artistInfo: null | {
    id: number; bio: string; avatarId: string | null; bannerId: string | null; verified: boolean;
    monthlyListeners: number; followers: number; isFollowing: boolean;
    links?: { instagram?: string; x?: string; youtube?: string; website?: string };
  };
};
export type Top100Song = { id: string; title: string; artist: string; coverId: string | null; streams: number; rank: number };
export type PopularArtist = { id: number; routeId: string; name: string; imageId: string | null; streams: number };
export type StationDto = {
  id: string; creatorId: number; name: string; artistName: string; description: string;
  avatarId: string | null; fallbackImageId: string | null; trackIds: string[];
};
export type RemotePlaylist = {
  id: string; name: string; desc: string; kind: string; public: boolean; color: string;
  imageId: string | null; tracks: string[]; deleted: boolean; ownerName?: string;
};
export type LibrarySnapshot = {
  artists: { id: number; routeId: string; name: string; imageId: string | null }[];
  albums: { id: string; routeId: string; name: string; artist: string; imageId: string | null }[];
  likedTrackIds: string[];
  recentlyPlayed: { id: string; title: string; artist: string; imageId: string | null }[];
  followedPodcastIds?: string[];
  savedPodcastEpisodeIds?: string[];
  recommendations?: { songs: { id: string; title: string; artist: string; reason?: string }[]; artists: { id: number; routeId: string; name: string; reason?: string }[] };
};
export type AccountSnapshot = {
  profile: { display_name: string; email: string; username: string; country: string };
  preferences: { private_session: boolean; autoplay: boolean; allow_explicit: boolean };
  plan: string; plan_code: string; plan_expires_at: string | null;
  entitlements?: { videos?: boolean; adFree?: boolean; offlineDownloads?: boolean };
  account_type?: "listener" | "creator";
};
export type SearchResponse = {
  songs: { id: string; title: string; artist: string }[];
  artists: { id: number; routeId: string; name: string; imageId: string | null }[];
  albums: { id: string; routeId: string; name: string; artist: string; imageId: string | null }[];
  playlists: { id: string; name: string; desc: string; color: string; ownerName: string }[];
};

// ---- Auth ----
export const getCurrentUser = () => request<{ authenticated: boolean; user: ApiUser | null }>("/auth/me/");
export const login = (identifier: string, password: string) =>
  post<{ authenticated: true; user: ApiUser }>("/auth/login/", { identifier, password, remember_me: true });
export const register = (input: { email: string; password: string; display_name: string; date_of_birth: string; country: string }) =>
  post<{ authenticated: true; user: ApiUser }>("/auth/register/", input);
export const logout = () => post<{ authenticated: false }>("/auth/logout/");
export const getAccount = () => request<AccountSnapshot>("/account/");
export const saveAccountPreference = (input: Partial<AccountSnapshot["preferences"]>) =>
  post<AccountSnapshot>("/account/preferences/", input);

// ---- Catalogue ----
export const getCatalog = () => request<{ songs: CatalogSong[] }>("/listener/catalog/");
export const getTop100 = () => request<{ songs: Top100Song[] }>("/listener/top-100/?period=week");
export const getPopularArtists = () => request<{ artists: PopularArtist[] }>("/listener/popular-artists/?period=week");
export const getStations = () => request<{ stations: StationDto[] }>("/listener/stations/");
export const getPublicPlaylists = () => request<{ playlists: RemotePlaylist[] }>("/library/public-playlists/");
export const getPlaylist = (id: string) => request<{ playlist: RemotePlaylist }>(`/library/playlists/${encodeURIComponent(id)}/`);
export const searchCatalog = (query: string) => request<SearchResponse>(`/listener/search/?q=${encodeURIComponent(query)}`);

// ---- Library (signed in) ----
export const getLibrary = () => request<LibrarySnapshot>("/listener/library/");
export const getMyPlaylists = () => request<{ playlists: RemotePlaylist[] }>("/library/playlists/");
export const followArtist = (id: number, following: boolean) =>
  post<{ following: boolean; followers: number }>(`/listener/artists/${id}/follow/`, { following });
export const sendSongSignal = (songId: string, signal: { action: "play" } | { action: "like"; liked: boolean }) =>
  post<{ recorded: boolean }>(`/listener/songs/${encodeURIComponent(songId)}/signal/`, signal);

// ---- Stream counting ----
export const startStream = (songId: string) =>
  post<{ ticket: string; minimumSeconds: number }>(`/listener/songs/${songId}/stream/start/`, {});
export const recordStream = (songId: string, ticket: string, listenedSeconds: number) =>
  post<{ counted: boolean }>(`/listener/songs/${songId}/stream/`, { ticket, listened_seconds: listenedSeconds });

// ---- Made for the listener ----
export type MixDto = { id: string; key: string; name: string; genre: string; description: string; color: string; trackIds: string[]; artists: string[] };
export const getMixes = () => request<{ mixes: MixDto[] }>("/listener/mixes/");
export const getRecommendedPlaylists = () => request<{ playlists: RemotePlaylist[]; personalized: boolean }>("/listener/recommended-playlists/");

// ---- Podcasts ----
export type PodcastEpisodeDto = { id: string; title: string; description: string; audioId: string | null; duration: number; releaseDate: string; saved?: boolean };
export type PodcastShowDto = {
  id: string; title: string; description: string; category: string; language: string; explicit: boolean;
  coverId: string | null; creatorName: string; episodes: PodcastEpisodeDto[]; following?: boolean;
};
export const getPodcasts = () => request<{ shows: PodcastShowDto[] }>("/listener/podcasts/");
export const followPodcast = (id: string, following: boolean) =>
  post<{ following: boolean }>(`/listener/podcasts/${encodeURIComponent(id)}/follow/`, { following });
export const saveEpisode = (id: string, saved: boolean) =>
  post<{ saved: boolean }>(`/listener/podcast-episodes/${encodeURIComponent(id)}/save/`, { saved });

// ---- Notifications ----
export type NotificationDto = { id: number; kind: "release" | "admin"; title: string; body: string; targetUrl: string; imageId: string | null; createdAt: string; readAt: string | null };
export const getNotifications = () => request<{ notifications: NotificationDto[]; unreadCount: number }>("/listener/notifications/");
export const setNotificationRead = (id: number, read: boolean) =>
  post<{ notification: NotificationDto; unreadCount: number }>(`/listener/notifications/${id}/read/`, { read });
export const markAllNotificationsRead = () => post<{ unreadCount: number }>("/listener/notifications/read-all/", {});

// ---- Friend activity ----
export type SocialUser = { id: number; displayName: string };
export type ActivityItem = { id: string; listener: SocialUser; track: { id: string; title: string; artist: string; imageId: string | null; playedAt: string } };
export type FriendActivity = { activity: ActivityItem[]; following: SocialUser[]; people: (SocialUser & { following: boolean })[] };
export const getFriendActivity = () => request<FriendActivity>("/listener/friend-activity/");
export const followUser = (id: number, following: boolean) => post<{ following: boolean }>(`/listener/users/${id}/follow/`, { following });

// ---- Things the listener does that the backend keeps ----
export const saveAlbum = (id: string, saved: boolean) => post<{ saved: boolean }>(`/library/albums/${encodeURIComponent(id)}/save/`, { saved });
export const recordSearch = (input: { query: string; kind: "query" | "song" | "artist"; targetId?: string }) =>
  post<{ recorded: boolean }>("/listener/searches/", input);
export const recordVideoPlay = (songId: string) => post<{ recorded: boolean }>(`/listener/songs/${encodeURIComponent(songId)}/video-play/`, {});

// ---- Plans (shown on the Premium page; buying one is not done in the app) ----
export type SubscriptionPlan = { id: string; name: string; amount: number; currency: string; period_days: number; period: string; features: string[] };
export const getSubscriptionPlans = () => request<{ plans: SubscriptionPlan[] }>("/billing/plans/");

// ---- The listener's own playlists ----
export const createPlaylist = (input: { client_id: string; name: string; desc: string; kind: string; public: boolean; color: string; track_ids?: string[] }) =>
  post<{ playlist: RemotePlaylist }>("/library/playlists/create/", input);
export const updatePlaylist = (id: string, input: { track_ids?: string[]; name?: string }) =>
  post<{ playlist: RemotePlaylist }>(`/library/playlists/${encodeURIComponent(id)}/update/`, input);
