import { memo, useEffect } from "react";
import { useUserStore } from "@stores/UserStore/index";
import { chatActions, useChatStore } from "@stores/ChatStore/index";
import { ChatMessagesContainer, ChatMessage, InputContainer } from "./components";
import styles from "./chat.module.scss";

import { CHAT_MESSAGE_MAX_LENGTH } from "@blacket/types";

export default memo(function Chat() {
    const userId = useUserStore((s) => s.user!.id);
    const messages = useChatStore((s) => s.messages);
    const editingId = useChatStore((s) => s.editing?.id);
    const isReplying = useChatStore((s) => s.replyingTo !== null);

    useEffect(() => {
        chatActions.resetMentions();
        chatActions.setEditing(null);
    }, []);

    return (
        <>
            <div className={styles.container}>
                <ChatMessagesContainer aboveInput={isReplying}>
                    {messages.map((message, index) => <ChatMessage
                        key={message.clientKey ?? message.id}
                        message={message}
                        newUser={messages[index + 1]?.authorId !== message.authorId}
                        mentionsMe={message.mentions.includes(userId) || message.replyingTo?.authorId === userId}
                        isEditing={editingId === message.id}
                    />)}
                </ChatMessagesContainer>

                <InputContainer placeholder="Message #global" maxLength={CHAT_MESSAGE_MAX_LENGTH} />
            </div>

            {
                // TODO: finish this after the rewrite
                /* <div className={styles.roomSidebar} /> */
            }
        </>
    );
});
