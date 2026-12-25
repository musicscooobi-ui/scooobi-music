import { useWindowDimensions, type ViewStyle } from "react-native";

/** The widest a browsing page grows on a tablet, in points. */
export const PAGE_WIDTH = 1120;

/**
 * Sizes for one screen on a phone or a tablet: browsing pages grow to `PAGE_WIDTH` with larger cards and wider
 * margins on a tablet, while forms and the player keep a centred column.
 */
export function useScreen() {
  const { width, height } = useWindowDimensions();
  const tablet = width >= 700;
  const page: ViewStyle = { width: "100%", maxWidth: PAGE_WIDTH, alignSelf: "center" };
  const column: ViewStyle = { width: "100%", maxWidth: tablet ? 620 : 640, alignSelf: "center" };
  return { width: Math.min(width, PAGE_WIDTH), height, tablet, page, column, margin: tablet ? 28 : 16, card: tablet ? 184 : 148, wideCard: tablet ? 220 : 176 };
}
