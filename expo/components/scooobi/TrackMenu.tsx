import { router } from "expo-router";
import type { SFSymbol } from "expo-symbols";
import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useToast } from "@/components/ui/Toast";
import { findTrack, useCatalog } from "@/lib/scooobi/catalog";
import { usePlayer } from "@/lib/scooobi/player";
import { useThemeColors } from "@/lib/theme";

import { Cover } from "./Cover";
import { Icon } from "./Icon";
import { T } from "./T";

/** The actions for one song, opened from its "more" button or by holding the row. */
export function TrackMenu() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const id = usePlayer((s) => s.menuTrack);
  const liked = usePlayer((s) => (id ? s.liked.includes(id) : false));
  const track = useCatalog((s) => findTrack(s, id));
  const close = () => usePlayer.getState().set({ menuTrack: null });
  if (!track) return null;
  const player = usePlayer.getState();
  const go = (href: string) => {
    close();
    if (router.canDismiss()) router.dismissAll();
    router.push(href as never);
  };
  const actions: { icon: SFSymbol; label: string; run: () => void }[] = [
    {
      icon: liked ? "heart.fill" : "heart",
      label: liked ? "Remove from Liked Songs" : "Add to Liked Songs",
      run: () => {
        const on = player.toggleLike(track.id);
        toast.show({ message: on ? "Added to Liked Songs" : "Removed from Liked Songs" });
        close();
      },
    },
    { icon: "text.line.first.and.arrowtriangle.forward", label: "Play next", run: () => { player.playNext(track.id); toast.show({ message: "Playing next" }); close(); } },
    { icon: "text.badge.plus", label: "Add to queue", run: () => { player.addToQueue(track.id); toast.show({ message: "Added to queue" }); close(); } },
    ...(track.artistId ? [{ icon: "person" as SFSymbol, label: "Go to artist", run: () => go(`/artist/${track.artistId}`) }] : []),
    ...(track.showId ? [{ icon: "mic" as SFSymbol, label: "Go to show", run: () => go(`/podcast/${track.showId}`) }] : []),
    ...(track.albumId ? [{ icon: "opticaldisc" as SFSymbol, label: "Go to album", run: () => go(`/list/album/b-${track.albumId}`) }] : []),
  ];
  return (
    <Modal transparent animationType="slide" visible onRequestClose={close}>
      <Pressable onPress={close} accessibilityLabel="Close" className="flex-1 bg-background/60" />
      <View className="rounded-t-hero bg-card px-inset pt-inset" style={{ paddingBottom: insets.bottom + 12 }}>
        <View className="mb-item flex-row items-center gap-item">
          <Cover src={track.cover} color={track.color} size={52} radius={4} />
          <View className="flex-1">
            <T weight="bold" numberOfLines={1} className="text-[16px]">{track.title}</T>
            <T numberOfLines={1} className="text-[13px] text-muted-foreground">{track.artist}</T>
          </View>
        </View>
        {actions.map((action) => (
          <Pressable key={action.label} onPress={action.run} accessibilityRole="button" className="min-h-[52px] flex-row items-center gap-inset active:opacity-60">
            <Icon name={action.icon} size={24} color={action.icon === "heart.fill" ? c.primary : c.mutedForeground} />
            <T weight="medium" className="flex-1 text-[16px]">{action.label}</T>
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}
