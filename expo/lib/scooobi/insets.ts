import { useSegments } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usePlayer } from "./player";

export const MINI_PLAYER_HEIGHT = 60;
/** Height of the bottom bar's row of places, above the home indicator. */
export const TAB_BAR_HEIGHT = 58;

/** Where the bottom of the "now playing" bar sits: above the bottom bar on the main screens, above the home indicator elsewhere. */
export function useMiniPlayerBottom(): number {
  const insets = useSafeAreaInsets();
  const onTabs = useSegments()[0] === "(tabs)";
  // On the main screens the bar rests on the bottom bar, with nothing between them.
  return onTabs ? insets.bottom + TAB_BAR_HEIGHT : insets.bottom + 8;
}

/** Padding for a screen's scroll content, so the first row clears the status bar and the last clears the bars. */
export function useScreenPadding(tab: boolean): { top: number; bottom: number } {
  const insets = useSafeAreaInsets();
  const hasBar = usePlayer((s) => Boolean(s.current));
  const bar = hasBar ? MINI_PLAYER_HEIGHT + 8 : 0;
  // The bottom bar sits under a main screen and takes the home-indicator inset itself.
  return tab ? { top: insets.top, bottom: bar + 24 } : { top: insets.top, bottom: insets.bottom + bar + 24 };
}
