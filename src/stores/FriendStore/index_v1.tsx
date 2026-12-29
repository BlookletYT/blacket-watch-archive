import { create } from "zustand";

import {
    isFriendsWith as isFriendsWithCommon,
    isBlocking as isBlockingCommon,
    getFriendRequests as getFriendRequestsCommon,
    getSendingRequests as getSendingRequestsCommon,
    getAllFriends as getAllFriendsCommon
} from "@blacket/common";
import { FriendStore } from "./friendStore.d";

type FriendLists = Pick<FriendStore, "friends" | "friendedBy" | "blocked">;

const createFriendHelpers = ({ friends, friendedBy, blocked }: FriendLists) => {
    const lists = { friends, friendedBy, blocked: [] };

    return {
        isFriendsWith: (userId: string) => isFriendsWithCommon(userId, lists),
        isBlocking: (userId: string) => isBlockingCommon(userId, { friends: [], friendedBy: [], blocked }),
        getFriendRequests: () => getFriendRequestsCommon(lists),
        getSendingRequests: () => getSendingRequestsCommon(lists),
        isRequesting: (userId: string) => getSendingRequestsCommon(lists).some((u) => u.id === userId),
        isRequestedBy: (userId: string) => getFriendRequestsCommon(lists).some((u) => u.id === userId),
        getAllFriends: () => getAllFriendsCommon(lists)
    };
};

export const useFriend = create<FriendStore>((set, get) => {
    const update = (next: Partial<FriendLists>) => {
        const lists = { friends: get().friends, friendedBy: get().friendedBy, blocked: get().blocked, ...next };

        set({ ...next, ...createFriendHelpers(lists) });
    };

    return {
        friends: [],
        friendedBy: [],
        blocked: [],
        ...createFriendHelpers({ friends: [], friendedBy: [], blocked: [] }),

        setFriends: (friends) => update({ friends }),
        setFriendedBy: (friendedBy) => update({ friendedBy }),
        setBlocked: (blocked) => update({ blocked }),

        addFriend: (user) => update({ friends: [...get().friends, user] }),
        addRequest: (user) => update({ friendedBy: [...get().friendedBy, user] }),

        removeFriend: (userId) => update({ friends: get().friends.filter((u) => u.id !== userId) }),
        removeRequest: (userId) => update({ friendedBy: get().friendedBy.filter((u) => u.id !== userId) }),

        blockUser: (user) => {
            const { blocked, friends, friendedBy } = get();

            update({
                blocked: [...blocked, user],
                friends: friends.filter((u) => u.id !== user.id),
                friendedBy: friendedBy.filter((u) => u.id !== user.id)
            });
        },

        unblockUser: (userId) => update({ blocked: get().blocked.filter((u) => u.id !== userId) })
    };
});
