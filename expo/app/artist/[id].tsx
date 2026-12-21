import { router, useLocalSearchParams } from "expo-router";
import { Pressable, View } from "react-native";

import { CollectionScreen } from "@/components/scooobi/CollectionScreen";
import { Icon } from "@/components/scooobi/Icon";
import { ShelfRow } from "@/components/scooobi/ShelfRow";
import { T } from "@/components/scooobi/T";
import { useToast } from "@/components/ui/Toast";
import { tick } from "@/lib/haptics";
import { ApiError, followArtist } from "@/lib/scooobi/api";
import { useCatalog } from "@/lib/scooobi/catalog";
import { compactNumber } from "@/lib/scooobi/format";
import { useSession } from "@/lib/scooobi/session";
import { useThemeColors } from "@/lib/theme";

export default function ArtistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useThemeColors();
  const toast = useToast();
  const artist = useCatalog((s) => s.artists.find((a) => a.id === id));
  const allTracks = useCatalog((s) => s.tracks);
  const allAlbums = useCatalog((s) => s.albums);
  const loading = useCatalog((s) => s.status === "loading");
  const user = useSession((s) => s.user);
  if (!artist) {
    return <CollectionScreen title={loading ? "Artist" : "Artist not found"} kind={loading ? "Loading…" : "This artist is no longer on Scooobi."} color={c.secondary} round tracks={[]} loading={loading} empty="" />;
  }
  const tracks = allTracks.filter((t) => t.creatorId === artist.creatorId).sort((a, b) => b.plays - a.plays);
  const albums = allAlbums.filter((a) => a.artistId === artist.id);
  const toggleFollow = () => {
    if (!user) {
      router.push("/login");
      return;
    }
    tick();
    const next = !artist.isFollowing;
    // Shown at once; put back if the backend refuses.
    useCatalog.getState().setFollowing(artist.creatorId, next);
    followArtist(artist.creatorId, next)
      .then((result) => useCatalog.getState().setFollowing(artist.creatorId, result.following, result.followers))
      .catch((error: unknown) => {
        useCatalog.getState().setFollowing(artist.creatorId, !next);
        toast.show({ message: error instanceof ApiError ? error.message : "Could not update. Try again." });
      });
  };
  return (
    <CollectionScreen
      title={artist.name}
      kind={`${artist.verified ? "Verified artist · " : "Artist · "}${compactNumber(artist.monthlyListeners)} monthly listeners · ${compactNumber(artist.followers)} followers`}
      detail={artist.bio || undefined}
      color={artist.color}
      image={artist.image}
      round
      tracks={tracks}
      ranked
      empty="This artist has no songs yet."
      action={
        <Pressable
          onPress={toggleFollow}
          accessibilityRole="button"
          accessibilityState={{ selected: artist.isFollowing }}
          className="min-h-[44px] flex-row items-center justify-center gap-inline rounded-full border-hairline border-foreground/60 px-inset active:opacity-60"
        >
          {artist.verified ? <Icon name="checkmark.seal.fill" size={16} color={c.primary} /> : undefined}
          <T weight="bold" className="text-[14px]">{artist.isFollowing ? "Following" : "Follow"}</T>
        </Pressable>
      }
      footer={
        <View>
          <ShelfRow title="Releases" items={albums.map((a) => ({ id: a.id, title: a.name, sub: a.kind, image: a.image, color: a.color, onPress: () => router.push(`/list/album/${a.id}`) }))} />
        </View>
      }
    />
  );
}
