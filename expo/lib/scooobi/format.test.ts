import { expect, test } from "bun:test";

import { canWatchVideos, splashRemaining, formatPrice, isPremium, sleepDue, formatTime, isOldEnough, parseBirthDate, pickNext, recommend, songIdOf, trackIdOf } from "./format";

test("time reads as minutes and padded seconds", () => {
  expect(formatTime(134)).toBe("2:14");
  expect(formatTime(5)).toBe("0:05");
  expect(formatTime(Number.NaN)).toBe("0:00");
});

test("track ids map to backend song ids and back", () => {
  const uuid = "1139678e-2927-4b4f-9700-1daa869b9885";
  expect(songIdOf(`b_${uuid}`)).toBe(uuid);
  expect(trackIdOf(uuid)).toBe(`b_${uuid}`);
  expect(songIdOf("t0")).toBeUndefined();
});

test("queued songs play before the rest of the list", () => {
  const next = pickNext({ current: "a", queue: ["q"], sequence: ["a", "b"], sequenceIndex: 0, pool: ["a", "b", "c"], shuffle: false });
  expect(next).toEqual({ id: "q", queue: [], sequenceIndex: 0 });
});

test("a list plays in order, then continues with the catalogue", () => {
  const base = { queue: [], sequence: ["a", "b"], pool: ["a", "b", "c"], shuffle: false };
  expect(pickNext({ ...base, current: "a", sequenceIndex: 0 }).id).toBe("b");
  expect(pickNext({ ...base, current: "b", sequenceIndex: 1 })).toEqual({ id: "c", queue: [], sequenceIndex: -1 });
});

test("shuffle never repeats the song that just played", () => {
  const next = pickNext({ current: "a", queue: [], sequence: ["a", "b", "c"], sequenceIndex: 0, pool: [], shuffle: true, random: () => 0 });
  expect(next.id).toBe("b");
});

const songs = [
  { id: "a1", artistId: "a", genre: "Dancehall", plays: 10 },
  { id: "a2", artistId: "a", genre: "Dancehall", plays: 5 },
  { id: "b1", artistId: "b", genre: "Dancehall", plays: 900 },
  { id: "c1", artistId: "c", genre: "Gospel", plays: 5000 },
];

test("a listener with no history gets no personal picks", () => {
  expect(recommend({ tracks: songs, recent: [], liked: [] })).toEqual([]);
});

test("picks follow the artists and genres the listener plays, never an unrelated genre", () => {
  const picks = recommend({ tracks: songs, recent: ["a1"], liked: [] });
  expect(picks).toEqual([{ id: "a2", reason: "artist" }, { id: "b1", reason: "genre" }]);
});

test("a liked song pulls its artist to the front", () => {
  const picks = recommend({ tracks: songs, recent: ["a1"], liked: ["b1"] });
  expect(picks[0].id).toBe("b1");
});

test("birth dates are read as day/month/year and impossible dates are refused", () => {
  expect(parseBirthDate("7/3/2001")).toBe("2001-03-07");
  expect(parseBirthDate("31/02/2001")).toBeNull();
  expect(parseBirthDate("2001-03-07")).toBeNull();
});

test("sign-up needs a listener aged 13 or over", () => {
  const today = new Date(2026, 11, 21);
  expect(isOldEnough("2013-12-21", today)).toBe(true);
  expect(isOldEnough("2013-12-22", today)).toBe(false);
});

test("videos need a running plan that includes video", () => {
  const now = Date.parse("2026-12-21T00:00:00Z");
  expect(canWatchVideos(null, now)).toBe(false);
  expect(canWatchVideos({ plan: "Scooobi Free", plan_expires_at: null, entitlements: { videos: true } }, now)).toBe(false);
  expect(canWatchVideos({ plan: "Premium", plan_expires_at: "2027-01-01T00:00:00Z", entitlements: { videos: true } }, now)).toBe(true);
  expect(canWatchVideos({ plan: "Premium", plan_expires_at: "2026-12-01T00:00:00Z", entitlements: { videos: true } }, now)).toBe(false);
  expect(canWatchVideos({ plan: "Premium", plan_expires_at: null, entitlements: { videos: false } }, now)).toBe(false);
});

test("the Premium button hides only for a running paid plan", () => {
  const now = Date.parse("2026-12-24T00:00:00Z");
  expect(isPremium(null, now)).toBe(false);
  expect(isPremium({ plan: "Scooobi Free", plan_expires_at: null }, now)).toBe(false);
  expect(isPremium({ plan: "Premium Individual", plan_expires_at: "2027-02-01T00:00:00Z" }, now)).toBe(true);
  expect(isPremium({ plan: "Premium Individual", plan_expires_at: "2026-12-01T00:00:00Z" }, now)).toBe(false);
});

test("plan prices are shown with their currency", () => {
  expect(formatPrice(9900, "UGX")).toBe("UGX 9,900");
});

test("the sleep timer stops the music once its time has come", () => {
  expect(sleepDue(null, 1000)).toBe(false);
  expect(sleepDue(2000, 1000)).toBe(false);
  expect(sleepDue(1000, 1000)).toBe(true);
});

test("the launch screen stays for at least three seconds", () => {
  expect(splashRemaining(1000, 1000)).toBe(3000);
  expect(splashRemaining(1000, 2200)).toBe(1800);
  expect(splashRemaining(1000, 4000)).toBe(0);
  expect(splashRemaining(1000, 9000)).toBe(0);
});
