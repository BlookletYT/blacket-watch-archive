import { create } from "zustand";

import { useUserStore } from "@stores/UserStore";
import { useCachedUser } from "@stores/CachedUserStore";
import { api } from "@api/index";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";

import { ClientMessage, ChatStore } from "./chatStore.d";

export const useChatStore = create<ChatStore>((set) => ({
    messages: [],
    usersTyping: [],
    replyingTo: null,
    editing: null,
    mentions: 0,
    room: 0,

    setRoom: (room) => set({ room }),

    setReplyingTo: (message) => set({ replyingTo: message }),
    setEditing: (message) => set({ editing: message }),

    resetMentions: () => set({ mentions: 0 }),

    fetchMessages: async () => [],
    sendMessage: async () => { },
    startTyping: () => { }
}));

let lastTypingAt = 0;

export const chatActions = {
    setReplyingTo: (message: ClientMessage | null) => useChatStore.getState().setReplyingTo(message),
    setEditing: (message: ClientMessage | null) => useChatStore.getState().setEditing(message),
    resetMentions: () => useChatStore.getState().resetMentions(),

    fetchMessages: async (roomOverride?: number): Promise<ClientMessage[]> => {
        if (!useUserStore.getState().user) return [];

        const room = roomOverride ?? useChatStore.getState().room;
        const messages: ClientMessage[] = await api.chat.getMessages(room).then((messages) => messages as unknown as ClientMessage[]).catch(() => []);
        const authorIds = new Set(messages.map((m) => m.authorId));

        await Promise.all([...authorIds].map((id) => useCachedUser.getState().addCachedUser(id).catch(() => null)));

        useChatStore.setState({ messages });

        return messages;
    },

    sendMessage: async (content: string) => {
        const { user } = useUserStore.getState();
        if (!user) return;

        const { room, replyingTo } = useChatStore.getState();

        const nonce = Date.now().toString(36);
        const now = new Date();

        const message: ClientMessage = {
            id: nonce,
            roomId: room,
            authorId: user.id,
            author: user,
            content,
            color: user.settings.chatColor,
            mentions: [],
            replyingToId: replyingTo?.id ?? null,
            replyingTo: replyingTo ?? undefined,
            createdAt: now,
            updatedAt: now,
            discordMessageId: null,
            deletedAt: null,
            editedAt: null,
            nonce,
            clientKey: nonce,
            previousContent: []
        };

        useChatStore.setState((s) => ({
            messages: [message, ...s.messages],
            replyingTo: null
        }));

        api.chat.createMessage(room, {
            content,
            nonce,
            replyingTo: replyingTo?.id
        })
            .catch((err) => {
                const failed = { ...message, error: getErrorMessage(err) };

                useChatStore.setState((s) => ({ messages: s.messages.map((m) => (m.nonce === nonce ? failed : m)) }));
            });
    },

    startTyping: () => {
        const now = Date.now();
        if (now - lastTypingAt < 2000) return;

        lastTypingAt = now;
        api.chat.startTyping(useChatStore.getState().room).catch(() => { });
    }
};
