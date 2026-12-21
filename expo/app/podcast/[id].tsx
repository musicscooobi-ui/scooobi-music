import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Cover } from "@/components/scooobi/Cover";
import { Empty } from "@/components/scooobi/Empty";
import { Icon } from "@/components/scooobi/Icon";
import { T } from "@/components/scooobi/T";
import { useToast } from "@/components/ui/Toast";
import { impact, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { useCatalog } from "@/lib/scooobi/catalog";
import { formatTotal } from "@/lib/scooobi/format";
import { useScreenPadding } from "@/lib/scooobi/insets";
import { usePlayer } from "@/lib/scooobi/player";
import { useSession } from "@/lib/scooobi/session";
import { useThemeColors } from "@/lib/theme";

/** One podcast show: follow it, play an episode, save an episode for later. */
export default function PodcastScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const pad = useScreenPadding(false);
  const toast = useToast();
  const show = useCatalog((s) => s.shows.find((item) => item.id === id));
  const all = useCatalog((s) => s.episodes);
  const loading = useCatalog((s) => s.status === "loading");
  const user = useSession((s) => s.user);
  const following = useSession((s) => (id ? s.followedShows.includes(id) : false));
  const saved = useSession((s) => s.savedEpisodes);
  const current = usePlayer((s) => s.current);
  const playing = usePlayer((s) => s.playing);
  const episodes = all.filter((episode) => episode.showId === id);
  const ids = episodes.map((episode) => episode.id);
  const keep = (list: "followedShows" | "savedEpisodes", key: string, on: boolean, done: string) => {
    if (!user) return router.push("/login");
    tick();
    void useSession.getState().keep(list, key, on).then((failure) => toast.show({ message: failure ?? done }));
  };
  const back = (
    <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" className="min-h-[48px] min-w-[52px] items-center justify-center self-start active:opacity-60" style={{ marginTop: insets.top }}>
      <Icon name="chevron.left" size={26} />
    </Pressable>
  );
  if (!show) {
    return (
      <View className="flex-1 bg-background">
        {back}
        {loading ? undefined : <Empty icon="mic" title="Show not found" body="This podcast is no longer on Scooobi." action="Go back" onAction={() => router.back()} />}
      </View>
    );
  }
  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={episodes}
        keyExtractor={(episode) => episode.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ ...readable, paddingBottom: pad.bottom }}
        ListHeaderComponent={
          <View>
            <LinearGradient colors={[show.color, c.background]} style={{ position: "absolute", left: 0, right: 0, top: -400, height: 760, opacity: 0.85 }} />
            {back}
            <View className="flex-row items-center gap-inset px-inset">
              <Cover src={show.image} color={show.color} size={132} radius={10} />
              <View className="flex-1">
                <T weight="black" numberOfLines={3} className="text-[24px] leading-[29px]">{show.title}</T>
                <T numberOfLines={1} className="mt-inline text-muted-foreground">{show.creator}</T>
                <T numberOfLines={1} className="mt-inline text-[13px] text-muted-foreground">{show.category || "Podcast"} · {episodes.length} {episodes.length === 1 ? "episode" : "episodes"}</T>
              </View>
            </View>
            <View className="mt-inset flex-row items-center gap-stack px-inset">
              <Pressable
                onPress={() => keep("followedShows", show.id, !following, following ? "Unfollowed" : `Following ${show.title}`)}
                accessibilityRole="button"
                accessibilityState={{ selected: following }}
                className="min-h-[44px] items-center justify-center rounded-full border-hairline border-foreground/60 px-margin active:opacity-60"
              >
                <T weight="bold" className="text-[14px]">{following ? "Following" : "Follow"}</T>
              </Pressable>
              <View className="flex-1" />
              <Pressable
                onPress={() => {
                  impact();
                  const player = usePlayer.getState();
                  if (ids.includes(player.current)) player.toggle();
                  else if (ids.length) player.play(ids[0], ids);
                }}
                disabled={!ids.length}
                accessibilityRole="button"
                accessibilityLabel={playing && ids.includes(current) ? "Pause" : "Play latest episode"}
                className={ids.length ? "h-[56px] w-[56px] items-center justify-center rounded-full bg-primary active:opacity-80" : "h-[56px] w-[56px] items-center justify-center rounded-full bg-secondary"}
              >
                <Icon name={playing && ids.includes(current) ? "pause.fill" : "play.fill"} size={30} color={ids.length ? c.primaryForeground : c.mutedForeground} />
              </Pressable>
            </View>
            {show.description ? <T className="px-inset pt-inset leading-[21px] text-muted-foreground">{show.description}</T> : undefined}
            <T weight="black" className="px-inset pb-stack pt-group text-[20px]">All episodes</T>
          </View>
        }
        ListEmptyComponent={<T className="px-inset text-muted-foreground">This show has no episodes yet.</T>}
        renderItem={({ item }) => {
          const episodeId = item.id.slice(2);
          const isSaved = saved.includes(episodeId);
          const active = current === item.id;
          return (
            <View className="flex-row items-center border-b-hairline border-border">
              <Pressable onPress={() => usePlayer.getState().play(item.id, ids)} accessibilityRole="button" accessibilityLabel={`Play ${item.title}`} className="min-h-[72px] flex-1 justify-center py-item pl-inset active:opacity-60">
                <T weight="bold" numberOfLines={2} className={active ? "text-[16px] text-primary" : "text-[16px]"}>{item.title}</T>
                <T className="mt-inline text-[13px] text-muted-foreground">
                  {item.releaseDate ? `${new Date(item.releaseDate).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })} · ` : ""}{formatTotal(item.duration)}
                </T>
              </Pressable>
              <Pressable
                onPress={() => keep("savedEpisodes", episodeId, !isSaved, isSaved ? "Removed from saved episodes" : "Episode saved")}
                accessibilityRole="button"
                accessibilityLabel={isSaved ? "Remove from saved episodes" : "Save episode"}
                className="min-h-[48px] min-w-[48px] items-center justify-center active:opacity-60"
              >
                <Icon name={isSaved ? "bookmark.fill" : "bookmark"} size={22} color={isSaved ? c.primary : c.mutedForeground} />
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}
