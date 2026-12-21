# Scooobi mobile app

- The app is an Expo app under `expo/`; there is no web app and no Lovable Cloud backend. Why: all data comes from Scooobi's own backend.
- Every backend call goes through `expo/lib/scooobi/api.ts` (Django session cookies, a CSRF token fetched before each POST, the site's Origin and Referer sent from phones). Why: one place owns the auth and error rules.
- Shapes, endpoints and behaviour follow the reference Next.js site (github.com/PixelFrostCloud/scooobi, `lib/api.ts`, `store/player.ts`, `lib/meter.ts`); it is a reference, never copied UI code. Why: the phone app and the site must agree with the same backend.
- Playback state lives in the zustand store `expo/lib/scooobi/player.ts`; `expo/lib/scooobi/audio-engine.tsx` is the only code that touches `expo-audio` and it follows that store. Why: one audio player for the whole app, and screens stay free of audio code.
- `expo/lib/scooobi/preview-snapshot.json` is a saved copy of public catalogue responses used only when the browser-rendered view is blocked from the backend; phones never read it. Why: the backend only allows requests from scooobi.com in a browser.
- Pure rules (play order, id mapping, time formatting) live in `expo/lib/scooobi/format.ts` with `bun test` tests beside them. Why: they import no react-native, so they can be tested.
- No in-app sign-up or paid plan checkout: both open scooobi.com. Why: the backend has no account-deletion endpoint, and the stores require in-app purchase for digital plans.
