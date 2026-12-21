import { router } from "expo-router";
import { useEffect } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Cover } from "@/components/scooobi/Cover";
import { Empty } from "@/components/scooobi/Empty";
import { Icon } from "@/components/scooobi/Icon";
import { T } from "@/components/scooobi/T";
import { readable } from "@/lib/layout";
import { mediaUrl, type NotificationDto } from "@/lib/scooobi/api";
import { useCatalog } from "@/lib/scooobi/catalog";
import { timeAgo } from "@/lib/scooobi/format";
import { useScreenPadding } from "@/lib/scooobi/insets";
import { useSession } from "@/lib/scooobi/session";

/** New releases from followed artists and messages from Scooobi. Opening one marks it read on the backend. */
export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const pad = useScreenPadding(false);
  const user = useSession((s) => s.user);
  const notifications = useSession((s) => s.notifications);
  const unread = useSession((s) => s.unread);

  useEffect(() => {
    void useSession.getState().refreshNotifications();
  }, []);

  const open = (item: NotificationDto) => {
    useSession.getState().readNotification(item.id);
    // The site's links name an artist or an album; those open the matching screen here.
    const artist = /\/artist\/([^/?#]+)/.exec(item.targetUrl)?.[1];
    const album = /\/album\/([^/?#]+)/.exec(item.targetUrl)?.[1];
    const catalog = useCatalog.getState();
    if (artist && catalog.artists.some((a) => a.id === artist)) router.push(`/artist/${artist}`);
    else if (album && catalog.albums.some((a) => a.id === album)) router.push(`/list/album/${album}`);
  };

  return (
    <FlatList
      className="flex-1 bg-background"
      data={user ? notifications : []}
      keyExtractor={(item) => String(item.id)}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ ...readable, paddingTop: insets.top, paddingBottom: pad.bottom }}
      ListHeaderComponent={
        <View>
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" className="min-h-[48px] min-w-[52px] items-center justify-center self-start active:opacity-60">
            <Icon name="chevron.left" size={26} />
          </Pressable>
          <View className="flex-row items-end px-inset pb-item">
            <T weight="black" className="flex-1 text-[28px] leading-[34px]">Notifications</T>
            {unread ? (
              <Pressable onPress={() => useSession.getState().readAllNotifications()} accessibilityRole="button" className="min-h-[44px] justify-center active:opacity-60">
                <T weight="bold" className="text-[13px] text-primary">Mark all as read</T>
              </Pressable>
            ) : undefined}
          </View>
        </View>
      }
      ListEmptyComponent={
        user ? (
          <Empty icon="bell" title="You're all caught up" body="New releases from artists you follow and news from Scooobi appear here." action="Refresh" onAction={() => void useSession.getState().refreshNotifications()} />
        ) : (
          <Empty icon="bell" title="Stay in the loop" body="Log in to hear about new releases from the artists you follow." action="Log in" onAction={() => router.push("/login")} />
        )
      }
      renderItem={({ item }) => (
        <Pressable onPress={() => open(item)} accessibilityRole="button" accessibilityLabel={`${item.readAt ? "" : "Unread. "}${item.title}. ${item.body}`} className="min-h-[72px] flex-row items-center gap-item px-inset py-item active:opacity-60">
          <Cover src={mediaUrl(item.imageId)} size={52} radius={6} />
          <View className="flex-1">
            <T weight="bold" numberOfLines={2} className="text-[15px]">{item.title}</T>
            {item.body ? <T numberOfLines={2} className="mt-[2px] text-[13px] text-muted-foreground">{item.body}</T> : undefined}
            <T className="mt-[2px] text-[12px] text-muted-foreground">{timeAgo(item.createdAt)}</T>
          </View>
          {item.readAt ? undefined : <View className="h-[10px] w-[10px] rounded-full bg-primary" />}
        </Pressable>
      )}
    />
  );
}
