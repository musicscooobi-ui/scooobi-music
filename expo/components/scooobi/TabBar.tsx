import type { BottomTabBarProps } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tick } from "@/lib/haptics";
import { TAB_BAR_HEIGHT } from "@/lib/scooobi/insets";
import { TABS } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";
import { useToastClearance } from "@/lib/toast-clearance";

import { T } from "./T";

/** The bottom bar from scooobi.com's mobile view: black, edge to edge, five places, the current one in white. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  useToastClearance(TAB_BAR_HEIGHT);
  return (
    <View accessibilityRole="tablist" className="flex-row border-t-hairline border-border bg-background" style={{ paddingBottom: insets.bottom }}>
      {state.routes.map((route, index) => {
        const tab = TABS.find((item) => item.name === route.name);
        if (!tab) return null;
        const focused = state.index === index;
        const color = focused ? c.foreground : c.mutedForeground;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.title}
            onPress={() => {
              const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (focused || event.defaultPrevented) return;
              tick();
              navigateToTab(route.key);
            }}
            className="flex-1 items-center justify-center gap-[3px] active:opacity-60"
            style={{ minHeight: TAB_BAR_HEIGHT }}
          >
            <SymbolView name={{ ios: focused ? tab.sf.selected : tab.sf.default, android: tab.md, web: tab.md }} size={24} tintColor={color} />
            <T weight={focused ? "bold" : "medium"} numberOfLines={1} className="text-[11px]" style={{ color }}>{tab.title}</T>
          </Pressable>
        );
      })}
    </View>
  );
}
