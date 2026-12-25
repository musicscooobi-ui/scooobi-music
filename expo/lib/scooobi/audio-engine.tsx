// One audio player for the whole app. It follows the player store: loads the current song,
// plays and pauses, reports progress, moves on at the end, and counts streams the way the site does.
import { requireOptionalNativeModule } from "expo";
import { useEffect } from "react";
import { Platform } from "react-native";

import { recordStream, startStream } from "./api";
import { trackById, useCatalog } from "./catalog";
import { sleepDue } from "./format";
import { usePlayer } from "./player";

type ExpoAudio = typeof import("expo-audio");
// A phone build made before audio was added has no audio module; loading it there would close the app.
export const audioAvailable = Platform.OS === "web" || requireOptionalNativeModule("ExpoAudio") != null;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const audio: ExpoAudio | null = audioAvailable ? (require("expo-audio") as ExpoAudio) : null;

type Player = ReturnType<ExpoAudio["createAudioPlayer"]>;
let player: Player | null = null;
let loadedKey = "";

// Stream counting: a ticket per play, then listened seconds once the backend's minimum is reached.
const meter = { songId: "", ticket: "", minimum: 30, listened: 0, last: -1, sent: 0, sending: false };
function meterStart(songId: string) {
  Object.assign(meter, { songId, ticket: "", minimum: 30, listened: 0, last: -1, sent: 0, sending: false });
  void startStream(songId)
    .then((result) => {
      if (meter.songId === songId) Object.assign(meter, { ticket: result.ticket, minimum: result.minimumSeconds });
    })
    .catch(() => undefined);
}
function meterTick(time: number) {
  if (meter.last >= 0) {
    const delta = time - meter.last;
    if (delta > 0 && delta < 1.5) meter.listened += delta;
  }
  meter.last = time;
  const whole = Math.floor(meter.listened);
  if (!meter.ticket || meter.sending || whole < meter.minimum || whole - meter.sent < 30) return;
  const { songId, sent } = meter;
  meter.sent = whole;
  meter.sending = true;
  void recordStream(songId, meter.ticket, whole)
    .catch(() => {
      if (meter.songId === songId) meter.sent = sent;
    })
    .finally(() => {
      if (meter.songId === songId) meter.sending = false;
    });
}

function ensurePlayer(): Player | null {
  if (!audio) return null;
  if (player) return player;
  void audio.setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" }).catch(() => undefined);
  player = audio.createAudioPlayer(null, { updateInterval: 500 });
  player.addListener("playbackStatusUpdate", (status) => {
    const state = usePlayer.getState();
    if (status.didJustFinish) {
      if (state.sleepAfterTrack) state.set({ playing: false, sleepAfterTrack: false, position: 0 });
      else if (state.repeat) {
        void player?.seekTo(0).then(() => player?.play());
      } else state.next(true);
      return;
    }
    if (!status.isLoaded) return;
    const patch: { position: number; duration?: number } = { position: status.currentTime };
    if (Number.isFinite(status.duration) && status.duration > 0) patch.duration = status.duration;
    state.set(patch);
    if (status.playing) meterTick(status.currentTime);
    if (sleepDue(state.sleepAt)) state.set({ playing: false, sleepAt: null });
  });
  return player;
}

function sync(state: ReturnType<typeof usePlayer.getState>, previous?: ReturnType<typeof usePlayer.getState>) {
  const track = trackById(state.current);
  const key = track?.src ? `${track.id}:${track.src}` : "";
  if (!key) {
    if (state.playing && state.current && useCatalog.getState().status === "ready") state.set({ playing: false });
    return;
  }
  const p = ensurePlayer();
  if (!p || !track?.src) return;
  if (key !== loadedKey) {
    // After a relaunch the last song waits in the bar; it loads when the listener presses play.
    if (!state.playing) return;
    loadedKey = key;
    p.replace({ uri: track.src });
    // Only songs count as streams; a podcast episode has no song id.
    if (track.songId) meterStart(track.songId);
    else meter.ticket = "";
    try {
      p.setActiveForLockScreen(true, { title: track.title, artist: track.artist, albumTitle: track.album, artworkUrl: track.cover }, { showSeekBackward: true, showSeekForward: true });
    } catch {
      // Lock-screen controls are an extra; playback goes on without them.
    }
    p.play();
    return;
  }
  if (state.seekRequest && state.seekRequest.n !== previous?.seekRequest?.n) void p.seekTo(state.seekRequest.to);
  if (state.playing !== previous?.playing || state.current !== previous?.current) {
    if (state.playing) p.play();
    else p.pause();
  }
}

/** Mounted once in the root layout. Renders nothing. */
export function AudioEngine() {
  useEffect(() => {
    const stopPlayer = usePlayer.subscribe((state, previous) => sync(state, previous));
    // A song picked before the catalogue arrived starts as soon as it is known.
    const stopCatalog = useCatalog.subscribe(() => sync(usePlayer.getState()));
    return () => {
      stopPlayer();
      stopCatalog();
    };
  }, []);
  return null;
}
