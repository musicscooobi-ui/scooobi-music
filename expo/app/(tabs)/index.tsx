import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, View } from "react-native";
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import { Cover } from "@/components/scooobi/Cover";
import { Icon } from "@/components/scooobi/Icon";
import { PressScale } from "@/components/scooobi/PressScale";
import { ShelfRow, type ShelfItem } from "@/components/scooobi/ShelfRow";
import { T } from "@/components/scooobi/T";
import { readable } from "@/lib/layout";
import { likedGradient } from "@/lib/scooobi/brand";
import { useCatalog, type Track } from "@/lib/scooobi/catalog";
import { useScreenPadding } from "@/lib/scooobi/insets";
import { usePlayer } from "@/lib/scooobi/player";
import { useSession } from "@/lib/scooobi/session";
import { useThemeColors } from "@/lib/theme";

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

function Skeleton() {
  return (
    <View className="mt-group px-inset">
      <View className="h-[24px] w-[160px] rounded-control bg-muted" />
      <View className="mt-item flex-row gap-item">
        {[0, 1, 2].map((i) => (
          <View key={i}>
            <View className="h-[148px] w-[148px] rounded-control bg-muted" />
            <View className="mt-stack h-[14px] w-[110px] rounded-control bg-muted" />
          </View>
        ))}
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const c = useThemeColors();
  const pad = useScreenPadding(true);
  const { status, error, tracks, artists, albums, stations, chart, popularArtists, publicPlaylists, load } = useCatalog();
  const recent = usePlayer((s) => s.recent);
  const likedCount = usePlayer((s) => s.liked.length);
  const user = useSession((s) => s.user);
  const [refreshing, setRefreshing] = useState(false);
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.value = event.contentOffset.y;
  });
  const glow = useAnimatedStyle(() => ({ opacity: interpolate(scroll.value, [0, 260], [1, 0], "clamp") }));

  const byId = new Map(tracks.map((t) => [t.id, t]));
  const play = (track: Track, list: Track[]) => usePlayer.getState().play(track.id, list.map((t) => t.id));
  const trackItem = (track: Track, list: Track[]): ShelfItem => ({
    id: track.id, title: track.title, sub: track.artist, image: track.cover, color: track.color, onPress: () => play(track, list),
  });
  const chartTracks = chart.flatMap((id) => byId.get(id) ?? []).slice(0, 10);
  const newest = [...tracks].sort((a, b) => Date.parse(b.releaseDate || "1970") - Date.parse(a.releaseDate || "1970"));
  const popular = (popularArtists.length ? popularArtists.flatMap((id) => artists.find((a) => a.id === id) ?? []) : artists).slice(0, 12);
  const realAlbums = albums.filter((a) => a.kind !== "Single").slice(0, 10);
  const recentTracks = recent.flatMap((id) => byId.get(id) ?? []);
  const quick: { id: string; title: string; image?: string; color?: string; liked?: boolean; onPress: () => void }[] = [
    ...(likedCount ? [{ id: "liked", title: "Liked Songs", liked: true, onPress: () => router.push("/list/liked/all") }] : []),
    ...recentTracks.slice(0, likedCount ? 5 : 6).map((t) => ({ id: t.id, title: t.title, image: t.cover, color: t.color, onPress: () => play(t, recentTracks) })),
  ];

  return (
    <View className="flex-1 bg-background">
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, height: 320 }, glow]}>
        <LinearGradient colors={[c.primary, c.background]} style={{ flex: 1, opacity: 0.28 }} />
      </Animated.View>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ ...readable, paddingTop: pad.top + 8, paddingBottom: pad.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={c.foreground}
            onRefresh={() => {
              setRefreshing(true);
              void load().finally(() => setRefreshing(false));
            }}
          />
        }
      >
        <View className="flex-row items-center gap-item px-inset">
          <Image source={require("../../assets/scooobi-mark.png")} style={{ width: 38, height: 38 }} contentFit="contain" accessibilityLabel="Scooobi" />
          <T weight="black" className="flex-1 text-[24px] leading-[30px]">{greeting()}</T>
          <Pressable
            onPress={() => router.push(user ? "/account" : "/login")}
            accessibilityRole="button"
            accessibilityLabel={user ? "Your account" : "Log in"}
            className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:opacity-60"
          >
            {user ? (
              <View className="h-[34px] w-[34px] items-center justify-center rounded-full bg-primary">
                <T weight="black" className="text-[15px] text-primary-foreground">{(user.display_name || user.username || "S").charAt(0).toUpperCase()}</T>
              </View>
            ) : (
              <Icon name="person.circle" size={30} />
            )}
          </Pressable>
        </View>

        {quick.length ? (
          <View className="mt-inset flex-row flex-wrap gap-stack px-inset">
            {quick.map((item) => (
              <View key={item.id} style={{ width: "48.8%" }}>
                <PressScale onPress={item.onPress} haptic accessibilityRole="button" accessibilityLabel={item.title}>
                  <View className="min-h-[56px] flex-row items-center overflow-hidden rounded-[6px] bg-secondary">
                    {item.liked ? (
                      <LinearGradient colors={likedGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 56, height: 56, alignItems: "center", justifyContent: "center" }}>
                        <Icon name="heart.fill" size={24} />
                      </LinearGradient>
                    ) : (
                      <Cover src={item.image} color={item.color} size={56} radius={0} />
                    )}
                    <T weight="bold" numberOfLines={2} className="flex-1 px-stack text-[13px] leading-[16px]">{item.title}</T>
                  </View>
                </PressScale>
              </View>
            ))}
          </View>
        ) : undefined}

        {status === "error" ? (
          <View className="mx-inset mt-group rounded-card bg-card p-inset">
            <T weight="bold" className="text-[17px]">The music could not be loaded</T>
            <T className="mt-inline text-muted-foreground">{error}</T>
            <Pressable onPress={() => void load()} accessibilityRole="button" className="mt-item min-h-[44px] items-center justify-center self-start rounded-full bg-foreground px-margin active:opacity-70">
              <T weight="bold" className="text-background">Try again</T>
            </Pressable>
          </View>
        ) : undefined}
        {status === "loading" ? (
          <>
            <Skeleton />
            <Skeleton />
          </>
        ) : undefined}
        {status === "ready" && !tracks.length ? (
          <View className="items-center px-margin pt-hero">
            <Image source={require("../../assets/scooobi-mark.png")} style={{ width: 72, height: 72 }} contentFit="contain" />
            <T weight="bold" className="mt-inset text-[22px]">No songs available</T>
          </View>
        ) : undefined}

        <ShelfRow
          kicker="The most-streamed releases from the last 7 days"
          title="Scooobi 100"
          items={chartTracks.map((t) => trackItem(t, chartTracks))}
          onShowAll={() => router.push("/list/chart/scooobi-100")}
        />
        <ShelfRow kicker="Albums listeners are streaming" title="Popular Albums" items={realAlbums.map((a) => ({ id: a.id, title: a.name, sub: a.artist, image: a.image, color: a.color, onPress: () => router.push(`/list/album/${a.id}`) }))} />
        <ShelfRow
          kicker="Non-stop music from Scooobi artists"
          title="Recommended Stations"
          items={stations.map((s) => ({ id: s.id, title: s.name, sub: s.description, image: s.image, color: s.color, onPress: () => router.push(`/list/station/${s.id}`) }))}
        />
        <ShelfRow kicker="Fresh music from Scooobi artists" title="New releases" items={newest.slice(0, 12).map((t) => trackItem(t, newest))} onShowAll={() => router.push("/list/new/all")} />
        <ShelfRow title="Popular artists" items={popular.map((a) => ({ id: a.id, title: a.name, sub: "Artist", image: a.image, color: a.color, round: true, onPress: () => router.push(`/artist/${a.id}`) }))} />
        <ShelfRow
          kicker="Made by Scooobi listeners"
          title="Public playlists"
          items={publicPlaylists.map((p) => ({ id: p.id, title: p.name, sub: p.owner ? `By ${p.owner}` : "Playlist", image: p.image ?? byId.get(p.trackIds[0])?.cover, color: p.color, onPress: () => router.push(`/list/playlist/${p.id}`) }))}
        />
        <ShelfRow title="Recents" items={recentTracks.slice(0, 10).map((t) => trackItem(t, recentTracks))} onShowAll={() => router.push("/list/recent/all")} />
      </Animated.ScrollView>
    </View>
  );
}
