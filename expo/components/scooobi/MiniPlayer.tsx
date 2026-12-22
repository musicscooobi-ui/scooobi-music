import { router, useSegments } from "expo-router";
import { Pressable, View } from "react-native";

import { tick } from "@/lib/haptics";
import { findTrack, useCatalog } from "@/lib/scooobi/catalog";
import { MINI_PLAYER_HEIGHT, useMiniPlayerBottom } from "@/lib/scooobi/insets";
import { usePlayer } from "@/lib/scooobi/player";
import { useThemeColors } from "@/lib/theme";
import { useToast } from "@/components/ui/Toast";

import { Cover } from "./Cover";
import { Icon } from "./Icon";
import { T } from "./T";

/** The bar that stays in reach while a song is loaded: artwork, title, like, play or pause, and a thin progress line. */
export function MiniPlayer() {
  const c = useThemeColors();
  const toast = useToast();
  const bottom = useMiniPlayerBottom();
  const segment = useSegments()[0];
  const current = usePlayer((s) => s.current);
  const playing = usePlayer((s) => s.playing);
  const liked = usePlayer((s) => s.liked.includes(s.current));
  const progress = usePlayer((s) => (s.duration > 0 ? Math.min(1, s.position / s.duration) : 0));
  const track = useCatalog((s) => findTrack(s, current));
  if (!track || segment === "player" || segment === "login" || segment === "signup" || segment === "video") return null;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 8, right: 8, bottom }}>
      <View style={{ backgroundColor: track.color, minHeight: MINI_PLAYER_HEIGHT, borderRadius: 10, overflow: "hidden" }}>
        <View className="flex-row items-center">
          <Pressable
            onPress={() => router.push("/player")}
            accessibilityRole="button"
            accessibilityLabel={`Now playing ${track.title} by ${track.artist}. Open player`}
            className="min-h-[58px] flex-1 flex-row items-center gap-item pl-stack active:opacity-70"
          >
            <Cover src={track.cover} color={c.muted} size={42} radius={6} />
            <View className="flex-1">
              <T weight="bold" numberOfLines={1} className="text-[14px]">{track.title}</T>
              <T numberOfLines={1} className="text-[12px] text-foreground/80">{track.artist}</T>
            </View>
          </Pressable>
          <Pressable
            onPress={() => {
              tick();
              const on = usePlayer.getState().toggleLike(track.id);
              toast.show({ message: on ? "Added to Liked Songs" : "Removed from Liked Songs" });
            }}
            accessibilityRole="button"
            accessibilityLabel={liked ? "Remove from Liked Songs" : "Add to Liked Songs"}
            className="min-h-[48px] min-w-[44px] items-center justify-center active:opacity-60"
          >
            <Icon name={liked ? "heart.fill" : "heart"} size={22} color={liked ? c.primary : c.foreground} />
          </Pressable>
          <Pressable
            onPress={() => {
              tick();
              usePlayer.getState().toggle();
            }}
            accessibilityRole="button"
            accessibilityLabel={playing ? "Pause" : "Play"}
            className="mr-inline min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60"
          >
            <Icon name={playing ? "pause.fill" : "play.fill"} size={28} />
          </Pressable>
        </View>
        <View className="mx-stack h-[2px] rounded-full bg-foreground/25">
          <View className="h-[2px] rounded-full bg-foreground" style={{ width: `${progress * 100}%` }} />
        </View>
      </View>
    </View>
  );
}
