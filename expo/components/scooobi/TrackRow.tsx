import { Pressable, View } from "react-native";

import { type Track } from "@/lib/scooobi/catalog";
import { usePlayer } from "@/lib/scooobi/player";
import { useThemeColors } from "@/lib/theme";

import { Cover } from "./Cover";
import { Icon } from "./Icon";
import { T } from "./T";

/** One song in a list: artwork, title, artist, and a button for more actions. The playing song is green. */
export function TrackRow({ track, onPress, rank, showCover = true, sub }: { track: Track; onPress: () => void; rank?: number; showCover?: boolean; /** Replaces the artist line, such as a play count. */ sub?: string }) {
  const c = useThemeColors();
  const active = usePlayer((s) => s.current === track.id);
  const openMenu = () => usePlayer.getState().set({ menuTrack: track.id });
  return (
    <View className="flex-row items-center">
      <Pressable
        onPress={onPress}
        onLongPress={openMenu}
        accessibilityRole="button"
        accessibilityLabel={`Play ${track.title} by ${track.artist}`}
        className="min-h-[60px] flex-1 flex-row items-center gap-item py-stack pl-inset active:opacity-60"
      >
        {rank !== undefined ? (
          <T weight="bold" className="w-[24px] text-center text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{rank}</T>
        ) : undefined}
        {showCover ? <Cover src={track.cover} color={track.color} size={48} radius={4} /> : undefined}
        <View className="flex-1">
          <T weight="medium" numberOfLines={1} className={active ? "text-[16px] text-primary" : "text-[16px]"}>{track.title}</T>
          <View className="mt-[2px] flex-row items-center gap-[6px]">
            {track.explicit ? (
              <View className="rounded-[3px] bg-muted-foreground px-[4px]">
                <T weight="bold" className="text-[10px] text-background">E</T>
              </View>
            ) : undefined}
            <T numberOfLines={1} className="flex-1 text-[13px] text-muted-foreground">{sub ?? track.artist}</T>
          </View>
        </View>
      </Pressable>
      <Pressable
        onPress={openMenu}
        accessibilityRole="button"
        accessibilityLabel={`More for ${track.title}`}
        className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60"
      >
        <Icon name="ellipsis" size={22} color={c.mutedForeground} />
      </Pressable>
    </View>
  );
}
