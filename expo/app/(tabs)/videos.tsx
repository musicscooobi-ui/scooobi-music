import { router } from "expo-router";
import { FlatList, View } from "react-native";

import { Cover } from "@/components/scooobi/Cover";
import { Empty } from "@/components/scooobi/Empty";
import { Icon } from "@/components/scooobi/Icon";
import { PressScale } from "@/components/scooobi/PressScale";
import { T } from "@/components/scooobi/T";
import { readable } from "@/lib/layout";
import { useCatalog } from "@/lib/scooobi/catalog";
import { formatTime } from "@/lib/scooobi/format";
import { useScreenPadding } from "@/lib/scooobi/insets";

export default function VideosScreen() {
  const pad = useScreenPadding(true);
  const videos = useCatalog((s) => s.videos);
  const loading = useCatalog((s) => s.status === "loading");
  return (
    <FlatList
      className="flex-1 bg-background"
      data={videos}
      keyExtractor={(video) => video.id}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ ...readable, paddingTop: pad.top + 8, paddingBottom: pad.bottom }}
      ListHeaderComponent={
        <View className="px-inset pb-item">
          <T weight="black" className="text-[28px] leading-[34px]">Videos</T>
          <T className="mt-inline text-muted-foreground">Music videos from Scooobi artists.</T>
        </View>
      }
      ListEmptyComponent={
        loading ? (
          <View className="gap-inset px-inset">
            {[0, 1].map((i) => (
              <View key={i}>
                <View className="w-full rounded-control bg-muted" style={{ aspectRatio: 16 / 9 }} />
                <View className="mt-stack h-[14px] w-[60%] rounded-control bg-muted" />
              </View>
            ))}
          </View>
        ) : (
          <Empty icon="film" title="No videos yet" body="Music videos appear here as soon as Scooobi artists publish them." action="Refresh" onAction={() => void useCatalog.getState().load()} />
        )
      }
      renderItem={({ item }) => (
        <View className="px-inset pb-margin">
          <PressScale onPress={() => router.push(`/video/${item.id}`)} accessibilityRole="button" accessibilityLabel={`Watch ${item.title} by ${item.artist}`}>
            <View>
              <View className="w-full items-center justify-center overflow-hidden rounded-card bg-muted" style={{ aspectRatio: 16 / 9 }}>
                <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} className="justify-center">
                  <Cover src={item.cover} color={item.color} size="100%" radius={0} />
                </View>
                <View className="h-[56px] w-[56px] items-center justify-center rounded-full bg-background/70">
                  <Icon name="play.fill" size={28} />
                </View>
                <View className="absolute bottom-[8px] right-[8px] rounded-[4px] bg-background/80 px-[6px] py-[2px]">
                  <T weight="bold" className="text-[12px]">{formatTime(item.duration)}</T>
                </View>
              </View>
              <T weight="bold" numberOfLines={1} className="mt-stack text-[16px]">{item.title}</T>
              <T numberOfLines={1} className="text-[13px] text-muted-foreground">{item.artist} · Music video</T>
            </View>
          </PressScale>
        </View>
      )}
    />
  );
}
