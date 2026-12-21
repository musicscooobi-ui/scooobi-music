import { useSegments } from "expo-router";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";

import { usePlayer } from "./player";

export const MINI_PLAYER_HEIGHT = 60;

/** Where the bottom of the "now playing" bar sits: above the tab bar on the tab screens, above the home indicator elsewhere. */
export function useMiniPlayerBottom(): number {
  const insets = useSafeAreaInsets();
  const webClearance = useTabBarClearance();
  const onTabs = useSegments()[0] === "(tabs)";
  if (!onTabs) return insets.bottom + 8;
  if (Platform.OS === "web") return webClearance - 8;
  return insets.bottom + (Platform.OS === "ios" ? 60 : 88);
}

/** Padding for a screen's scroll content, so the first row clears the status bar and the last clears the bars. */
export function useScreenPadding(tab: boolean): { top: number; bottom: number } {
  const insets = useSafeAreaInsets();
  const webClearance = useTabBarClearance();
  const hasBar = usePlayer((s) => Boolean(s.current));
  const bar = hasBar ? MINI_PLAYER_HEIGHT + 16 : 0;
  if (!tab) return { top: insets.top, bottom: insets.bottom + bar + 24 };
  // iOS tab screens are inset by the system; Android and the browser view are not.
  if (Platform.OS === "ios") return { top: 0, bottom: bar + 16 };
  return { top: insets.top, bottom: (Platform.OS === "web" ? webClearance : 0) + bar + 16 };
}
