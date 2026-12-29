import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "@stores/SocketStore/index";
import { useUserStore, getUserAvatarPath } from "@stores/UserStore/index";
import { useFriend } from "@stores/FriendStore/index";
import { useToast } from "@stores/ToastStore/index";

import { SocketFriendsEntity, SocketMessageType } from "@blacket/types";

export default function FriendDefiner() {
    const connected = useSocket((s) => s.connected);
    const socket = useSocket((s) => s.socket);
    const userId = useUserStore((s) => s.user?.id);
    const navigate = useNavigate();

    const { addRequest, removeFriend, removeRequest } = useFriend.getState();
    const createToast = (...args: Parameters<ReturnType<typeof useToast.getState>["createToast"]>) => useToast.getState().createToast(...args);

    const onFriendRequestReceived = async (data: SocketFriendsEntity) => {
        if (!data) return;

        addRequest(data);

        const nowIsFriends = useFriend.getState().isFriendsWith(data.id);

        if (!nowIsFriends) createToast({
            header: data.username,
            body: "has sent you a friend request.",
            icon: getUserAvatarPath(data),
            onClick: () => navigate(`/dashboard?name=${data.username}`)
        });
        else createToast({
            header: data.username,
            body: "has accepted your friend request.",
            icon: getUserAvatarPath(data),
            onClick: () => navigate(`/dashboard?name=${data.username}`)
        });
    };

    const onFriendGone = (data: SocketFriendsEntity) => {
        if (!data) return;

        removeRequest(data.id);
        removeFriend(data.id);
    };

    useEffect(() => {
        if (!connected || !userId || !socket) return;

        socket.on(SocketMessageType.FRIENDS_REQUEST_RECEIVED, onFriendRequestReceived);
        socket.on(SocketMessageType.FRIENDS_REQUEST_DECLINED, onFriendGone);
        socket.on(SocketMessageType.FRIENDS_REQUEST_REMOVED, onFriendGone);
        socket.on(SocketMessageType.FRIENDS_REMOVED, onFriendGone);

        return () => {
            socket.off(SocketMessageType.FRIENDS_REQUEST_RECEIVED, onFriendRequestReceived);
            socket.off(SocketMessageType.FRIENDS_REQUEST_DECLINED, onFriendGone);
            socket.off(SocketMessageType.FRIENDS_REQUEST_REMOVED, onFriendGone);
            socket.off(SocketMessageType.FRIENDS_REMOVED, onFriendGone);
        };
    }, [connected, userId, socket]);

    return null;
}
