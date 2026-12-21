import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { impact, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { likedGradient } from "@/lib/scooobi/brand";
import { type Track } from "@/lib/scooobi/catalog";
import { formatTotal } from "@/lib/scooobi/format";
import { useScreenPadding } from "@/lib/scooobi/insets";
import { usePlayer } from "@/lib/scooobi/player";
import { useThemeColors } from "@/lib/theme";

import { Cover } from "./Cover";
import { Icon } from "./Icon";
import { T } from "./T";
import { TrackRow } from "./TrackRow";

const COVER = 232;

type Props = {
  title: string;
  kind: string;
  detail?: string;
  color: string;
  image?: string;
  round?: boolean;
  liked?: boolean;
  tracks: Track[];
  ranked?: boolean;
  loading?: boolean;
  empty: string;
  /** Extra control beside the play button, such as Follow. */
  action?: ReactNode;
  footer?: ReactNode;
};

/**
 * An album, playlist, station, chart or artist: the artwork leads, shrinks away as the list scrolls,
 * and the title settles into the bar at the top. Play and shuffle start the whole list.
 */
export function CollectionScreen({ title, kind, detail, color, image, round, liked, tracks, ranked, loading, empty, action, footer }: Props) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const pad = useScreenPadding(false);
  const ids = tracks.map((t) => t.id);
  const playingHere = usePlayer((s) => s.playing && ids.includes(s.current));
  const shuffle = usePlayer((s) => s.shuffle);
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scroll.value = event.contentOffset.y;
  });
  const coverStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scroll.value, [0, COVER], [1, 0], "clamp"),
    transform: [{ scale: interpolate(scroll.value, [-160, 0, COVER], [1.35, 1, 0.62], "clamp") }, { translateY: interpolate(scroll.value, [0, COVER], [0, 40], "clamp") }],
  }));
  const barStyle = useAnimatedStyle(() => ({ opacity: interpolate(scroll.value, [COVER - 40, COVER + 40], [0, 1], "clamp") }));
  const total = tracks.reduce((sum, t) => sum + t.duration, 0);
  const start = () => {
    impact();
    const player = usePlayer.getState();
    if (ids.includes(player.current)) player.toggle();
    else player.playList(ids, player.shuffle);
  };

  return (
    <View className="flex-1 bg-background">
      <Animated.FlatList
        data={tracks}
        keyExtractor={(track) => track.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ ...readable, paddingBottom: pad.bottom }}
        ListHeaderComponent={
          <View>
            <LinearGradient colors={[color, c.background]} style={{ position: "absolute", left: 0, right: 0, top: -400, height: 400 + insets.top + COVER + 150, opacity: 0.85 }} />
            <View className="items-center" style={{ paddingTop: insets.top + 52 }}>
              <Animated.View style={coverStyle}>
                {liked ? (
                  <LinearGradient colors={likedGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: COVER, height: COVER, borderRadius: 8, alignItems: "center", justifyContent: "center" }}>
                    <Icon name="heart.fill" size={96} />
                  </LinearGradient>
                ) : (
                  <Cover src={image} color={color} size={COVER} round={round} radius={8} />
                )}
              </Animated.View>
            </View>
            <View className="px-inset pt-margin">
              <T weight="black" className="text-[28px] leading-[34px]">{title}</T>
              <T className="mt-inline text-[13px] text-muted-foreground">{kind}</T>
              {detail ? <T className="mt-stack text-[14px] leading-[20px] text-muted-foreground">{detail}</T> : undefined}
              {tracks.length ? (
                <T className="mt-stack text-[13px] text-muted-foreground">
                  {tracks.length} {tracks.length === 1 ? "song" : "songs"}, {formatTotal(total)}
                </T>
              ) : undefined}
              <View className="mt-stack min-h-[60px] flex-row items-center gap-stack">
                {action}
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
                  accessibilityLabel={playingHere ? "Pause" : `Play ${title}`}
                  className={tracks.length ? "h-[56px] w-[56px] items-center justify-center rounded-full bg-primary active:opacity-80" : "h-[56px] w-[56px] items-center justify-center rounded-full bg-secondary"}
                >
                  <Icon name={playingHere ? "pause.fill" : "play.fill"} size={30} color={tracks.length ? c.primaryForeground : c.mutedForeground} />
                </Pressable>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View className="gap-item px-inset pt-stack">
              {[0, 1, 2, 3].map((i) => (
                <View key={i} className="flex-row items-center gap-item">
                  <View className="h-[48px] w-[48px] rounded-[4px] bg-muted" />
                  <View className="flex-1 gap-stack">
                    <View className="h-[14px] w-[60%] rounded-control bg-muted" />
                    <View className="h-[12px] w-[35%] rounded-control bg-muted" />
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <T className="px-inset pt-inset text-muted-foreground">{empty}</T>
          )
        }
        ListFooterComponent={footer ? <View>{footer}</View> : undefined}
        renderItem={({ item, index }) => (
          <TrackRow track={item} rank={ranked ? index + 1 : undefined} onPress={() => usePlayer.getState().play(item.id, ids)} />
        )}
      />
      <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, top: 0, paddingTop: insets.top }}>
        <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: c.card }, barStyle]} />
        <View className="min-h-[48px] flex-row items-center">
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" className="min-h-[48px] min-w-[52px] items-center justify-center active:opacity-60">
            <Icon name="chevron.left" size={26} />
          </Pressable>
          <Animated.View style={[{ flex: 1 }, barStyle]}>
            <T weight="bold" numberOfLines={1} className="pr-[52px] text-center text-[16px]">{title}</T>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}
