import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import { palette } from "./theme";

// The app's places, defined once, in the order of scooobi.com's mobile bar: the bottom bar maps over this list.
export const TABS: { name: string; title: string; sf: { default: SFSymbol; selected: SFSymbol }; md: AndroidSymbol }[] = [
  { name: "index", title: "Home", sf: { default: "house", selected: "house.fill" }, md: "home" },
  { name: "search", title: "Search", sf: { default: "magnifyingglass", selected: "magnifyingglass" }, md: "search" },
  { name: "library", title: "Your Library", sf: { default: "books.vertical", selected: "books.vertical.fill" }, md: "library_music" },
  { name: "videos", title: "Videos", sf: { default: "film", selected: "film.fill" }, md: "movie" },
  { name: "podcasts", title: "Podcasts", sf: { default: "antenna.radiowaves.left.and.right", selected: "antenna.radiowaves.left.and.right" }, md: "podcasts" },
];
export const accent = palette.dark.foreground;
export const accentTint = palette.dark.secondary;
