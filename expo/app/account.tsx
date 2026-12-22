import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Toggle } from "@/components/native";
import { Icon } from "@/components/scooobi/Icon";
import { T } from "@/components/scooobi/T";
import { useToast } from "@/components/ui/Toast";
import { readable } from "@/lib/layout";
import { ApiError, saveAccountPreference, type AccountSnapshot } from "@/lib/scooobi/api";
import { SITE_URL } from "@/lib/scooobi/brand";
import { useScreenPadding } from "@/lib/scooobi/insets";
import { useSession } from "@/lib/scooobi/session";
import { useThemeColors } from "@/lib/theme";

export default function AccountScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const pad = useScreenPadding(false);
  const toast = useToast();
  const user = useSession((s) => s.user);
  const account = useSession((s) => s.account);
  const [leaving, setLeaving] = useState(false);
  const name = account?.profile.display_name || user?.display_name || user?.username || "Listener";
  const setPreference = (patch: Partial<AccountSnapshot["preferences"]>) => {
    if (!account) return;
    const before = account;
    // Shown at once; put back if the backend refuses.
    useSession.getState().setAccount({ ...account, preferences: { ...account.preferences, ...patch } });
    saveAccountPreference(patch)
      .then((saved) => useSession.getState().setAccount(saved))
      .catch((error: unknown) => {
        useSession.getState().setAccount(before);
        toast.show({ message: error instanceof ApiError ? error.message : "Could not save. Try again." });
      });
  };
  const links = [
    { label: "Manage account on scooobi.com", href: `${SITE_URL}/account` },
    { label: "Help", href: `${SITE_URL}/help` },
    ...(user ? [{ label: "Request account deletion", href: `${SITE_URL}/help/contact` }] : []),
    { label: "Privacy and terms", href: `${SITE_URL}/legal` },
  ];

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ ...readable, paddingTop: insets.top, paddingBottom: pad.bottom }}>
      <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" className="min-h-[48px] min-w-[52px] items-center justify-center self-start active:opacity-60">
        <Icon name="chevron.left" size={26} />
      </Pressable>
      <View className="flex-row items-center gap-inset px-inset pt-stack">
        <View className="h-[72px] w-[72px] items-center justify-center rounded-full bg-primary">
          <T weight="black" className="text-[32px] leading-[40px] text-primary-foreground">{name.charAt(0).toUpperCase()}</T>
        </View>
        <View className="flex-1">
          <T weight="black" numberOfLines={1} className="text-[24px] leading-[30px]">{name}</T>
          <T numberOfLines={1} className="text-muted-foreground">{account?.profile.email ?? user?.email ?? ""}</T>
        </View>
      </View>
      {!user ? (
        <View className="px-inset pt-group">
          <T className="text-muted-foreground">You are listening as a guest.</T>
          <Pressable onPress={() => router.replace("/login")} accessibilityRole="button" className="mt-item min-h-[48px] items-center justify-center rounded-full bg-primary active:opacity-80">
            <T weight="bold" className="text-primary-foreground">Log in</T>
          </Pressable>
        </View>
      ) : (
        <>
          <View className="mx-inset mt-group rounded-card bg-card p-inset">
            <T className="text-[13px] text-muted-foreground">Your plan</T>
            <T weight="black" className="mt-inline text-[22px] leading-[28px]">{account?.plan || "Scooobi Free"}</T>
            {account?.plan_expires_at ? <T className="mt-inline text-[13px] text-muted-foreground">Renews or ends {new Date(account.plan_expires_at).toLocaleDateString()}</T> : undefined}
          </View>
          {account ? (
            <View className="mx-inset mt-group rounded-card bg-card px-inset py-stack">
              <Toggle label="Autoplay" detail="Keep the music going when your list ends" value={account.preferences.autoplay} onChange={(autoplay) => setPreference({ autoplay })} tint={c.primary} />
              <Toggle label="Explicit content" detail="Allow songs marked E" value={account.preferences.allow_explicit} onChange={(allow_explicit) => setPreference({ allow_explicit })} tint={c.primary} />
              <Toggle label="Private session" detail="Listen without updating your activity" value={account.preferences.private_session} onChange={(private_session) => setPreference({ private_session })} tint={c.primary} />
            </View>
          ) : undefined}
        </>
      )}
      <View className="mt-group px-inset">
        {links.map((link) => (
          <Pressable key={link.href} onPress={() => void WebBrowser.openBrowserAsync(link.href)} accessibilityRole="link" className="min-h-[52px] flex-row items-center active:opacity-60">
            <T weight="medium" className="flex-1 text-[16px]">{link.label}</T>
            <Icon name="chevron.right" size={18} color={c.mutedForeground} />
          </Pressable>
        ))}
      </View>
      {user ? (
        <Pressable
          disabled={leaving}
          onPress={() => {
            setLeaving(true);
            void useSession.getState().logout().finally(() => {
              toast.show({ message: "Logged out" });
              router.back();
            });
          }}
          accessibilityRole="button"
          className="mx-inset mt-group min-h-[48px] items-center justify-center self-start rounded-full border-hairline border-foreground/60 px-group active:opacity-60"
        >
          <T weight="bold">{leaving ? "Logging out…" : "Log out"}</T>
        </Pressable>
      ) : undefined}
    </ScrollView>
  );
}
