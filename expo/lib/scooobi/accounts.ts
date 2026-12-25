// The accounts a listener has used on this phone, so they can switch without typing again.
// Names are kept in ordinary storage; each password is kept in the phone's secure store (Keychain / Keystore).
import AsyncStorage from "@react-native-async-storage/async-storage";
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { ApiUser } from "./api";

type SecureStore = typeof import("expo-secure-store");
// A phone build made before the secure store was added has none; the browser-rendered view never has one.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const secure: SecureStore | null = Platform.OS !== "web" && requireOptionalNativeModule("ExpoSecureStore") != null ? (require("expo-secure-store") as SecureStore) : null;
const key = (id: number) => `scooobi.account.${id}`;

export type SavedAccount = { id: number; name: string; email: string; identifier: string };

type AccountsState = {
  accounts: SavedAccount[];
  remember: (user: ApiUser, identifier: string, password: string) => Promise<void>;
  passwordFor: (id: number) => Promise<string | null>;
  forget: (id: number) => Promise<void>;
};

/** Whether this phone can keep passwords safely, which switching without typing needs. */
export const canKeepPasswords = secure != null;

export const useAccounts = create<AccountsState>()(
  persist(
    (set) => ({
      accounts: [],
      remember: async (user, identifier, password) => {
        const saved: SavedAccount = { id: user.id, name: user.display_name || user.username, email: user.email, identifier };
        set((s) => ({ accounts: [saved, ...s.accounts.filter((a) => a.id !== user.id)] }));
        await secure?.setItemAsync(key(user.id), password).catch(() => undefined);
      },
      passwordFor: async (id) => (secure ? secure.getItemAsync(key(id)).catch(() => null) : null),
      forget: async (id) => {
        set((s) => ({ accounts: s.accounts.filter((a) => a.id !== id) }));
        await secure?.deleteItemAsync(key(id)).catch(() => undefined);
      },
    }),
    { name: "scooobi-accounts", storage: createJSONStorage(() => AsyncStorage) },
  ),
);
