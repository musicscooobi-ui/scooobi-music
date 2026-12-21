import { FlatList, Pressable, View } from "react-native";

import { Cover } from "./Cover";
import { PressScale } from "./PressScale";
import { T } from "./T";

export type ShelfItem = { id: string; title: string; sub: string; image?: string; color?: string; round?: boolean; onPress: () => void };

const CARD = 148;

/** A titled row of cards that scrolls sideways, as on the Scooobi home page. */
export function ShelfRow({ title, kicker, items, onShowAll }: { title: string; kicker?: string; items: ShelfItem[]; onShowAll?: () => void }) {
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
        renderItem={({ item }) => (
          <PressScale onPress={item.onPress} accessibilityRole="button" accessibilityLabel={`${item.title}, ${item.sub}`}>
            <View style={{ width: CARD }}>
              <Cover src={item.image} color={item.color} size={CARD} round={item.round} />
              <T weight="bold" numberOfLines={1} className={item.round ? "mt-stack text-center text-[14px]" : "mt-stack text-[14px]"}>{item.title}</T>
              <T numberOfLines={2} className={item.round ? "mt-[2px] text-center text-[13px] text-muted-foreground" : "mt-[2px] text-[13px] text-muted-foreground"}>{item.sub}</T>
            </View>
          </PressScale>
        )}
      />
    </View>
  );
}
