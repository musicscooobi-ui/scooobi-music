import type { SFSymbol } from "expo-symbols";
import { Pressable, View } from "react-native";

import { useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { T } from "./T";

/** What a list shows before it has anything: an icon, a line on what will appear, and one action. */
export function Empty({ icon, title, body, action, onAction }: { icon: SFSymbol; title: string; body: string; action?: string; onAction?: () => void }) {
  const c = useThemeColors();
  return (
    <View className="items-center px-margin pt-pause">
      <View className="h-[88px] w-[88px] items-center justify-center rounded-full bg-card">
        <Icon name={icon} size={40} color={c.primary} />
      </View>
      <T weight="black" className="mt-inset text-center text-[22px] leading-[28px]">{title}</T>
      <T className="mt-stack text-center leading-[21px] text-muted-foreground">{body}</T>
      {action && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" className="mt-margin min-h-[48px] items-center justify-center rounded-full bg-foreground px-group active:opacity-70">
          <T weight="bold" className="text-background">{action}</T>
        </Pressable>
      ) : undefined}
    </View>
  );
}
