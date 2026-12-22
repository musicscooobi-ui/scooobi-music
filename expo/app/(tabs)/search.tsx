import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";

import { Cover } from "@/components/scooobi/Cover";
import { Icon } from "@/components/scooobi/Icon";
import { PressScale } from "@/components/scooobi/PressScale";
import { T } from "@/components/scooobi/T";
import { TrackRow } from "@/components/scooobi/TrackRow";
import { Verified } from "@/components/scooobi/Verified";
import { songIdOf } from "@/lib/scooobi/format";
import { useSession } from "@/lib/scooobi/session";
import { readable } from "@/lib/layout";
import { recordSearch, searchCatalog } from "@/lib/scooobi/api";
import { useCatalog, type Artist, type Track } from "@/lib/scooobi/catalog";
import { pickColor, trackIdOf } from "@/lib/scooobi/format";
import { useScreenPadding } from "@/lib/scooobi/insets";
import { usePlayer } from "@/lib/scooobi/player";
import { useThemeColors } from "@/lib/theme";

type Row = { key: string; kind: "artist"; artist: Artist } | { key: string; kind: "track"; track: Track } | { key: string; kind: "genre"; pair: string[] };

export default function SearchScreen() {
  const c = useThemeColors();
  const pad = useScreenPadding(true);
  const tracks = useCatalog((s) => s.tracks);
  const artists = useCatalog((s) => s.artists);
  const [query, setQuery] = useState("");
  const [remote, setRemote] = useState<{ query: string; songs: string[]; artists: string[] } | null>(null);
  const q = query.trim().toLowerCase();

  useEffect(() => {
    if (q.length < 2) return;
    let active = true;
    const timer = setTimeout(() => {
      searchCatalog(q)
        .then((result) => {
          if (active) setRemote({ query: q, songs: result.songs.map((s) => trackIdOf(s.id)), artists: result.artists.map((a) => a.routeId) });
        })
        // Without a connection the results come from the songs already on this phone.
        .catch(() => undefined);
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [q]);

  const rows = useMemo<Row[]>(() => {
    if (!q) {
      const genres = [...new Set(tracks.map((t) => t.genre).filter(Boolean))].sort();
      const pairs: Row[] = [];
      for (let i = 0; i < genres.length; i += 2) pairs.push({ key: `g-${genres[i]}`, kind: "genre", pair: genres.slice(i, i + 2) });
      return pairs;
    }
    const fromServer = remote?.query === q ? remote : null;
    const matchedArtists = fromServer ? fromServer.artists.flatMap((id) => artists.find((a) => a.id === id) ?? []) : artists.filter((a) => a.name.toLowerCase().includes(q));
    const matchedTracks = fromServer
      ? fromServer.songs.flatMap((id) => tracks.find((t) => t.id === id) ?? [])
      : tracks.filter((t) => `${t.title} ${t.artist} ${t.album} ${t.genre}`.toLowerCase().includes(q));
    return [
      ...matchedArtists.map((artist): Row => ({ key: artist.id, kind: "artist", artist })),
      ...matchedTracks.map((track): Row => ({ key: track.id, kind: "track", track })),
    ];
  }, [q, remote, tracks, artists]);
  // A signed-in listener's searches are kept by the backend, as on the site.
  const remember = (kind: "song" | "artist", targetId?: string) => {
    if (useSession.getState().user && q) void recordSearch({ query: q, kind, targetId }).catch(() => undefined);
  };
  const resultTracks = rows.flatMap((row) => (row.kind === "track" ? row.track.id : []));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        className="flex-1 bg-background"
        data={rows}
        keyExtractor={(row) => row.key}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ ...readable, paddingTop: pad.top + 8, paddingBottom: pad.bottom }}
        ListHeaderComponent={
          <View className="px-inset pb-item">
            <T weight="black" className="text-[28px] leading-[34px]">Search</T>
            <View className="mt-item min-h-[48px] flex-row items-center gap-stack rounded-control bg-foreground px-item">
              <Icon name="magnifyingglass" size={22} color={c.background} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="What do you want to listen to?"
                placeholderTextColor={c.border}
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
                accessibilityLabel="Search songs and artists"
                className="min-h-[48px] flex-1 font-inter-medium text-[16px] text-background"
              />
              {query ? (
                <Pressable onPress={() => setQuery("")} accessibilityRole="button" accessibilityLabel="Clear search" className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
                  <Icon name="xmark" size={18} color={c.background} />
                </Pressable>
              ) : undefined}
            </View>
            {!q && rows.length ? <T weight="bold" className="mt-group text-[17px]">Browse all</T> : undefined}
          </View>
        }
        ListEmptyComponent={
          q ? (
            <View className="items-center px-margin pt-pause">
              <T weight="bold" className="text-center text-[18px]">No results for “{query.trim()}”</T>
              <T className="mt-stack text-center text-muted-foreground">Check the spelling, or try a song title or an artist name.</T>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          if (item.kind === "genre") {
            return (
              <View className="mb-item flex-row gap-item px-inset">
                {item.pair.map((genre) => (
                  <View key={genre} className="flex-1">
                    <PressScale onPress={() => router.push(`/list/genre/${encodeURIComponent(genre)}`)} accessibilityRole="button" accessibilityLabel={`Browse ${genre}`}>
                      <LinearGradient colors={[pickColor(genre), pickColor(`${genre}x`)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ minHeight: 96, borderRadius: 8, padding: 12 }}>
                        <T weight="black" className="text-[18px]">{genre}</T>
                      </LinearGradient>
                    </PressScale>
                  </View>
                ))}
                {item.pair.length === 1 ? <View className="flex-1" /> : undefined}
              </View>
            );
          }
          if (item.kind === "artist") {
            return (
              <Pressable onPress={() => { remember("artist", String(item.artist.creatorId)); router.push(`/artist/${item.artist.id}`); }} accessibilityRole="button" className="min-h-[60px] flex-row items-center gap-item px-inset py-stack active:opacity-60">
                <Cover src={item.artist.image} color={item.artist.color} size={48} round />
                <View className="flex-1">
                  <View className="flex-row items-center gap-inline">
                    <T weight="medium" numberOfLines={1} className="shrink text-[16px]">{item.artist.name}</T>
                    {item.artist.verified ? <Verified size={15} /> : undefined}
                  </View>
                  <T className="text-[13px] text-muted-foreground">Artist</T>
                </View>
                <Icon name="chevron.right" size={18} color={c.mutedForeground} />
              </Pressable>
            );
          }
          return <TrackRow track={item.track} onPress={() => { remember("song", songIdOf(item.track.id)); usePlayer.getState().play(item.track.id, resultTracks); }} />;
        }}
      />
    </KeyboardAvoidingView>
  );
}
