import { expect, test } from "bun:test";

import { formatTime, pickNext, songIdOf, trackIdOf } from "./format";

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
