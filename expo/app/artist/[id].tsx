import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import type { SFSymbol } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Modal, Pressable, Share, View, useWindowDimensions } from "react-native";
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Cover } from "@/components/scooobi/Cover";
import { Empty } from "@/components/scooobi/Empty";
import { Icon } from "@/components/scooobi/Icon";
import { PressScale } from "@/components/scooobi/PressScale";
import { ShelfRow } from "@/components/scooobi/ShelfRow";
import { T } from "@/components/scooobi/T";
import { TrackRow } from "@/components/scooobi/TrackRow";
import { Verified } from "@/components/scooobi/Verified";
import { useToast } from "@/components/ui/Toast";
import { impact, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { ApiError, followArtist } from "@/lib/scooobi/api";
import { SITE_URL } from "@/lib/scooobi/brand";
import { useCatalog } from "@/lib/scooobi/catalog";
import { compactNumber } from "@/lib/scooobi/format";
import { useScreenPadding } from "@/lib/scooobi/insets";
import { usePlayer } from "@/lib/scooobi/player";
import { useSession } from "@/lib/scooobi/session";
import { useThemeColors } from "@/lib/theme";

const HERO = 380;

/** An artist: the photo and name lead, then follow, shuffle and play, the popular songs, releases, videos, radio and the story. */
export default function ArtistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const pad = useScreenPadding(false);
  const toast = useToast();
  const { width } = useWindowDimensions();
  const catalog = useCatalog();
  const artist = catalog.artists.find((a) => a.id === id);
  const user = useSession((s) => s.user);
  const shuffle = usePlayer((s) => s.shuffle);
  const [showAll, setShowAll] = useState(false);
  const [menu, setMenu] = useState(false);
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.value = event.contentOffset.y;
  });
  const heroStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(scroll.value, [-200, 0], [1.5, 1], "clamp") }, { translateY: interpolate(scroll.value, [0, HERO], [0, HERO * 0.35], "clamp") }],
    opacity: interpolate(scroll.value, [0, HERO - 80], [1, 0.25], "clamp"),
  }));
  const barStyle = useAnimatedStyle(() => ({ opacity: interpolate(scroll.value, [HERO - 140, HERO - 70], [0, 1], "clamp") }));

  const tracks = artist ? catalog.tracks.filter((t) => t.creatorId === artist.creatorId).sort((a, b) => b.plays - a.plays) : [];
  const ids = tracks.map((t) => t.id);
  const playingHere = usePlayer((s) => s.playing && ids.includes(s.current));

  if (!artist) {
    const loading = catalog.status === "loading";
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" className="min-h-[48px] min-w-[52px] items-center justify-center self-start active:opacity-60">
          <Icon name="chevron.left" size={26} />
        </Pressable>
        {loading ? (
          <View className="gap-item px-inset">
            <View className="h-[220px] rounded-card bg-muted" />
            <View className="h-[28px] w-[60%] rounded-control bg-muted" />
          </View>
        ) : (
          <Empty icon="person.2" title="Artist not found" body="This artist is no longer on Scooobi." action="Go back" onAction={() => router.back()} />
        )}
      </View>
    );
  }

  const albums = catalog.albums.filter((a) => a.artistId === artist.id).sort((a, b) => Date.parse(b.releaseDate || "1970") - Date.parse(a.releaseDate || "1970"));
  const latest = albums[0];
  const videos = catalog.videos.filter((v) => v.creatorId === artist.creatorId);
  const station = catalog.stations.find((s) => s.creatorId === artist.creatorId);
  const others = catalog.artists.filter((a) => a.id !== artist.id).slice(0, 12);
  const featured = catalog.publicPlaylists.filter((p) => p.trackIds.some((trackId) => ids.includes(trackId)));
  const totalPlays = tracks.reduce((sum, t) => sum + t.plays, 0);
  const shown = showAll ? tracks : tracks.slice(0, 5);
  const photo = artist.banner ?? artist.image;

  const toggleFollow = () => {
    if (!user) {
      router.push("/login");
      return;
    }
    tick();
    const next = !artist.isFollowing;
    // Shown at once; put back if the backend refuses.
    useCatalog.getState().setFollowing(artist.creatorId, next);
    followArtist(artist.creatorId, next)
      .then((result) => useCatalog.getState().setFollowing(artist.creatorId, result.following, result.followers))
      .catch((error: unknown) => {
        useCatalog.getState().setFollowing(artist.creatorId, !next);
        toast.show({ message: error instanceof ApiError ? error.message : "Could not update. Try again." });
      });
  };
  const start = () => {
    impact();
    const player = usePlayer.getState();
    if (ids.includes(player.current)) player.toggle();
    else player.playList(ids, player.shuffle);
  };
  const actions: { icon: SFSymbol; label: string; run: () => void }[] = [
    { icon: "square.and.arrow.up", label: "Share", run: () => void Share.share({ message: `Listen to ${artist.name} on Scooobi: ${SITE_URL}/artist/${artist.id}` }).catch(() => undefined) },
    { icon: artist.isFollowing ? "xmark" : "plus", label: artist.isFollowing ? "Stop following" : "Follow", run: toggleFollow },
    ...(station ? [{ icon: "dot.radiowaves.left.and.right" as SFSymbol, label: "Go to artist radio", run: () => router.push(`/list/station/${station.id}`) }] : []),
    { icon: "shuffle", label: "Shuffle play", run: () => usePlayer.getState().playList(ids, true) },
    {
      icon: "text.badge.plus",
      label: "Add all songs to queue",
      run: () => {
        ids.forEach((trackId) => usePlayer.getState().addToQueue(trackId));
        toast.show({ message: "Added to queue" });
      },
    },
    { icon: "globe", label: "Open on scooobi.com", run: () => void WebBrowser.openBrowserAsync(`${SITE_URL}/artist/${artist.id}`) },
  ];

  return (
    <View className="flex-1 bg-background">
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, height: HERO, backgroundColor: artist.color }, heroStyle]}>
        {photo ? <Image source={{ uri: photo }} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={200} /> : undefined}
      </Animated.View>
      <Animated.FlatList
        data={shown}
        keyExtractor={(track) => track.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: pad.bottom }}
        ListHeaderComponent={
          <View>
            <View style={{ height: HERO, justifyContent: "flex-end" }}>
              <LinearGradient colors={["transparent", "rgba(0,0,0,0.55)", c.background]} locations={[0, 0.6, 1]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: HERO * 0.7 }} />
              <View style={readable} className="px-inset pb-item">
                <T weight="black" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.6} className="text-[44px] leading-[50px]">{artist.name}</T>
                {artist.verified ? (
                  <View className="mt-inline flex-row items-center gap-[6px]">
                    <Verified size={20} />
                    <T weight="bold" className="text-[14px]">Verified artist</T>
                  </View>
                ) : undefined}
              </View>
            </View>
            <View className="bg-background">
              <View style={readable}>
                <T className="px-inset text-[14px] text-muted-foreground">
                  {compactNumber(artist.monthlyListeners)} monthly listeners · {compactNumber(artist.followers)} {artist.followers === 1 ? "follower" : "followers"}
                </T>
                <View className="mt-stack min-h-[60px] flex-row items-center gap-item px-inset">
                  {latest ? (
                    <Pressable onPress={() => router.push(`/list/album/${latest.id}`)} accessibilityRole="button" accessibilityLabel={`Latest release: ${latest.name}`} className="min-h-[48px] justify-center active:opacity-60">
                      <View className="rounded-[6px] border-[2px] border-foreground/40">
                        <Cover src={latest.image} color={latest.color} size={36} radius={4} />
                      </View>
                    </Pressable>
                  ) : undefined}
                  <Pressable
                    onPress={toggleFollow}
                    accessibilityRole="button"
                    accessibilityState={{ selected: artist.isFollowing }}
                    className="min-h-[44px] min-w-[96px] items-center justify-center rounded-full border-hairline border-foreground/70 px-inset active:opacity-60"
                  >
                    <T weight="bold" className="text-[14px]">{artist.isFollowing ? "Following" : "Follow"}</T>
                  </Pressable>
                  <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel={`More for ${artist.name}`} className="min-h-[48px] min-w-[44px] items-center justify-center active:opacity-60">
                    <Icon name="ellipsis" size={24} color={c.mutedForeground} />
                  </Pressable>
                  <View className="flex-1" />
                  <Pressable
                    onPress={() => {
                      tick();
                      usePlayer.getState().set({ shuffle: !shuffle });
                    }}
                    disabled={!tracks.length}
                    accessibilityRole="button"
                    accessibilityState={{ selected: shuffle }}
                    accessibilityLabel="Shuffle"
                    className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60"
                  >
                    <Icon name="shuffle" size={26} color={shuffle ? c.primary : c.mutedForeground} />
                  </Pressable>
                  <Pressable
                    onPress={start}
                    disabled={!tracks.length}
                    accessibilityRole="button"
                    accessibilityLabel={playingHere ? "Pause" : `Play ${artist.name}`}
                    className={tracks.length ? "h-[56px] w-[56px] items-center justify-center rounded-full bg-primary active:opacity-80" : "h-[56px] w-[56px] items-center justify-center rounded-full bg-secondary"}
                  >
                    <Icon name={playingHere ? "pause.fill" : "play.fill"} size={30} color={tracks.length ? c.primaryForeground : c.mutedForeground} />
                  </Pressable>
                </View>
                {latest ? (
                  <Pressable onPress={() => router.push(`/list/album/${latest.id}`)} accessibilityRole="button" className="mx-inset mt-stack min-h-[72px] flex-row items-center gap-item rounded-card bg-card p-stack active:opacity-70">
                    <Cover src={latest.image} color={latest.color} size={56} radius={6} />
                    <View className="flex-1">
                      <T weight="bold" className="text-[11px] uppercase tracking-[1px] text-primary">Latest release</T>
                      <T weight="bold" numberOfLines={1} className="text-[15px]">{latest.name}</T>
                      <T numberOfLines={1} className="text-[13px] text-muted-foreground">{latest.kind}{latest.releaseDate ? ` · ${latest.releaseDate.slice(0, 4)}` : ""}</T>
                    </View>
                    <Icon name="chevron.right" size={18} color={c.mutedForeground} />
                  </Pressable>
                ) : undefined}
                <T weight="black" className="px-inset pb-inline pt-margin text-[22px]">Popular</T>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View className="bg-background">
            <T className="px-inset pt-stack text-muted-foreground">This artist has no songs yet.</T>
          </View>
        }
        renderItem={({ item, index }) => (
          <View className="bg-background">
            <View style={readable}>
              <TrackRow track={item} rank={index + 1} sub={`${item.plays.toLocaleString()} ${item.plays === 1 ? "play" : "plays"}`} onPress={() => usePlayer.getState().play(item.id, ids)} />
            </View>
          </View>
        )}
        ListFooterComponent={
          <View className="bg-background">
            <View style={readable}>
              {tracks.length > 5 ? (
                <Pressable onPress={() => setShowAll((value) => !value)} accessibilityRole="button" className="mx-inset mt-stack min-h-[44px] items-center justify-center self-center rounded-full border-hairline border-foreground/50 px-margin active:opacity-60">
                  <T weight="bold" className="text-[13px]">{showAll ? "Show less" : `See all ${tracks.length} songs`}</T>
                </Pressable>
              ) : undefined}
              <ShelfRow
                title="Releases"
                items={albums.map((a) => ({ id: a.id, title: a.name, sub: `${a.kind}${a.releaseDate ? ` · ${a.releaseDate.slice(0, 4)}` : ""}`, image: a.image, color: a.color, badge: a.id === latest?.id ? "Latest" : undefined, onPress: () => router.push(`/list/album/${a.id}`) }))}
              />
              <ShelfRow
                title="Music videos"
                items={videos.map((v) => ({ id: v.id, title: v.title, sub: "Music video", image: v.cover, color: v.color, video: { duration: v.duration }, onPress: () => router.push(`/video/${v.id}`) }))}
              />
              {station ? (
                <View className="mt-group px-inset">
                  <T weight="black" className="mb-item text-[22px] leading-[28px]">Artist radio</T>
                  <PressScale onPress={() => router.push(`/list/station/${station.id}`)} accessibilityRole="button" accessibilityLabel={`${station.name}. ${station.description}`}>
                    <View className="flex-row items-center gap-item overflow-hidden rounded-card bg-card">
                      <Cover src={station.image} color={station.color} size={96} radius={0} />
                      <View className="flex-1 py-stack">
                        <T className="text-[13px] text-muted-foreground">Radio · {station.trackIds.length} songs</T>
                        <T weight="bold" numberOfLines={1} className="text-[17px]">{station.name}</T>
                        <T numberOfLines={2} className="text-[13px] text-muted-foreground">{station.description}</T>
                      </View>
                      <View className="mr-item h-[44px] w-[44px] items-center justify-center rounded-full bg-foreground">
                        <Icon name="dot.radiowaves.left.and.right" size={22} color={c.background} />
                      </View>
                    </View>
                  </PressScale>
                </View>
              ) : undefined}
              <ShelfRow
                title="Featured on"
                items={featured.map((p) => ({ id: p.id, title: p.name, sub: p.owner ? `By ${p.owner}` : "Playlist", image: p.image ?? tracks[0]?.cover, color: p.color, onPress: () => router.push(`/list/playlist/${p.id}`) }))}
              />
              <View className="mt-group px-inset">
                <T weight="black" className="mb-item text-[22px] leading-[28px]">About</T>
                <View className="overflow-hidden rounded-card bg-card">
                  <View style={{ height: Math.min(260, (Math.min(width, 640) - 32) * 0.6), backgroundColor: artist.color }}>
                    {artist.image ?? photo ? <Image source={{ uri: artist.image ?? photo }} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : undefined}
                    <LinearGradient colors={["transparent", "rgba(0,0,0,0.8)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 110 }} />
                    <View className="absolute bottom-[12px] left-[14px] right-[14px] flex-row items-center gap-[6px]">
                      {artist.verified ? <Verified size={18} /> : undefined}
                      <T weight="bold" numberOfLines={1} className="flex-1 text-[15px]">{artist.verified ? "Verified artist" : "Artist"}</T>
                    </View>
                  </View>
                  <View className="p-inset">
                    <View className="flex-row gap-group">
                      {[
                        { value: compactNumber(artist.monthlyListeners), label: "Monthly listeners" },
                        { value: compactNumber(artist.followers), label: "Followers" },
                        { value: compactNumber(totalPlays), label: "Plays" },
                      ].map((stat) => (
                        <View key={stat.label}>
                          <T weight="black" className="text-[20px] leading-[26px]">{stat.value}</T>
                          <T className="text-[12px] text-muted-foreground">{stat.label}</T>
                        </View>
                      ))}
                    </View>
                    <T className="mt-item leading-[21px] text-muted-foreground">
                      {artist.bio || `${artist.name} has ${tracks.length} ${tracks.length === 1 ? "song" : "songs"}${albums.length ? ` and ${albums.length} ${albums.length === 1 ? "release" : "releases"}` : ""} on Scooobi.`}
                    </T>
                    {artist.links.length ? (
                      <View className="mt-item flex-row flex-wrap gap-stack">
                        {artist.links.map((link) => (
                          <Pressable key={link.label} onPress={() => void WebBrowser.openBrowserAsync(link.url)} accessibilityRole="link" className="min-h-[44px] flex-row items-center gap-[6px] rounded-full bg-secondary px-inset active:opacity-60">
                            <Icon name="link" size={16} />
                            <T weight="medium" className="text-[13px]">{link.label}</T>
                          </Pressable>
                        ))}
                      </View>
                    ) : undefined}
                  </View>
                </View>
              </View>
              <ShelfRow
                title="Fans also like"
                items={others.map((a) => ({ id: a.id, title: a.name, sub: "Artist", image: a.image, color: a.color, round: true, verified: a.verified, onPress: () => router.push(`/artist/${a.id}`) }))}
              />
            </View>
          </View>
        }
      />
      <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, top: 0, paddingTop: insets.top }}>
        <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: c.card }, barStyle]} />
        <View className="min-h-[52px] flex-row items-center px-stack">
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" className="h-[44px] w-[44px] items-center justify-center rounded-full bg-background/50 active:opacity-60">
            <Icon name="chevron.left" size={24} />
          </Pressable>
          <Animated.View style={[{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }, barStyle]}>
            <T weight="bold" numberOfLines={1} className="shrink text-[16px]">{artist.name}</T>
            {artist.verified ? <Verified size={15} /> : undefined}
          </Animated.View>
          <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel="Artist options" className="h-[44px] w-[44px] items-center justify-center rounded-full bg-background/50 active:opacity-60">
            <Icon name="ellipsis" size={22} />
          </Pressable>
        </View>
      </View>
      {menu ? (
        <Modal transparent animationType="slide" visible onRequestClose={() => setMenu(false)}>
          <Pressable onPress={() => setMenu(false)} accessibilityLabel="Close" className="flex-1 bg-background/60" />
          <View className="rounded-t-hero bg-card px-inset pt-inset" style={{ paddingBottom: insets.bottom + 12 }}>
            <View className="mb-item flex-row items-center gap-item border-b-hairline border-border pb-item">
              <Cover src={artist.image} color={artist.color} size={52} round />
              <T weight="bold" numberOfLines={1} className="shrink text-[17px]">{artist.name}</T>
              {artist.verified ? <Verified /> : undefined}
            </View>
            {actions.map((action) => (
              <Pressable
                key={action.label}
                onPress={() => {
                  setMenu(false);
                  action.run();
                }}
                accessibilityRole="button"
                className="min-h-[52px] flex-row items-center gap-inset active:opacity-60"
              >
                <Icon name={action.icon} size={24} color={c.mutedForeground} />
                <T weight="medium" className="flex-1 text-[16px]">{action.label}</T>
              </Pressable>
            ))}
          </View>
        </Modal>
      ) : undefined}
    </View>
  );
}
