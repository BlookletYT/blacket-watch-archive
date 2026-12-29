import { create } from "zustand";
import { useUserStore } from "@stores/UserStore/index";
import { api } from "@api/index";

import { CachedUserStore } from "./cachedUser.d";
import { PublicUser } from "@blacket/types";

const createCachedUserHelpers = (cachedUsers: PublicUser[]) => {
    const cachedUsersById = new Map(cachedUsers.map((user) => [user.id, user]));

    return {
        cachedUsersById,
        getCachedUser: (userIdOrName: string) =>
            cachedUsersById.get(userIdOrName) ||
            cachedUsers.find((user) => user.username.toLowerCase() === userIdOrName.toLowerCase()) ||
            null
    };
};

export const useCachedUser = create<CachedUserStore>((rawSet, get) => {
    const set: typeof rawSet = (partial, replace?: any) => rawSet((state) => {
        const next = typeof partial === "function" ? partial(state) : partial;

        return next.cachedUsers ? { ...next, ...createCachedUserHelpers(next.cachedUsers) } : next;
    }, replace);

    return {
        cachedUsers: [],
        badCachedUsers: [],

        setCachedUsers: (users) => set((s) => {
            const newUsers = users.filter((u) => !s.cachedUsersById.has(u.id));

            return { cachedUsers: [...s.cachedUsers, ...newUsers] };
        }),

        ...createCachedUserHelpers([]),

        addCachedUser: async (userIdOrName: string) => {
            const { cachedUsers, cachedUsersById, badCachedUsers } = get();
            const { user } = useUserStore.getState();

            const existingUser =
                cachedUsersById.get(userIdOrName) ||
                (typeof userIdOrName === "string"
                    ? cachedUsers.find((user) => user.username.toLowerCase() === userIdOrName.toLowerCase())
                    : undefined);
            if (existingUser) return existingUser;

            if (badCachedUsers.includes(userIdOrName.toLowerCase())) {
                throw new Error("User could not be found");
            }

            const dummyUser = { ...user, id: userIdOrName, username: userIdOrName, avatar: undefined, customAvatar: undefined, bannerId: undefined } as PublicUser;
            set((state) => ({ cachedUsers: [...state.cachedUsers, dummyUser] }));

            const fetchedUser = await api.users.getUser(userIdOrName).catch(() => null);
            if (!fetchedUser) {
                set((state) => ({
                    cachedUsers: state.cachedUsers.filter((user) => user.id !== userIdOrName),
                    badCachedUsers: [...state.badCachedUsers, userIdOrName.toLowerCase()]
                }));

                throw new Error("User could not be found");
            }

            set((state) => ({ cachedUsers: state.cachedUsers.map((user) => user.id === userIdOrName ? fetchedUser : user) }));

            return fetchedUser;
        },

        addCachedUserWithData: (user: PublicUser) => {
            const { cachedUsers, cachedUsersById } = get();

            if (cachedUsersById.has(user.id)) return;

            set({ cachedUsers: [...cachedUsers, user] });
        }
    };
});
