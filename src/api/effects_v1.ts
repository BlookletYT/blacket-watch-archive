import { useUserStore } from "@stores/UserStore/index";
import { ApiError } from "./request";

import { PrivateUser } from "@blacket/types";

export type Endpoint = (...args: any[]) => Promise<any>;

export interface Effect<E extends Endpoint> {
    before?: (...args: Parameters<E>) => void | (() => void);
    success?: (data: Awaited<ReturnType<E>>, ...args: Parameters<E>) => void | Promise<void>;
    error?: (error: ApiError, ...args: Parameters<E>) => void;
}

export type Effects<G> = { [K in keyof G]?: G[K] extends Endpoint ? Effect<G[K]> | Effect<G[K]>[] : never };

// attaches effects to a group of endpoints
// endpoints without effects are returned as they are
export function withEffects<G extends Record<string, Endpoint>>(group: G, effects: Effects<G>): G {
    const wrapped: Record<string, Endpoint> = { ...group };

    for (const name in effects) {
        const list = ([] as Effect<Endpoint>[]).concat(effects[name] as Effect<Endpoint> | Effect<Endpoint>[]);

        wrapped[name] = async (...args) => {
            const undo = list.map((effect) => effect.before?.(...args));

            const data = await group[name](...args).catch((error: ApiError) => {
                undo.forEach((fn) => fn?.());
                list.forEach((effect) => effect.error?.(error, ...args));

                throw error;
            });

            for (const effect of list) await effect.success?.(data, ...args);

            return data;
        };
    }

    return wrapped as G;
}

export function updateUser(patch: (user: PrivateUser) => Partial<PrivateUser>) {
    const { user, setUser } = useUserStore.getState();

    if (user) setUser({ ...user, ...patch(user) });
}

export function patchUser<E extends Endpoint>(patch: (user: PrivateUser, ...args: Parameters<E>) => Partial<PrivateUser>): Effect<E> {
    return { success: (_data, ...args) => updateUser((user) => patch(user, ...args)) };
}
