import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { splashRemaining } from "@/lib/scooobi/format";

/** When the app's code started running; the launch screen is counted from here. */
const startedAt = Date.now();

/** The launch logo, kept over the app until three seconds have passed since launch, then faded out. */
export function Splash() {
  const [gone, setGone] = useState(false);
  const opacity = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    const fade = setTimeout(() => {
      opacity.value = withTiming(0, { duration: 280 });
    }, splashRemaining(startedAt, Date.now()));
    const remove = setTimeout(() => setGone(true), splashRemaining(startedAt, Date.now()) + 300);
    return () => {
      clearTimeout(fade);
      clearTimeout(remove);
    };
  }, [opacity]);

  if (gone) return null;
  return (
    <Animated.View
      // Same black ground and logo size as the phone's own launch screen, so one hands over to the other unnoticed.
      className="items-center justify-center bg-background"
      style={[StyleSheet.absoluteFill, { zIndex: 100 }, style]}
      accessibilityLabel="Scooobi"
    >
      <Image source={require("../../assets/splash-logo.png")} style={{ width: 180, height: 180 }} contentFit="contain" />
    </Animated.View>
  );
}
