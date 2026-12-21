import { useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

/** The badge a verified artist carries beside their name. */
export function Verified({ size = 16 }: { size?: number }) {
  const c = useThemeColors();
  return <Icon name="checkmark.seal.fill" size={size} color={c.primary} />;
}
