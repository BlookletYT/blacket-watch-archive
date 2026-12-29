import { create } from "zustand";
import { PrivateUser, PermissionType } from "@blacket/types";
import { useData } from "@stores/DataStore/index";
import { useResource } from "@stores/ResourceStore/index";
import { useCachedUser } from "@stores/CachedUserStore/index";
import { isDev } from "@functions/core/isDev";
import { ASSETS } from "@constants/index";

import { UserStore } from "./userStore.d";

let _lowPerformanceCache: boolean | null = null;

function isLowPerformanceDevice() {
    const cores = navigator.hardwareConcurrency || 2;
    const memory = (navigator as any).deviceMemory || 2;

    const start = performance.now();

    for (let i = 0; i < 1e6; i++) Math.sqrt(i);

    const duration = performance.now() - start;

    return (
        cores < 4 ||
        memory < 4 ||
        duration > 80
    );
}

const isChromebook = /\bCrOS\b/.test(navigator.userAgent);

export const useUserStore = create<UserStore>((set, get) => {
    return {
        user: null,

        setUser: (user: PrivateUser | null) => {
            if (user) {
                user.hasPermission = (permission: PermissionType) => user.permissions.includes(permission);
            }

            set({ user });

            if (user) useCachedUser.getState().addCachedUserWithData(user);

            if (isDev()) window.user = user ?? undefined;
        },

        setTokens: (tokens: number) => {
            const { user, setUser } = get();
            if (!user) return;

            setUser({ ...user, tokens });
        },

        setDiamonds: (diamonds: number) => {
            const { user, setUser } = get();
            if (!user) return;

            setUser({ ...user, diamonds });
        },

        getUserAvatarPath: (user) => getUserAvatarPath(user ?? null),
        getUserBannerPath: (user) => getUserBannerPath(user ?? null),

        isAvatarBig: (user) => isAvatarBig(user),

        isLowPerformance: () => isLowPerformance(),

        getBlookAmount: (blookId: number, shiny: boolean, usr?: PrivateUser) => {
            const user = usr || get().user;
            if (!user) return 0;

            const blooks = user.blooks.filter((b) => b.blookId === blookId && b.shiny === shiny);
            return blooks.length;
        },

        getItemAmount: (itemId: number, usr?: PrivateUser) => {
            const user = usr || get().user;
            if (!user) return 0;

            const items = user.items.filter((i) => i.itemId === itemId);
            return items.length;
        }
    };
});

export function getUserAvatarPath(user: PrivateUser | null): string {
    if (!user) return ASSETS.ICONS.ERROR;

    if (user.customAvatar)
        return `${import.meta.env.VITE_CDN_URL}/users/${user.customAvatar.userId}/${user.customAvatar.uploadId}/${user.customAvatar.filename}`;
    else if (user.avatar) {
        const blook = useData.getState().getBlookById(user.avatar?.blookId);
        if (!blook) return window.constructCDNUrl("/content/blooks/Default.png");
        return useResource.getState().resourceIdToPath(blook.imageId) || window.errorImage;
    }

    return window.constructCDNUrl("/content/blooks/Default.png");
}

export function getUserBannerPath(user: PrivateUser | null): string {
    if (!user) return ASSETS.ICONS.ERROR;

    if (user.customBanner)
        return `${import.meta.env.VITE_CDN_URL}/users/${user.customBanner.userId}/${user.customBanner.uploadId}/${user.customBanner.filename}`;
    else if (user.bannerId)
        return useResource.getState().resourceIdToPath(user.bannerId) || window.errorImage;

    return window.constructCDNUrl("/content/banners/Default.png");
}

export function isAvatarBig(usr?: PrivateUser | null): boolean {
    const u = usr || useUserStore.getState().user;

    if (u?.avatar?.blookId) {
        const blook = useData.getState().getBlookById(u.avatar?.blookId);

        return blook ? blook.isBig : false;
    }

    return false;
}

function computeLowPerformance(lowPerformanceMode: boolean | null | undefined): boolean {
    if (lowPerformanceMode) return true;
    if (lowPerformanceMode === false) return false;

    if (_lowPerformanceCache === null) _lowPerformanceCache = isLowPerformanceDevice() || isChromebook;

    return _lowPerformanceCache;
}

export function isLowPerformance(): boolean {
    return computeLowPerformance(useUserStore.getState().user?.settings.lowPerformanceMode);
}

export function useIsLowPerformance(): boolean {
    const lowPerformanceMode = useUserStore((s) => s.user?.settings.lowPerformanceMode);

    return computeLowPerformance(lowPerformanceMode);
}

// prefer `useUserStore((s) => s.user?.someField)` when you only need one or two fields
// user is only guaranteed on routes with requiresAuth, anything that can render logged out
// should use `useUserStore((s) => s.user)` instead
export function useUser() {
    const user = useUserStore((s) => s.user) as PrivateUser;
    const setUser = useUserStore((s) => s.setUser);
    const getBlookAmount = useUserStore((s) => s.getBlookAmount);
    const getItemAmount = useUserStore((s) => s.getItemAmount);

    // the path helpers read these lazily so subscribe to them to re-render once they load
    useData((s) => s.blooks);
    useResource((s) => s.resources);

    return {
        user,
        setUser,
        getBlookAmount,
        getItemAmount,
        getUserAvatarPath,
        getUserBannerPath,
        isAvatarBig,
        isLowPerformance
    };
}
