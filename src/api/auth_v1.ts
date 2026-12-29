import { useUserStore } from "@stores/UserStore/index";
import { useSocket } from "@stores/SocketStore/index";
import { useFriend } from "@stores/FriendStore/index";
import { localStorage } from "@functions/core/localStorage";
import { endpoints } from "./endpoints";
import { updateUser, withEffects } from "./effects";

import { AuthAuthEntity } from "@blacket/types";

export const hydrateSession = async () => {
    const [me, friends] = await Promise.all([
        endpoints.users.getMe(),
        endpoints.friends.getFriends()
    ]);

    const { setFriends, setFriendedBy, setBlocked } = useFriend.getState();

    setFriends(friends.friends);
    setFriendedBy(friends.friendedBy);
    setBlocked(friends.blocked);

    useUserStore.getState().setUser(me);
};

const startSession = async (auth: AuthAuthEntity) => {
    localStorage.set("token", auth.token);

    await hydrateSession();
};

const endSession = () => {
    const { setFriends, setFriendedBy, setBlocked } = useFriend.getState();

    localStorage.remove("token");

    useSocket.getState().disconnectSocket();

    setFriends([]);
    setFriendedBy([]);
    setBlocked([]);

    useUserStore.getState().setUser(null);
};

export const auth = withEffects(endpoints.auth, {
    register: { success: startSession },
    login: { success: startSession },
    logout: { success: endSession },
    verifyWebAuthnRegistration: { success: (authMethod) => updateUser((user) => ({ authMethods: [...user.authMethods, authMethod] })) }
});
