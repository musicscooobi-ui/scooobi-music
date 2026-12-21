import { Image } from "expo-image";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type TextInputInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/scooobi/Icon";
import { T } from "@/components/scooobi/T";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { ApiError } from "@/lib/scooobi/api";
import { SITE_URL } from "@/lib/scooobi/brand";
import { useSession } from "@/lib/scooobi/session";
import { useThemeColors } from "@/lib/theme";

export default function LoginScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const password = useRef<TextInputInstance>(null);
  const [identifier, setIdentifier] = useState("");
  const [secret, setSecret] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (busy) return;
    if (!identifier.trim()) return setError("Please enter your email or username.");
    if (!secret) return setError("Please enter your password.");
    setError("");
    setBusy(true);
    try {
      await useSession.getState().login(identifier.trim(), secret);
      success();
      router.back();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Could not log in. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const field = "min-h-[52px] rounded-control border-hairline border-foreground/40 bg-card px-item font-inter text-[16px] text-foreground";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, paddingHorizontal: 20 }}
      >
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close" className="min-h-[44px] min-w-[44px] items-start justify-center active:opacity-60">
          <Icon name="xmark" size={24} />
        </Pressable>
        <View className="items-center pt-inset">
          <Image source={require("../assets/scooobi-mark.png")} style={{ width: 88, height: 88 }} contentFit="contain" />
          <Image source={require("../assets/scooobi-wordmark.png")} style={{ width: 170, height: 49, marginTop: 8 }} contentFit="contain" accessibilityLabel="Scooobi" />
          <T weight="black" className="mt-group text-center text-[26px] leading-[32px]">Log in to Scooobi</T>
        </View>
        <T weight="bold" className="mb-stack mt-group text-[14px]">Email or username</T>
        <TextInput
          value={identifier}
          onChangeText={setIdentifier}
          placeholder="Email or username"
          placeholderTextColor={c.mutedForeground}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="username"
          autoComplete="username"
          returnKeyType="next"
          onSubmitEditing={() => password.current?.focus()}
          className={field}
        />
        <T weight="bold" className="mb-stack mt-inset text-[14px]">Password</T>
        <View className="justify-center">
          <TextInput
            ref={password}
            value={secret}
            onChangeText={setSecret}
            placeholder="Password"
            placeholderTextColor={c.mutedForeground}
            secureTextEntry={!show}
            autoCapitalize="none"
            textContentType="password"
            autoComplete="current-password"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
            className={`${field} pr-[52px]`}
          />
          <Pressable
            onPress={() => setShow((value) => !value)}
            accessibilityRole="button"
            accessibilityLabel={show ? "Hide password" : "Show password"}
            className="absolute right-0 min-h-[52px] min-w-[52px] items-center justify-center active:opacity-60"
          >
            <Icon name={show ? "eye.slash" : "eye"} size={20} color={c.mutedForeground} />
          </Pressable>
        </View>
        {error ? <T accessibilityRole="alert" className="mt-item text-[14px] text-destructive">{error}</T> : undefined}
        <Pressable
          onPress={() => void submit()}
          disabled={busy}
          accessibilityRole="button"
          className={busy ? "mt-margin min-h-[52px] items-center justify-center rounded-full bg-primary opacity-60" : "mt-margin min-h-[52px] items-center justify-center rounded-full bg-primary active:opacity-80"}
        >
          {busy ? <ActivityIndicator color={c.primaryForeground} /> : <T weight="bold" className="text-[16px] text-primary-foreground">Log in</T>}
        </Pressable>
        <Pressable onPress={() => void WebBrowser.openBrowserAsync(`${SITE_URL}/forgot-password`)} accessibilityRole="link" className="mt-stack min-h-[44px] items-center justify-center active:opacity-60">
          <T weight="medium" className="underline">Forgot your password?</T>
        </Pressable>
        <Pressable onPress={() => void WebBrowser.openBrowserAsync(`${SITE_URL}/signup`)} accessibilityRole="link" className="min-h-[44px] items-center justify-center active:opacity-60">
          <T className="text-muted-foreground">
            Don’t have an account? <T weight="medium" className="underline">Sign up at scooobi.com</T>
          </T>
        </Pressable>
        <Pressable onPress={() => router.back()} accessibilityRole="button" className="min-h-[44px] items-center justify-center active:opacity-60">
          <T weight="bold">Continue as guest</T>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
