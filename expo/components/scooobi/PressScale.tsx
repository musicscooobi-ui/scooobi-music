import type { ReactNode } from "react";
import { Pressable, type PressableProps } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { tick } from "@/lib/haptics";
import { tempo } from "@/lib/motion";

/** A pressable whose content dips a little under the finger. */
export function PressScale({ children, haptic, onPress, ...props }: Omit<PressableProps, "children" | "style"> & { children: ReactNode; haptic?: boolean }) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const spring = { dampingRatio: 1, duration: tempo.press };
  return (
    <Pressable
      {...props}
      onPressIn={() => { scale.value = withSpring(0.96, spring); }}
      onPressOut={() => { scale.value = withSpring(1, spring); }}
      onPress={(event) => {
        if (haptic) tick();
        onPress?.(event);
      }}
    >
      <Animated.View style={style}>{children}</Animated.View>
    </Pressable>
  );
}
