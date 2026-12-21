import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Cover } from "@/components/scooobi/Cover";
import { FriendActivity } from "@/components/scooobi/FriendActivity";
import { Icon } from "@/components/scooobi/Icon";
import { PressScale } from "@/components/scooobi/PressScale";
import { ShelfRow, type ShelfItem } from "@/components/scooobi/ShelfRow";
import { T } from "@/components/scooobi/T";
import { impact } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { useCatalog, type Track } from "@/lib/scooobi/catalog";
import { compactNumber, pickColor } from "@/lib/scooobi/format";
import { useScreenPadding } from "@/lib/scooobi/insets";
import { useMixes, usePicks } from "@/lib/scooobi/mixes";
import { usePlayer } from "@/lib/scooobi/player";
import { useSession } from "@/lib/scooobi/session";
import { useThemeColors } from "@/lib/theme";

const CHIPS = ["All", "Friend Activity", "Podcasts"] as const;
type Chip = (typeof CHIPS)[number];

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

/** The two header rows from scooobi.com's mobile view: brand, bell and profile, then the chips. */
function Chips({ chip, onChange }: { chip: Chip; onChange: (chip: Chip) => void }) {
  return (
    <View className="flex-row gap-stack px-inset pb-stack pt-item">
      {CHIPS.map((name) => {
        const on = chip === name;
        return (
          <Pressable
            key={name}
            onPress={() => (name === "Podcasts" ? router.navigate("/podcasts") : onChange(name))}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            className={on ? "min-h-[44px] items-center justify-center rounded-full bg-foreground px-inset active:opacity-70" : "min-h-[44px] items-center justify-center rounded-full bg-secondary px-inset active:opacity-70"}
          >
            <T weight="medium" className={on ? "text-[14px] text-background" : "text-[14px]"}>{name}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function HomeScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const pad = useScreenPadding(true);
  const { status, error, tracks, artists, albums, stations, videos, shows, chart, popularArtists, publicPlaylists, load } = useCatalog();
  const recent = usePlayer((s) => s.recent);
  const user = useSession((s) => s.user);
  const unread = useSession((s) => s.unread);
  const mixes = useMixes();
  const picks = usePicks();
  const [chip, setChip] = useState<Chip>("All");
  const [refreshing, setRefreshing] = useState(false);

  const byId = new Map(tracks.map((t) => [t.id, t]));
  const play = (track: Track, list: Track[]) => usePlayer.getState().play(track.id, list.map((t) => t.id));
  const trackItem = (track: Track, list: Track[], extra?: Partial<ShelfItem>): ShelfItem => ({
    id: track.id, title: track.title, sub: track.artist, image: track.cover, color: track.color, onPress: () => play(track, list), ...extra,
  });
  const chartTracks = chart.flatMap((id) => byId.get(id) ?? []).slice(0, 10);
  const newest = [...tracks].sort((a, b) => Date.parse(b.releaseDate || "1970") - Date.parse(a.releaseDate || "1970"));
  const trending = [...tracks].sort((a, b) => b.plays - a.plays).slice(0, 12);
  const popular = (popularArtists.length ? popularArtists.flatMap((id) => artists.find((a) => a.id === id) ?? []) : artists).slice(0, 12);
  const realAlbums = albums.filter((a) => a.kind !== "Single").slice(0, 10);
  const singles = albums.filter((a) => a.kind === "Single").slice(0, 10);
  const recentTracks = recent.flatMap((id) => byId.get(id) ?? []);
  const pickTracks = picks.map((p) => p.track);
  const genres = [...new Set(tracks.map((t) => t.genre).filter(Boolean))].sort();
  const picked = mixes[0];
  const month = Date.now() - 30 * 86400000;

  const header = (
    <View>
      <Chips chip={chip} onChange={setChip} />
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-inset pb-stack" style={{ paddingTop: insets.top + 6 }}>
        <Image source={require("../../assets/scooobi-mark.png")} style={{ width: 40, height: 40 }} contentFit="contain" />
        <Image source={require("../../assets/scooobi-wordmark.png")} style={{ width: 104, height: 30, marginLeft: 6 }} contentFit="contain" accessibilityLabel="Scooobi" />
        <View className="flex-1" />
        <Pressable
          onPress={() => router.push("/notifications")}
          accessibilityRole="button"
          accessibilityLabel={unread ? `Notifications, ${unread} unread` : "Notifications"}
          className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
        >
          <Icon name="bell" size={24} />
          {unread ? <View className="absolute right-[9px] top-[9px] h-[10px] w-[10px] rounded-full border-[2px] border-background bg-primary" /> : undefined}
        </Pressable>
        <Pressable
          onPress={() => router.push(user ? "/account" : "/login")}
          accessibilityRole="button"
          accessibilityLabel={user ? "Your account" : "Log in"}
          className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:opacity-60"
        >
          {user ? (
            <View className="h-[36px] w-[36px] items-center justify-center rounded-full bg-primary">
              <T weight="black" className="text-[16px] text-primary-foreground">{(user.display_name || user.username || "S").charAt(0).toUpperCase()}</T>
            </View>
          ) : (
            <Icon name="person.circle" size={32} />
          )}
        </Pressable>
      </View>

      {chip === "Friend Activity" ? (
        <FriendActivity header={header} bottom={pad.bottom} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ ...readable, paddingBottom: pad.bottom }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={c.foreground}
              onRefresh={() => {
                setRefreshing(true);
                void Promise.all([load(), user ? useSession.getState().refreshLibrary() : undefined]).finally(() => setRefreshing(false));
              }}
            />
          }
        >
          {header}

          {status === "error" ? (
            <View className="mx-inset mt-inset rounded-card bg-card p-inset">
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

          {picked ? (
            <View className="mt-stack px-inset">
              <T weight="black" className="mb-item text-[22px] leading-[28px]">Picked for you</T>
              <PressScale onPress={() => router.push(`/list/mix/${picked.id}`)} accessibilityRole="button" accessibilityLabel={`${picked.name}. ${picked.description}`}>
                <View className="flex-row overflow-hidden rounded-card bg-card">
                  <View>
                    <Cover src={picked.image} color={picked.color} size={136} radius={0} />
                    <LinearGradient colors={["transparent", "rgba(0,0,0,0.75)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 64 }} />
                    <T weight="black" numberOfLines={1} className="absolute bottom-[8px] left-[10px] right-[10px] text-[17px]" style={{ color: picked.color }}>{picked.name}</T>
                  </View>
                  <View className="flex-1 py-item pl-inset pr-item">
                    <T className="text-[13px] text-muted-foreground">Mix · {picked.tracks.length} songs</T>
                    <T weight="bold" numberOfLines={1} className="mt-[2px] text-[17px]">{picked.name}</T>
                    <T numberOfLines={2} className="mt-[2px] text-[13px] leading-[18px] text-muted-foreground">{picked.description}</T>
                    <View className="flex-1" />
                    <View className="flex-row items-center">
                      <Pressable
                        onPress={() => {
                          impact();
                          usePlayer.getState().playList(picked.tracks.map((t) => t.id), true);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Shuffle ${picked.name}`}
                        className="min-h-[44px] min-w-[44px] items-start justify-center active:opacity-60"
                      >
                        <Icon name="shuffle" size={24} color={c.mutedForeground} />
                      </Pressable>
                      <View className="flex-1" />
                      <Pressable
                        onPress={() => {
                          impact();
                          usePlayer.getState().playList(picked.tracks.map((t) => t.id), false);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Play ${picked.name}`}
                        className="h-[44px] w-[44px] items-center justify-center rounded-full bg-foreground active:opacity-80"
                      >
                        <Icon name="play.fill" size={22} color={c.background} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              </PressScale>
            </View>
          ) : undefined}

          <ShelfRow
            kicker={user ? "From what you play and like" : "From what you play on this phone"}
            title="Made for you"
            items={picks.map((p) => trackItem(p.track, pickTracks, { id: `pick-${p.track.id}`, sub: p.reason }))}
          />
          <ShelfRow
            title="Your top mixes"
            size={176}
            items={mixes.slice(picked ? 1 : 0).map((mix) => ({ id: mix.id, title: mix.name, sub: mix.sub, image: mix.image, color: mix.color, label: { text: mix.name, color: mix.color }, onPress: () => router.push(`/list/mix/${mix.id}`) }))}
          />
          <ShelfRow
            kicker="The most-streamed Scooobi releases from the last 7 days"
            title="Scooobi 100"
            items={chartTracks.map((t, i) => trackItem(t, chartTracks, { id: `chart-${t.id}`, badge: `#${i + 1}` }))}
            onShowAll={() => router.push("/list/chart/scooobi-100")}
          />
          <ShelfRow
            kicker="Watch the latest from Scooobi artists"
            title="Music videos"
            items={videos.slice(0, 10).map((v) => ({ id: `video-${v.id}`, title: v.title, sub: v.artist, image: v.cover, color: v.color, video: { duration: v.duration }, onPress: () => router.push(`/video/${v.id}`) }))}
            onShowAll={() => router.navigate("/videos")}
          />
          <ShelfRow
            kicker="Non-stop music from Scooobi artists."
            title="Recommended Stations"
            items={stations.map((s) => ({ id: s.id, title: s.name, sub: s.description, image: s.image, color: s.color, badge: "Radio", onPress: () => router.push(`/list/station/${s.id}`) }))}
          />
          <ShelfRow title="Trending now" kicker="What listeners are playing most" items={trending.map((t) => trackItem(t, trending, { id: `trend-${t.id}`, sub: `${t.artist} · ${compactNumber(t.plays)} plays` }))} />
          <ShelfRow
            kicker="Fresh music from Scooobi artists"
            title="New releases"
            items={newest.slice(0, 12).map((t) => trackItem(t, newest, { id: `new-${t.id}`, badge: Date.parse(t.releaseDate) > month ? "New" : undefined }))}
            onShowAll={() => router.push("/list/new/all")}
          />
          <ShelfRow
            title="Popular artists"
            items={popular.map((a) => ({ id: a.id, title: a.name, sub: a.monthlyListeners ? `${compactNumber(a.monthlyListeners)} monthly listeners` : "Artist", image: a.image, color: a.color, round: true, verified: a.verified, onPress: () => router.push(`/artist/${a.id}`) }))}
          />
          <ShelfRow kicker="Albums listeners are streaming" title="Popular Albums" items={realAlbums.map((a) => ({ id: a.id, title: a.name, sub: `${a.kind} · ${a.artist}`, image: a.image, color: a.color, onPress: () => router.push(`/list/album/${a.id}`) }))} />
          <ShelfRow title="Singles and EPs" items={singles.map((a) => ({ id: a.id, title: a.name, sub: `Single · ${a.artist}`, image: a.image, color: a.color, onPress: () => router.push(`/list/album/${a.id}`) }))} />

          {genres.length ? (
            <View className="mt-group px-inset">
              <T weight="black" className="mb-item text-[22px] leading-[28px]">Browse by genre</T>
              <View className="flex-row flex-wrap gap-item">
                {genres.slice(0, 8).map((genre) => (
                  <View key={genre} style={{ width: "47.8%" }}>
                    <PressScale onPress={() => router.push(`/list/genre/${encodeURIComponent(genre)}`)} accessibilityRole="button" accessibilityLabel={`Browse ${genre}`}>
                      <LinearGradient colors={[pickColor(genre), pickColor(`${genre}x`)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ minHeight: 92, borderRadius: 8, padding: 12, overflow: "hidden" }}>
                        <T weight="black" className="text-[18px]">{genre}</T>
                        <View style={{ position: "absolute", right: -14, bottom: -8, transform: [{ rotate: "24deg" }] }}>
                          <Cover src={tracks.find((t) => t.genre === genre)?.cover} size={64} radius={4} />
                        </View>
                      </LinearGradient>
                    </PressScale>
                  </View>
                ))}
              </View>
            </View>
          ) : undefined}
          {genres.slice(0, 4).map((genre) => {
            const list = tracks.filter((t) => t.genre === genre).sort((a, b) => b.plays - a.plays);
            return list.length > 1 ? (
              <ShelfRow key={genre} kicker="Top songs in" title={genre} items={list.slice(0, 12).map((t) => trackItem(t, list, { id: `${genre}-${t.id}` }))} onShowAll={() => router.push(`/list/genre/${encodeURIComponent(genre)}`)} />
            ) : undefined;
          })}

          <ShelfRow
            kicker="Shows from Scooobi creators"
            title="Podcasts"
            items={shows.slice(0, 10).map((show) => ({ id: show.id, title: show.title, sub: show.creator, image: show.image, color: show.color, badge: "Podcast", onPress: () => router.push(`/podcast/${show.id}`) }))}
            onShowAll={() => router.navigate("/podcasts")}
          />
          <ShelfRow
            kicker="Made by Scooobi listeners"
            title="Public playlists"
            items={publicPlaylists.map((p) => ({ id: p.id, title: p.name, sub: p.owner ? `By ${p.owner}` : "Playlist", image: p.image ?? byId.get(p.trackIds[0])?.cover, color: p.color, onPress: () => router.push(`/list/playlist/${p.id}`) }))}
          />
          <ShelfRow title="Recently played" items={recentTracks.slice(0, 10).map((t) => trackItem(t, recentTracks, { id: `recent-${t.id}` }))} onShowAll={() => router.push("/list/recent/all")} />
        </ScrollView>
      )}
    </View>
  );
}
