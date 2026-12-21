import { useRef, useState } from "react";
import { View, type GestureResponderEvent } from "react-native";

import { formatTime } from "@/lib/scooobi/format";

import { T } from "./T";

/** The song's timeline: drag or tap anywhere on it to move through the song. */
export function SeekBar({ position, duration, onSeek }: { position: number; duration: number; onSeek: (seconds: number) => void }) {
  const [width, setWidth] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const origin = useRef(0);
  const shown = drag ?? position;
  const ratio = duration > 0 ? Math.max(0, Math.min(1, shown / duration)) : 0;
  const at = (event: GestureResponderEvent) => {
    if (!width || !duration) return 0;
    return Math.max(0, Math.min(1, (event.nativeEvent.pageX - origin.current) / width)) * duration;
  };
  return (
    <View>
      <View
        accessibilityRole="adjustable"
        accessibilityLabel="Song position"
        accessibilityValue={{ text: `${formatTime(shown)} of ${formatTime(duration)}` }}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(event) => {
          origin.current = event.nativeEvent.pageX - event.nativeEvent.locationX;
          setDrag(at(event));
        }}
        onResponderMove={(event) => setDrag(at(event))}
        onResponderRelease={(event) => {
          onSeek(at(event));
          setDrag(null);
        }}
        className="min-h-[44px] justify-center"
      >
        <View pointerEvents="none" className="h-[4px] rounded-full bg-foreground/25">
          <View className="h-[4px] rounded-full bg-foreground" style={{ width: `${ratio * 100}%` }} />
        </View>
        <View
          pointerEvents="none"
          className="absolute rounded-full bg-foreground"
          style={{ width: drag === null ? 12 : 18, height: drag === null ? 12 : 18, left: Math.max(0, ratio * width - (drag === null ? 6 : 9)) }}
        />
      </View>
      <View className="flex-row justify-between">
        <T className="text-[12px] text-foreground/70" style={{ fontVariant: ["tabular-nums"] }}>{formatTime(shown)}</T>
        <T className="text-[12px] text-foreground/70" style={{ fontVariant: ["tabular-nums"] }}>{formatTime(duration)}</T>
      </View>
    </View>
  );
}
