import { requireOptionalNativeModule } from "expo";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { FlatList, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Cover } from "@/components/scooobi/Cover";
import { Empty } from "@/components/scooobi/Empty";
import { Icon } from "@/components/scooobi/Icon";
import { T } from "@/components/scooobi/T";
import { readable } from "@/lib/layout";
import { recordVideoPlay } from "@/lib/scooobi/api";
import { useCatalog } from "@/lib/scooobi/catalog";
import { canWatchVideos, formatTime } from "@/lib/scooobi/format";
import { useScreenPadding } from "@/lib/scooobi/insets";
import { usePlayer } from "@/lib/scooobi/player";
import { useSession } from "@/lib/scooobi/session";

type ExpoVideo = typeof import("expo-video");
// A phone build made before video was added has no video module; loading it there would close the app.
const videoAvailable = Platform.OS === "web" || requireOptionalNativeModule("ExpoVideo") != null;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const video: ExpoVideo | null = videoAvailable ? (require("expo-video") as ExpoVideo) : null;

function Stage({ lib, src }: { lib: ExpoVideo; src: string }) {
  const player = lib.useVideoPlayer(src, (created) => created.play());
  const { VideoView } = lib;
  return <VideoView player={player} style={{ width: "100%", aspectRatio: 16 / 9, backgroundColor: "black" }} nativeControls fullscreenOptions={{ enable: true }} contentFit="contain" />;
}

/** One music video: it plays at the top, with more videos to watch next underneath. */
export default function VideoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const pad = useScreenPadding(false);
  const videos = useCatalog((s) => s.videos);
  const loading = useCatalog((s) => s.status === "loading");
  const user = useSession((s) => s.user);
  const allowed = useSession((s) => canWatchVideos(s.account));
  const item = videos.find((v) => v.id === id);
  const canPlay = Boolean(item && allowed && video);

  useEffect(() => {
    if (!canPlay || !id) return;
    // The song stops for the video, and the backend hears about the play.
    usePlayer.getState().set({ playing: false });
    void recordVideoPlay(id).catch(() => undefined);
  }, [canPlay, id]);

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={videos.filter((v) => v.id !== id)}
        keyExtractor={(v) => v.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ ...readable, paddingTop: insets.top, paddingBottom: pad.bottom }}
        ListHeaderComponent={
          <View>
            <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" className="min-h-[48px] min-w-[52px] items-center justify-center self-start active:opacity-60">
              <Icon name="chevron.left" size={26} />
            </Pressable>
            {!item ? (
              loading ? <View className="w-full bg-muted" style={{ aspectRatio: 16 / 9 }} /> : <Empty icon="film" title="Video not found" body="This video is no longer on Scooobi." action="Go back" onAction={() => router.back()} />
            ) : canPlay && video ? (
              <Stage key={item.id} lib={video} src={item.src} />
            ) : (
              <View className="w-full items-center justify-center bg-card px-margin" style={{ aspectRatio: 16 / 9 }}>
                <Icon name="lock" size={32} />
                <T weight="bold" className="mt-stack text-center text-[16px]">{!video ? "Update Scooobi to watch videos" : user ? "Videos are not part of your plan" : "Log in to watch videos"}</T>
                <T className="mt-inline text-center text-[13px] text-muted-foreground">
                  {!video ? "This version of the app cannot play video." : "Music videos play on Scooobi plans that include video."}
                </T>
                {video && !user ? (
                  <Pressable onPress={() => router.push("/login")} accessibilityRole="button" className="mt-item min-h-[44px] items-center justify-center rounded-full bg-primary px-group active:opacity-80">
                    <T weight="bold" className="text-primary-foreground">Log in</T>
                  </Pressable>
                ) : undefined}
              </View>
            )}
            {item ? (
              <View className="px-inset pt-inset">
                <T weight="black" className="text-[22px] leading-[28px]">{item.title}</T>
                <Pressable onPress={() => router.push(`/artist/${item.artistId}`)} accessibilityRole="button" className="min-h-[44px] justify-center self-start active:opacity-60">
                  <T weight="medium" className="text-muted-foreground">{item.artist} · Music video</T>
                </Pressable>
              </View>
            ) : undefined}
            {videos.length > 1 ? <T weight="black" className="px-inset pb-stack pt-inset text-[20px]">More videos</T> : undefined}
          </View>
        }
        renderItem={({ item: other }) => (
          <Pressable onPress={() => router.replace(`/video/${other.id}`)} accessibilityRole="button" accessibilityLabel={`Watch ${other.title} by ${other.artist}`} className="min-h-[76px] flex-row items-center gap-item px-inset py-stack active:opacity-60">
            <View className="overflow-hidden rounded-[6px]" style={{ width: 112, height: 63 }}>
              <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} className="justify-center">
                <Cover src={other.cover} color={other.color} size={112} radius={0} />
              </View>
            </View>
            <View className="flex-1">
              <T weight="bold" numberOfLines={2} className="text-[15px]">{other.title}</T>
              <T numberOfLines={1} className="text-[13px] text-muted-foreground">{other.artist} · {formatTime(other.duration)}</T>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}
