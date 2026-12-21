import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { Cover } from "@/components/scooobi/Cover";
import { Empty } from "@/components/scooobi/Empty";
import { Icon } from "@/components/scooobi/Icon";
import { T } from "@/components/scooobi/T";
import { readable } from "@/lib/layout";
import { useCatalog } from "@/lib/scooobi/catalog";
import { useScreenPadding } from "@/lib/scooobi/insets";
import { useSession } from "@/lib/scooobi/session";
import { useThemeColors } from "@/lib/theme";

export default function PodcastsScreen() {
  const c = useThemeColors();
  const pad = useScreenPadding(true);
  const shows = useCatalog((s) => s.shows);
  const loading = useCatalog((s) => s.status === "loading");
  const followed = useSession((s) => s.followedShows);
  const sorted = [...shows].sort((a, b) => Number(followed.includes(b.id)) - Number(followed.includes(a.id)));
  return (
    <FlatList
      className="flex-1 bg-background"
      data={sorted}
      keyExtractor={(show) => show.id}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ ...readable, paddingTop: pad.top + 8, paddingBottom: pad.bottom }}
      ListHeaderComponent={
        <View className="px-inset pb-item">
          <T weight="black" className="text-[28px] leading-[34px]">Podcasts</T>
          <T className="mt-inline text-muted-foreground">Shows and conversations from Scooobi creators.</T>
        </View>
      }
      ListEmptyComponent={
        loading ? (
          <View className="gap-item px-inset">
            {[0, 1, 2].map((i) => (
              <View key={i} className="flex-row items-center gap-item">
                <View className="h-[84px] w-[84px] rounded-control bg-muted" />
                <View className="flex-1 gap-stack">
                  <View className="h-[14px] w-[60%] rounded-control bg-muted" />
                  <View className="h-[12px] w-[40%] rounded-control bg-muted" />
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Empty icon="mic" title="No podcasts yet" body="Shows appear here as soon as Scooobi creators publish them." action="Refresh" onAction={() => void useCatalog.getState().load()} />
        )
      }
      renderItem={({ item }) => (
        <Pressable onPress={() => router.push(`/podcast/${item.id}`)} accessibilityRole="button" accessibilityLabel={`${item.title} by ${item.creator}`} className="min-h-[100px] flex-row items-center gap-item px-inset py-stack active:opacity-60">
          <Cover src={item.image} color={item.color} size={84} radius={8} />
          <View className="flex-1">
            <T weight="bold" numberOfLines={2} className="text-[16px]">{item.title}</T>
            <T numberOfLines={1} className="mt-[2px] text-[13px] text-muted-foreground">{item.creator}</T>
            <T numberOfLines={1} className="mt-[2px] text-[12px] text-muted-foreground">
              {followed.includes(item.id) ? "Following · " : ""}{item.category || "Podcast"} · {item.episodeIds.length} {item.episodeIds.length === 1 ? "episode" : "episodes"}
            </T>
          </View>
          <Icon name="chevron.right" size={18} color={c.mutedForeground} />
        </Pressable>
      )}
    />
  );
}
