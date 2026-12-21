import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, View } from "react-native";

import { Cover } from "@/components/scooobi/Cover";
import { Icon } from "@/components/scooobi/Icon";
import { T } from "@/components/scooobi/T";
import { readable } from "@/lib/layout";
import { likedGradient } from "@/lib/scooobi/brand";
import { useCatalog } from "@/lib/scooobi/catalog";
import { useScreenPadding } from "@/lib/scooobi/insets";
import { usePlayer } from "@/lib/scooobi/player";
import { useSession } from "@/lib/scooobi/session";

type Row = { key: string; kind: "Playlist" | "Artist" | "Album"; title: string; sub: string; image?: string; color?: string; liked?: boolean; href: string };
const FILTERS = ["Playlists", "Artists", "Albums"] as const;

export default function LibraryScreen() {
  const pad = useScreenPadding(true);
  const user = useSession((s) => s.user);
  const playlists = useSession((s) => s.playlists);
  const artists = useCatalog((s) => s.artists);
  const albums = useCatalog((s) => s.albums);
  const tracks = useCatalog((s) => s.tracks);
  const liked = usePlayer((s) => s.liked);
  const [filter, setFilter] = useState<(typeof FILTERS)[number] | null>(null);
  const likedCount = liked.filter((id) => tracks.some((t) => t.id === id)).length;
  const all: Row[] = [
    { key: "liked", kind: "Playlist" as const, title: "Liked Songs", sub: `Playlist · ${likedCount} ${likedCount === 1 ? "song" : "songs"}`, liked: true, href: "/list/liked/all" },
    ...playlists.map((p): Row => ({ key: p.id, kind: "Playlist", title: p.name, sub: `Playlist · ${p.trackIds.length} songs`, image: p.image ?? tracks.find((t) => t.id === p.trackIds[0])?.cover, color: p.color, href: `/list/playlist/${p.id}` })),
    ...artists.filter((a) => a.isFollowing).map((a): Row => ({ key: a.id, kind: "Artist", title: a.name, sub: "Artist", image: a.image, color: a.color, href: `/artist/${a.id}` })),
    ...albums.filter((a) => a.kind !== "Single").map((a): Row => ({ key: a.id, kind: "Album", title: a.name, sub: `Album · ${a.artist}`, image: a.image, color: a.color, href: `/list/album/${a.id}` })),
  ];
  const rows = all.filter((row) => !filter || `${row.kind}s` === filter);

  return (
    <FlatList
      className="flex-1 bg-background"
      data={rows}
      keyExtractor={(row) => row.key}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ ...readable, paddingTop: pad.top + 8, paddingBottom: pad.bottom }}
      ListHeaderComponent={
        <View className="px-inset pb-stack">
          <T weight="black" className="text-[28px] leading-[34px]">Your Library</T>
          <View className="mt-item flex-row gap-stack">
            {FILTERS.map((name) => {
              const on = filter === name;
              return (
                <Pressable
                  key={name}
                  onPress={() => setFilter(on ? null : name)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  className={on ? "min-h-[44px] items-center justify-center rounded-full bg-primary px-inset active:opacity-70" : "min-h-[44px] items-center justify-center rounded-full bg-secondary px-inset active:opacity-70"}
                >
                  <T weight="medium" className={on ? "text-[14px] text-primary-foreground" : "text-[14px]"}>{name}</T>
                </Pressable>
              );
            })}
          </View>
        </View>
      }
      ListEmptyComponent={
        <View className="px-margin pt-pause">
          <T weight="bold" className="text-center text-[18px]">Nothing here yet</T>
          <T className="mt-stack text-center text-muted-foreground">
            {filter === "Artists" ? "Artists you follow will appear here." : "Albums from Scooobi artists will appear here."}
          </T>
        </View>
      }
      ListFooterComponent={
        user ? undefined : (
          <View className="mx-inset mt-group rounded-card bg-card p-inset">
            <T weight="bold" className="text-[17px]">Keep your music everywhere</T>
            <T className="mt-inline text-muted-foreground">Log in to see your playlists, the artists you follow and the songs you liked on scooobi.com.</T>
            <Pressable onPress={() => router.push("/login")} accessibilityRole="button" className="mt-item min-h-[48px] items-center justify-center rounded-full bg-primary active:opacity-80">
              <T weight="bold" className="text-[16px] text-primary-foreground">Log in</T>
            </Pressable>
          </View>
        )
      }
      renderItem={({ item }) => (
        <Pressable onPress={() => router.push(item.href as never)} accessibilityRole="button" className="min-h-[72px] flex-row items-center gap-item px-inset py-stack active:opacity-60">
          {item.liked ? (
            <LinearGradient colors={likedGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 60, height: 60, borderRadius: 4, alignItems: "center", justifyContent: "center" }}>
              <Icon name="heart.fill" size={26} />
            </LinearGradient>
          ) : (
            <Cover src={item.image} color={item.color} size={60} round={item.kind === "Artist"} radius={4} />
          )}
          <View className="flex-1">
            <T weight="medium" numberOfLines={1} className="text-[16px]">{item.title}</T>
            <T numberOfLines={1} className="mt-[2px] text-[13px] text-muted-foreground">{item.sub}</T>
          </View>
        </Pressable>
      )}
    />
  );
}
