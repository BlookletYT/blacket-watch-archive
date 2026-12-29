import { useFriend } from "@stores/FriendStore/index";
import { useCachedUser } from "@stores/CachedUserStore/index";
import { endpoints } from "./endpoints";
import { withEffects } from "./effects";

// the type is written out because CachedUserStore calls api itself
export const friends: typeof endpoints.friends = withEffects(endpoints.friends, {
    addFriend: {
        // WARNING: addCachedUser creates a dummy user first, then fetches the real user data
        // if the user requested a user and immediately friended them after, this will respond with the dummy user
        // this is rare but can happen, so be aware of it
        success: async (_data, id) => useFriend.getState().addFriend(await useCachedUser.getState().addCachedUser(id))
    },
    removeFriend: {
        success: (_data, id) => {
            useFriend.getState().removeFriend(id);
            useFriend.getState().removeRequest(id);
        }
    },
    blockUser: { success: async (_data, id) => useFriend.getState().blockUser(await useCachedUser.getState().addCachedUser(id)) },
    unblockUser: { success: (_data, id) => useFriend.getState().unblockUser(id) },
    revokeRequest: { success: (_data, id) => useFriend.getState().removeFriend(id) },
    declineRequest: { success: (_data, id) => useFriend.getState().removeRequest(id) }
});
