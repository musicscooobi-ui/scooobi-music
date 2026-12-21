import { router } from "expo-router";
import { useCallback, useEffect, useState, type ReactElement } from "react";
import { FlatList, Pressable, View } from "react-native";

import { useToast } from "@/components/ui/Toast";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { ApiError, followUser, getFriendActivity, type FriendActivity as Feed } from "@/lib/scooobi/api";
import { mediaUrl } from "@/lib/scooobi/api";
import { timeAgo, trackIdOf } from "@/lib/scooobi/format";
import { usePlayer } from "@/lib/scooobi/player";
import { useSession } from "@/lib/scooobi/session";

import { Cover } from "./Cover";
import { Empty } from "./Empty";
import { T } from "./T";

type Row = { key: string; kind: "activity"; item: Feed["activity"][number] } | { key: string; kind: "heading" } | { key: string; kind: "person"; person: Feed["people"][number] };

/** What the listeners you follow are playing, and people you can follow, straight from the backend. */
export function FriendActivity({ header, bottom }: { header: ReactElement; bottom: number }) {
  const toast = useToast();
  const user = useSession((s) => s.user);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    getFriendActivity()
      .then(setFeed)
      .catch((cause: unknown) => setError(cause instanceof ApiError ? cause.message : "Friend activity could not be loaded."));
  }, []);
  useEffect(() => {
    if (user) load();
  }, [user, load]);
  const follow = (person: Feed["people"][number]) => {
    tick();
    const next = !person.following;
    const apply = (following: boolean) => setFeed((f) => (f ? { ...f, people: f.people.map((p) => (p.id === person.id ? { ...p, following } : p)) } : f));
    apply(next);
    followUser(person.id, next)
      .then((result) => apply(result.following))
      .catch((cause: unknown) => {
        apply(!next);
        toast.show({ message: cause instanceof ApiError ? cause.message : "Could not update. Try again." });
      });
  };
  const rows: Row[] = feed
    ? [
        ...feed.activity.map((item): Row => ({ key: `a-${item.id}`, kind: "activity", item })),
        ...(feed.people.length ? [{ key: "heading", kind: "heading" } as Row] : []),
        ...feed.people.map((person): Row => ({ key: `p-${person.id}`, kind: "person", person })),
      ]
    : [];
  return (
    <FlatList
      data={rows}
      keyExtractor={(row) => row.key}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ ...readable, paddingBottom: bottom }}
      ListHeaderComponent={header}
      ListEmptyComponent={
        !user ? (
          <Empty icon="person.2" title="See what friends play" body="Log in to follow other listeners and see the songs they are playing." action="Log in" onAction={() => router.push("/login")} />
        ) : error ? (
          <Empty icon="person.2" title="Friend activity is unavailable" body={error} action="Try again" onAction={load} />
        ) : feed ? (
          <Empty icon="person.2" title="No activity yet" body="When listeners you follow play music, their songs appear here." action="Refresh" onAction={load} />
        ) : (
          <View className="gap-item px-inset pt-inset">
            {[0, 1, 2, 3].map((i) => (
              <View key={i} className="flex-row items-center gap-item">
                <View className="h-[48px] w-[48px] rounded-full bg-muted" />
                <View className="flex-1 gap-stack">
                  <View className="h-[14px] w-[55%] rounded-control bg-muted" />
                  <View className="h-[12px] w-[35%] rounded-control bg-muted" />
                </View>
              </View>
            ))}
          </View>
        )
      }
      renderItem={({ item }) => {
        if (item.kind === "heading") return <T weight="black" className="px-inset pb-stack pt-group text-[20px]">Listeners to follow</T>;
        if (item.kind === "person") {
          const { person } = item;
          return (
            <View className="min-h-[60px] flex-row items-center gap-item px-inset">
              <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-secondary">
                <T weight="black" className="text-[17px]">{person.displayName.charAt(0).toUpperCase()}</T>
              </View>
              <T weight="medium" numberOfLines={1} className="flex-1 text-[16px]">{person.displayName}</T>
              <Pressable onPress={() => follow(person)} accessibilityRole="button" accessibilityState={{ selected: person.following }} className="min-h-[44px] min-w-[96px] items-center justify-center rounded-full border-hairline border-foreground/60 px-inset active:opacity-60">
                <T weight="bold" className="text-[13px]">{person.following ? "Following" : "Follow"}</T>
              </Pressable>
            </View>
          );
        }
        const { listener, track } = item.item;
        return (
          <Pressable
            onPress={() => usePlayer.getState().play(trackIdOf(track.id))}
            accessibilityRole="button"
            accessibilityLabel={`${listener.displayName} played ${track.title} by ${track.artist}. Play`}
            className="min-h-[64px] flex-row items-center gap-item px-inset py-stack active:opacity-60"
          >
            <Cover src={mediaUrl(track.imageId)} size={48} radius={4} />
            <View className="flex-1">
              <T weight="bold" numberOfLines={1} className="text-[15px]">{listener.displayName}</T>
              <T numberOfLines={1} className="text-[13px] text-muted-foreground">{track.title} · {track.artist}</T>
            </View>
            <T className="text-[12px] text-muted-foreground">{timeAgo(track.playedAt)}</T>
          </Pressable>
        );
      }}
    />
  );
}
