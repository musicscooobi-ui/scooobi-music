import { Image } from "expo-image";
import { View, type DimensionValue } from "react-native";

import { useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

/** Square artwork (or a round artist photo). Without a picture it shows the item's colour and a note. */
export function Cover({ src, color, size, round, radius = 6 }: { src?: string; color?: string; size: DimensionValue; round?: boolean; radius?: number }) {
  const c = useThemeColors();
  const numeric = typeof size === "number" ? size : 120;
  return (
    <View
      style={{ width: size, aspectRatio: 1, borderRadius: round ? 9999 : radius, backgroundColor: color ?? c.muted, overflow: "hidden" }}
      className="items-center justify-center"
    >
      {src ? (
        <Image source={{ uri: src }} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={200} recyclingKey={src} />
      ) : (
        <Icon name={round ? "person.fill" : "music.note"} size={Math.max(18, numeric * 0.4)} color={c.mutedForeground} />
      )}
    </View>
  );
}
