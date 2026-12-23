# Scooobi mobile app

- The app is an Expo app under `expo/`; there is no web app and no Lovable Cloud backend. Why: all data comes from Scooobi's own backend.
- Every backend call goes through `expo/lib/scooobi/api.ts` (Django session cookies, a CSRF token fetched before each POST, the site's Origin and Referer sent from phones). Why: one place owns the auth and error rules.
- Shapes, endpoints and behaviour follow the reference Next.js site (github.com/PixelFrostCloud/scooobi, `lib/api.ts`, `store/player.ts`, `lib/meter.ts`); it is a reference, never copied UI code. Why: the phone app and the site must agree with the same backend.
- Playback state lives in the zustand store `expo/lib/scooobi/player.ts`; `expo/lib/scooobi/audio-engine.tsx` is the only code that touches `expo-audio` and it follows that store. Why: one audio player for the whole app, and screens stay free of audio code.
- `expo/lib/scooobi/preview-snapshot.json` is a saved copy of public catalogue responses used only when the browser-rendered view is blocked from the backend; phones never read it. Why: the backend only allows requests from scooobi.com in a browser.
- Pure rules (play order, id mapping, time formatting) live in `expo/lib/scooobi/format.ts` with `bun test` tests beside them. Why: they import no react-native, so they can be tested.
- Sign-up is in the app (`expo/app/signup.tsx`, the site's fields and rules); paid plan checkout is not, and nothing in the app links to buying a plan. Why: the owner asked for in-app sign-up; the stores require in-app purchase for digital plans.
- The bottom bar is expo-router's JS `Tabs` with the custom `expo/components/scooobi/TabBar.tsx` on every platform, not `NativeTabs`. Why: the owner wants the site's full-width bar on iPhone, Android and Quick view alike.
- A podcast episode is a `Track` in `useCatalog().episodes` with id `e_<id>` and no `songId`; look songs and episodes up with `findTrack`/`trackById`. Why: one player plays both, and only songs count as streams.
- Anything a listener saves or follows goes through `useSession().keep` or an optimistic update that is rolled back when the backend refuses. Why: every interaction must stay in step with the backend.
- Recommendations come from the Scooobi backend (`/listener/mixes/`, the library's `recommendations`), with `recommend()` in `format.ts` as the on-phone fallback for guests; no AI Gateway. Why: a Lovable server cannot verify Scooobi logins, so an AI route would be open to anyone.
- `expo-video` is loaded only behind `requireOptionalNativeModule("ExpoVideo")`. Why: phone builds made before video was added have no video module.
