import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useChatStore, chatActions } from "@stores/ChatStore/index";
import { useSocket } from "@stores/SocketStore/index";
import { useUserStore, getUserAvatarPath } from "@stores/UserStore/index";
import { useCachedUser } from "@stores/CachedUserStore/index";
import { useToast } from "@stores/ToastStore/index";

import { ClientMessage, TypingUser } from "../chatStore";
import { PermissionTypeEnum, SocketMessageType } from "@blacket/types";

export default function ChatDefiner() {
    const room = useChatStore((s) => s.room);
    const connected = useSocket((s) => s.connected);
    const socket = useSocket((s) => s.socket);
    const userId = useUserStore((s) => s.user?.id);

    const navigate = useNavigate();

    const addCachedUser = (userIdOrName: string) => useCachedUser.getState().addCachedUser(userIdOrName);

    const parseContent = async (content: string): Promise<string> => {
        const matches = [...content.matchAll(/<@(\d+)>/g)];
        if (matches.length === 0) return content;

        const replacements = await Promise.all(
            matches.map(async (match) => {
                const userId = match[1];
                const cachedUser = await addCachedUser(userId);

                return {
                    original: match[0],
                    replacement: cachedUser ? `@${cachedUser.username}` : `<@${userId}>`
                };
            })
        );

        let result = content;
        for (const { original, replacement } of replacements) result = result.replace(original, replacement);
        return result;
    };

    const addMention = async (message: ClientMessage) => {
        const user = useUserStore.getState().user;
        if (!user) return;

        const l = window.location.pathname.split("/")[1];
        if (l === "chat") return;

        const cachedUser = await addCachedUser(message.authorId);

        if (message.mentions.includes(user.id) || message.replyingTo?.authorId === user.id) {
            useChatStore.setState((s) => ({ mentions: s.mentions + 1 }));

            useToast.getState().createToast({
                header: cachedUser.username,
                body: await parseContent(message.content),
                icon: getUserAvatarPath(cachedUser),
                sound: "mention",
                onClick: () => {
                    navigate("/chat");
                    chatActions.setReplyingTo(message);
                }
            });
        }
    };

    const onChatMessageCreate = (data: ClientMessage) => {
        if (!useUserStore.getState().user) return;

        addMention(data);

        const nonce = data.nonce;

        if (!nonce) {
            useChatStore.setState((s) => {
                if (s.messages.some((m) => m.id === data.id)) return s;

                return {
                    messages: [{ ...data, nonce: undefined }, ...s.messages]
                };
            });

            return;
        }

        useChatStore.setState((s) => {
            const messageIndex = s.messages.findIndex((m) => m.nonce === nonce);

            if (messageIndex === -1) {
                return {
                    messages: [{ ...data, nonce: undefined }, ...s.messages]
                };
            }

            const newMessages = [...s.messages];
            newMessages[messageIndex] = {
                ...newMessages[messageIndex],
                ...data,
                nonce: undefined
            };

            return { messages: newMessages };
        });
    };

    const onChatMessageUpdate = (data: ClientMessage) => {
        if (!useUserStore.getState().user) return;

        const prev = useChatStore.getState().messages.find((m) => m.id === data.id);
        if (!prev) return;

        const newMessage = { ...prev, content: data.content, editedAt: new Date() };

        useChatStore.setState((s) => ({
            messages: s.messages.map((m) => (m.id === data.id ? newMessage : m))
        }));
    };

    const onChatMessagesDelete = ({ messageId }: { messageId: string; }) => {
        const user = useUserStore.getState().user;
        if (!user) return;

        useChatStore.setState((s) => ({
            messages: user.hasPermission(PermissionTypeEnum.MANAGE_MESSAGES)
                ? s.messages.map((m) => m.id === messageId ? { ...m, deleted: true } : m)
                : s.messages.filter((m) => m.id !== messageId)
        }));
    };

    const onChatStartTyping = (data: TypingUser) => {
        const user = useUserStore.getState().user;
        if (!user || data.userId === user.id) return;

        addCachedUser(data.userId);

        data.startedTypingAt = Date.now();

        useChatStore.setState((s) => {
            if (s.usersTyping.find((u) => u.userId === data.userId)) return s;

            return { usersTyping: [...s.usersTyping, data] };
        });
    };

    useEffect(() => {
        if (!connected || !userId || !socket) return;

        chatActions.fetchMessages(room);

        let tickTimeoutId: any;

        const tick = () => {
            const now = Date.now();

            useChatStore.setState((s) => {
                const filteredTyping = s.usersTyping.filter((u) => now - u.startedTypingAt < 2500);

                if (filteredTyping.length === s.usersTyping.length) return s;

                return { usersTyping: filteredTyping };
            });

            tickTimeoutId = setTimeout(tick, 1000);
        };

        tick();

        socket.on(SocketMessageType.CHAT_MESSAGES_CREATE, onChatMessageCreate);
        socket.on(SocketMessageType.CHAT_MESSAGES_UPDATE, onChatMessageUpdate);
        socket.on(SocketMessageType.CHAT_MESSAGES_DELETE, onChatMessagesDelete);
        socket.on(SocketMessageType.CHAT_TYPING_STARTED, onChatStartTyping);

        return () => {
            if (tickTimeoutId) clearTimeout(tickTimeoutId);

            socket.off(SocketMessageType.CHAT_MESSAGES_CREATE, onChatMessageCreate);
            socket.off(SocketMessageType.CHAT_MESSAGES_UPDATE, onChatMessageUpdate);
            socket.off(SocketMessageType.CHAT_MESSAGES_DELETE, onChatMessagesDelete);
            socket.off(SocketMessageType.CHAT_TYPING_STARTED, onChatStartTyping);
        };
    }, [connected, userId, socket, room]);

    return null;
}
