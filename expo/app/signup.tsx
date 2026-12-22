import { Image } from "expo-image";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/scooobi/Icon";
import { T } from "@/components/scooobi/T";
import { useToast } from "@/components/ui/Toast";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { ApiError } from "@/lib/scooobi/api";
import { SITE_URL } from "@/lib/scooobi/brand";
import { COUNTRIES } from "@/lib/scooobi/countries";
import { isOldEnough, parseBirthDate } from "@/lib/scooobi/format";
import { useSession } from "@/lib/scooobi/session";
import { useThemeColors } from "@/lib/theme";

type Field = "name" | "email" | "password" | "confirm" | "birth" | "country" | "terms" | "form";
const field = "min-h-[52px] rounded-control border-hairline bg-card px-item font-inter text-[16px] text-foreground";

/** Creating a listener account, with the same fields and rules as scooobi.com's sign-up. */
export default function SignupScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [birth, setBirth] = useState("");
  const [country, setCountry] = useState("");
  const [terms, setTerms] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [picking, setPicking] = useState(false);
  const [filter, setFilter] = useState("");
  const clear = (key: Field) => setErrors((current) => ({ ...current, [key]: undefined, form: undefined }));
  // Day, month and year get their slashes as the listener types.
  const typeBirth = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 8);
    setBirth([digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/"));
    clear("birth");
  };

  const submit = async () => {
    if (busy) return;
    const next: Partial<Record<Field, string>> = {};
    const cleanEmail = email.trim();
    const cleanName = name.trim();
    const birthDate = parseBirthDate(birth);
    if (!cleanName) next.name = "Enter a display name.";
    else if (cleanName.length > 150) next.name = "Use 150 characters or fewer.";
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) next.email = "Enter a valid email address.";
    if (password.length < 8) next.password = "Password must contain at least 8 characters.";
    if (confirm !== password) next.confirm = "Passwords do not match.";
    if (!birth) next.birth = "Enter your date of birth.";
    else if (!birthDate) next.birth = "Enter the date as day/month/year, like 07/03/2001.";
    else if (!isOldEnough(birthDate)) next.birth = "You must be at least 13.";
    if (!country) next.country = "Select your country.";
    if (!terms) next.terms = "Confirm that you meet the minimum age and accept the Terms and Privacy Policy.";
    setErrors(next);
    if (Object.keys(next).length || !birthDate) return;
    setBusy(true);
    try {
      await useSession.getState().register({ email: cleanEmail, password, display_name: cleanName, date_of_birth: birthDate, country });
      success();
      toast.show({ message: `Welcome to Scooobi, ${cleanName}` });
      router.back();
    } catch (cause) {
      setErrors({ form: cause instanceof ApiError ? cause.message : "Could not create your account. Try again." });
    } finally {
      setBusy(false);
    }
  };
  const border = (key: Field) => (errors[key] ? "border-destructive" : "border-foreground/40");
  const problem = (key: Field) => (errors[key] ? <T accessibilityRole="alert" className="mt-inline text-[13px] text-destructive">{errors[key]}</T> : undefined);
  const label = (text: string) => <T weight="bold" className="mb-stack mt-inset text-[14px]">{text}</T>;
  const matches = COUNTRIES.filter((item) => item.toLowerCase().includes(filter.trim().toLowerCase()));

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
        <View className="items-center">
          <Image source={require("../assets/scooobi-mark.png")} style={{ width: 64, height: 64 }} contentFit="contain" />
          <T weight="black" className="mt-item text-center text-[26px] leading-[32px]">Create your Scooobi account</T>
          <T className="mt-stack text-center text-muted-foreground">Just the essentials. Set up your listener account and get straight to the music.</T>
        </View>

        {label("Display name")}
        <TextInput value={name} onChangeText={(text) => { setName(text); clear("name"); }} placeholder="How should we address you?" placeholderTextColor={c.mutedForeground} maxLength={150} textContentType="name" autoComplete="name" returnKeyType="next" className={`${field} ${border("name")}`} />
        {problem("name")}
        {label("Email address")}
        <TextInput value={email} onChangeText={(text) => { setEmail(text); clear("email"); }} placeholder="name@example.com" placeholderTextColor={c.mutedForeground} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" returnKeyType="next" className={`${field} ${border("email")}`} />
        {problem("email")}
        {label("Password")}
        <View className="justify-center">
          <TextInput value={password} onChangeText={(text) => { setPassword(text); clear("password"); }} placeholder="At least 8 characters" placeholderTextColor={c.mutedForeground} secureTextEntry={!show} autoCapitalize="none" textContentType="newPassword" autoComplete="new-password" returnKeyType="next" className={`${field} ${border("password")} pr-[52px]`} />
          <Pressable onPress={() => setShow((value) => !value)} accessibilityRole="button" accessibilityLabel={show ? "Hide passwords" : "Show passwords"} className="absolute right-0 min-h-[52px] min-w-[52px] items-center justify-center active:opacity-60">
            <Icon name={show ? "eye.slash" : "eye"} size={20} color={c.mutedForeground} />
          </Pressable>
        </View>
        {problem("password")}
        {label("Confirm password")}
        <TextInput value={confirm} onChangeText={(text) => { setConfirm(text); clear("confirm"); }} placeholder="Enter your password again" placeholderTextColor={c.mutedForeground} secureTextEntry={!show} autoCapitalize="none" textContentType="newPassword" autoComplete="new-password" returnKeyType="next" className={`${field} ${border("confirm")}`} />
        {problem("confirm")}
        {label("Date of birth")}
        <TextInput value={birth} onChangeText={typeBirth} placeholder="DD/MM/YYYY" placeholderTextColor={c.mutedForeground} keyboardType="number-pad" maxLength={10} accessibilityLabel="Date of birth, day month year" className={`${field} ${border("birth")}`} />
        {problem("birth")}
        {label("Country")}
        <Pressable onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel={country ? `Country: ${country}. Change` : "Select your country"} className={`min-h-[52px] flex-row items-center rounded-control border-hairline bg-card px-item active:opacity-70 ${border("country")}`}>
          <T className={country ? "flex-1 text-[16px]" : "flex-1 text-[16px] text-muted-foreground"}>{country || "Select your country"}</T>
          <Icon name="chevron.down" size={18} color={c.mutedForeground} />
        </Pressable>
        {problem("country")}

        <Pressable onPress={() => { setTerms((value) => !value); clear("terms"); }} accessibilityRole="checkbox" accessibilityState={{ checked: terms }} className="mt-margin min-h-[48px] flex-row items-start gap-item active:opacity-70">
          <Icon name={terms ? "checkmark.circle.fill" : "circle"} size={24} color={terms ? c.primary : c.mutedForeground} />
          <T className="flex-1 text-[14px] leading-[20px] text-foreground/80">I agree to the Terms and Privacy Policy, and confirm I am at least 13 (or meet any higher age requirement where I live).</T>
        </Pressable>
        <Pressable onPress={() => void WebBrowser.openBrowserAsync(`${SITE_URL}/legal`)} accessibilityRole="link" className="min-h-[44px] justify-center self-start active:opacity-60">
          <T weight="medium" className="text-[14px] underline">Read the Terms and Privacy Policy</T>
        </Pressable>
        {problem("terms")}
        {errors.form ? (
          <View className="mt-item rounded-control bg-destructive/15 p-item">
            <T accessibilityRole="alert" className="text-[14px] text-destructive">{errors.form}</T>
          </View>
        ) : undefined}
        <Pressable onPress={() => void submit()} disabled={busy} accessibilityRole="button" className={busy ? "mt-margin min-h-[52px] items-center justify-center rounded-full bg-primary opacity-60" : "mt-margin min-h-[52px] items-center justify-center rounded-full bg-primary active:opacity-80"}>
          {busy ? <ActivityIndicator color={c.primaryForeground} /> : <T weight="bold" className="text-[16px] text-primary-foreground">Create account</T>}
        </Pressable>
        <Pressable onPress={() => router.replace("/login")} accessibilityRole="link" className="mt-stack min-h-[44px] items-center justify-center active:opacity-60">
          <T className="text-muted-foreground">
            Already have an account? <T weight="medium" className="underline">Log in</T>
          </T>
        </Pressable>
      </ScrollView>
      {picking ? (
        <Modal animationType="slide" visible onRequestClose={() => setPicking(false)}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
            <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
              <View className="flex-row items-center gap-stack px-inset py-stack">
                <TextInput value={filter} onChangeText={setFilter} placeholder="Search countries" placeholderTextColor={c.mutedForeground} autoCorrect={false} accessibilityLabel="Search countries" className="min-h-[48px] flex-1 rounded-control bg-card px-item font-inter text-[16px] text-foreground" />
                <Pressable onPress={() => setPicking(false)} accessibilityRole="button" className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
                  <T weight="bold">Cancel</T>
                </Pressable>
              </View>
              <FlatList
                data={matches}
                keyExtractor={(item) => item}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + 16 }}
                ListEmptyComponent={<T className="px-inset pt-inset text-muted-foreground">No country matches “{filter.trim()}”.</T>}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => {
                      setCountry(item);
                      clear("country");
                      setPicking(false);
                      setFilter("");
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: item === country }}
                    className="min-h-[48px] flex-row items-center px-inset active:opacity-60"
                  >
                    <T className="flex-1 text-[16px]">{item}</T>
                    {item === country ? <Icon name="checkmark" size={18} color={c.primary} /> : undefined}
                  </Pressable>
                )}
              />
            </View>
          </KeyboardAvoidingView>
        </Modal>
      ) : undefined}
    </KeyboardAvoidingView>
  );
}
