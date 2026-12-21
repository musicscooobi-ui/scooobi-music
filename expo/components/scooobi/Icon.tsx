import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { SymbolView } from "expo-symbols";
import type { ColorValue } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

// Symbols the shared table has no Android or web match for.
const extra: Partial<Record<string, AndroidSymbol>> = {
  "checkmark.seal.fill": "verified",
  "text.badge.plus": "playlist_add",
  "text.line.first.and.arrowtriangle.forward": "playlist_play",
  "dot.radiowaves.left.and.right": "radio",
  "heart.slash": "heart_minus",
  "opticaldisc": "album",
  "music.mic": "artist",
  film: "movie",
  "antenna.radiowaves.left.and.right": "podcasts",
  circle: "radio_button_unchecked",
};

export function Icon({ name, size = 24, color }: { name: SFSymbol; size?: number; color?: ColorValue }) {
  const c = useThemeColors();
  return <SymbolView {...symbolProps(name, { android: extra[name] })} size={size} tintColor={color ?? c.foreground} />;
}
