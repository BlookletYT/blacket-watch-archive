import { create } from "zustand";

import { api } from "@api/index";

import { ConfigStore } from "./configStore.d";
import { PublicConfig } from "@blacket/types";

export const useConfig = create<ConfigStore>((set) => ({
    config: null,
    loading: true,
    error: false,

    setConfig: (config) => set({ config }),

    fetchConfig: async () => {
        try {
            const config = await api.default.get();

            set({ config, loading: false });
        } catch (res: any) {
            if (res.status !== 403 && res.status !== 429) set({ error: true, loading: false });
            else if (res.status === 429) set({ error: "too many requests", loading: false });
            else set({ error: res.data.message, loading: false });
        }
    }
}));

export const useLoadedConfig = (): PublicConfig => useConfig((state) => state.config) as PublicConfig;
