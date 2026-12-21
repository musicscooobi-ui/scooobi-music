import { FlatList, Pressable, View } from "react-native";

import { formatTime } from "@/lib/scooobi/format";

import { Cover } from "./Cover";
import { Icon } from "./Icon";
import { PressScale } from "./PressScale";
import { T } from "./T";
import { Verified } from "./Verified";

export type ShelfItem = {
  id: string; title: string; sub: string; image?: string; color?: string; round?: boolean; onPress: () => void;
  /** A small pill in the top corner of the artwork: "New", "#1", "Radio". */
  badge?: string;
  /** A coloured name strip across the bottom of the artwork, as on a mix. */
  label?: { text: string; color: string };
  verified?: boolean;
  /** A video: the artwork is wide, with its length in the corner. */
  video?: { duration: number };
};

/** A titled row of cards that scrolls sideways, as on the Scooobi home page. `size` is the artwork's width. */
export function ShelfRow({ title, kicker, items, onShowAll, size = 148 }: { title: string; kicker?: string; items: ShelfItem[]; onShowAll?: () => void; size?: number }) {
  if (!items.length) return null;
  return (
    <View className="mt-group">
      <View className="mb-item flex-row items-end px-inset">
        <View className="flex-1">
          {kicker ? <T className="text-[13px] text-muted-foreground">{kicker}</T> : undefined}
          <T weight="black" className="text-[22px] leading-[28px]">{title}</T>
        </View>
        {onShowAll ? (
          <Pressable onPress={onShowAll} accessibilityRole="button" accessibilityLabel={`Show all ${title}`} className="min-h-[44px] min-w-[44px] items-end justify-end active:opacity-60">
            <T weight="bold" className="text-[13px] text-muted-foreground">Show all</T>
          </Pressable>
        ) : undefined}
      </View>
      <FlatList
        horizontal
        data={items}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}
        renderItem={({ item }) => {
          const width = item.video ? Math.round(size * 1.6) : size;
          return (
            <PressScale onPress={item.onPress} accessibilityRole="button" accessibilityLabel={`${item.title}, ${item.sub}`}>
              <View style={{ width }}>
                <View>
                  {item.video ? (
                    <View style={{ width, height: Math.round(width * 0.5625), borderRadius: 8, overflow: "hidden" }} className="items-center justify-center bg-muted">
                      <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} className="items-center justify-center">
                        <Cover src={item.image} color={item.color} size={width} radius={0} />
                      </View>
                      <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-background/70">
                        <Icon name="play.fill" size={22} />
                      </View>
                      <View className="absolute bottom-[6px] right-[6px] rounded-[4px] bg-background/80 px-[6px] py-[2px]">
                        <T weight="bold" className="text-[11px]">{formatTime(item.video.duration)}</T>
                      </View>
                    </View>
                  ) : (
                    <Cover src={item.image} color={item.color} size={size} round={item.round} />
                  )}
                  {item.badge ? (
                    <View className="absolute left-[8px] top-[8px] rounded-full bg-background/80 px-[8px] py-[3px]">
                      <T weight="bold" className="text-[11px]">{item.badge}</T>
                    </View>
                  ) : undefined}
                  {item.label ? (
                    <View className="absolute bottom-[10px] left-0 right-0 flex-row">
                      <View style={{ width: 6, backgroundColor: item.label.color }} />
                      <View style={{ backgroundColor: item.label.color, marginLeft: 4, maxWidth: size - 18 }} className="px-[8px] py-[3px]">
                        <T weight="black" numberOfLines={1} className="text-[13px] text-background">{item.label.text}</T>
                      </View>
                    </View>
                  ) : undefined}
                </View>
                <View className={item.round ? "mt-stack flex-row items-center justify-center gap-inline" : "mt-stack flex-row items-center gap-inline"}>
                  <T weight="bold" numberOfLines={1} className="shrink text-[14px]">{item.title}</T>
                  {item.verified ? <Verified size={14} /> : undefined}
                </View>
                <T numberOfLines={2} className={item.round ? "mt-[2px] text-center text-[13px] text-muted-foreground" : "mt-[2px] text-[13px] text-muted-foreground"}>{item.sub}</T>
              </View>
            </PressScale>
          );
        }}
      />
    </View>
  );
}
