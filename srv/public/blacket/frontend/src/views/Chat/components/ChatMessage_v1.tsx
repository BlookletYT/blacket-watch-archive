import { memo, useEffect, useRef } from "react";
import { Link, NavigateFunction, useNavigate } from "react-router-dom";
import Twemoji from "react-twemoji";
import { Editor, Transforms } from "slate";
import { ReactEditor } from "slate-react";
import { useUserStore, getUserAvatarPath, isAvatarBig } from "@stores/UserStore/index";
import { useData } from "@stores/DataStore/index";
import { useResource } from "@stores/ResourceStore/index";
import { useCachedUser } from "@stores/CachedUserStore/index";
import { chatActions } from "@stores/ChatStore/index";
import { useContextMenu } from "@stores/ContextMenuStore/index";
import { useToast } from "@stores/ToastStore/index";
import { api, ApiError } from "@api/index";
import MarkdownEditor from "./MarkdownEditor";
import { getEditorContent, isComposingKey, isTouchDevice, withFlushedInput } from "./MarkdownEditor/utils";
import MessageMarkdown from "./MessageMarkdown";
import timestamps from "@functions/blacket/timestamps";
import { Blook, Username } from "@components/index";
import combineClasses from "@functions/core/combineClasses";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import { ASSETS } from "@constants/index";
import styles from "../chat.module.scss";

import { ChatMessageProps } from "../chat.d";
import { ClientMessage } from "@stores/ChatStore/chatStore";
import { PermissionTypeEnum } from "@blacket/types";

const errorToast = (err: ApiError) => useToast.getState().createToast({
    header: "Error",
    body: getErrorMessage(err),
    icon: ASSETS.ICONS.ERROR
});

// menus are built when opened, reading state at that moment, so messages never subscribe to it
function openMessageMenu(message: ClientMessage) {
    const user = useUserStore.getState().user;
    if (!user) return;

    const isMine = message.authorId === user.id;

    useContextMenu.getState().openContextMenu([
        isMine ? { label: "Edit", icon: "fas fa-edit", onClick: () => chatActions.setEditing(message) } : null,
        { label: "Reply", icon: "fas fa-reply", onClick: () => chatActions.setReplyingTo(message) },
        { label: "Copy Text", icon: "fas fa-copy", onClick: () => navigator.clipboard.writeText(message.content) },
        !isMine ? { label: "Report", icon: "fas fa-flag", color: "#F54242", onClick: () => console.log("report") } : null,

        (isMine || user.hasPermission(PermissionTypeEnum.MANAGE_MESSAGES)) ? {
            label: "Delete", icon: "fas fa-trash", color: "#F54242", onClick: () => api.chat.deleteMessage(message.roomId, message.id)
                .catch(errorToast)
        } : null,

        { divider: true },

        { label: "Copy Raw Message", icon: "fas fa-copy", onClick: () => navigator.clipboard.writeText(JSON.stringify(message)) },
        { label: "Copy Message ID", icon: "fas fa-copy", onClick: () => navigator.clipboard.writeText(message.id.toString()) }
    ]);
}

function openUserMenu(message: ClientMessage, navigate: NavigateFunction) {
    const user = useUserStore.getState().user;
    if (!user) return;

    useContextMenu.getState().openContextMenu([
        { label: "View Profile", icon: "fas fa-user", onClick: async () => navigate(`/dashboard?name=${(await useCachedUser.getState().addCachedUser(message.authorId)).username}`) },
        // TODO: finish this after the rewrite
        // message.authorId !== user.id && { label: "Send Message", icon: "fas fa-paper-plane", onClick: () => console.log("send message") },
        { label: "Mention", icon: "fas fa-at", onClick: () => console.log("mention") },
        message.authorId !== user.id ? { label: "Block", icon: "fas fa-ban", color: "#F54242", onClick: () => console.log("block") } : null,

        { divider: true },

        { label: "Copy User ID", icon: "fas fa-copy", onClick: () => navigator.clipboard.writeText(message.authorId) }
    ]);
}

export default memo(function ChatMessage({ message, newUser, mentionsMe, isEditing }: ChatMessageProps) {
    // the avatar helpers read these lazily so subscribe to them and not to the whole user
    useData((s) => s.blooks);
    useResource((s) => s.resources);
    const navigate = useNavigate();

    const author = useCachedUser((s) => s.cachedUsersById.get(message.authorId)) ?? null;
    const replyingToAuthor = useCachedUser((s) => message.replyingTo ? s.cachedUsersById.get(message.replyingTo.authorId) : undefined) ?? null;

    const editorRef = useRef<ReactEditor | null>(null);

    const isSending = message.nonce !== undefined;
    const showHeader = newUser || !!message.replyingTo;

    useEffect(() => {
        if (isEditing && editorRef.current) Transforms.select(editorRef.current, Editor.end(editorRef.current, []));
    }, [isEditing]);

    const saveEdit = () => {
        const editor = editorRef.current;
        if (!editor) return;

        withFlushedInput(editor, () => {
            const content = getEditorContent(editor);
            if (content.replace(/\s/g, "").length === 0) return;

            chatActions.setEditing(null);

            api.chat.editMessage(message.roomId, message.id, { content }).catch(errorToast);
        });
    };

    const cancelEdit = () => chatActions.setEditing(null);

    const onUserContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (!isSending) openUserMenu(message, navigate);
    };

    if (!author) return null;

    const big = isAvatarBig(author);

    return (
        <span className={styles.messageHolder} style={{
            marginTop: showHeader ? "15px" : ""
        }}>
            <li className={combineClasses([styles.message, mentionsMe && styles.mention])}
                data-message-id={message.id}
                onContextMenu={(e) => {
                    e.preventDefault();

                    if (!isSending) openMessageMenu(message);
                }}
            >
                {message.replyingTo && replyingToAuthor && <div className={styles.replyingTo} onClick={() => {
                    const messageElement = document.querySelector(`[data-message-id="${message!.replyingTo!.id}"]`);

                    if (messageElement) messageElement.scrollIntoView({ behavior: "smooth", block: "center" });

                    messageElement?.classList.add(styles.highlightedMessage);
                    setTimeout(() => messageElement?.classList.remove(styles.highlightedMessage), 1500);
                }}>
                    <img src={ASSETS.CHAT.REPLY} />

                    <Blook
                        className={styles.replyingToAvatar}
                        src={getUserAvatarPath(replyingToAuthor)}
                        shiny={replyingToAuthor.avatar?.shiny}
                        draggable={false}
                        allowPushing={false}
                    />

                    <Username user={replyingToAuthor} className={styles.replyingToUsername} />

                    <i className="fas fa-circle" style={{ fontSize: "0.2rem" }} />

                    {/* keyed by content: Twemoji swaps text for <img> outside of React, so remount instead of patching */}
                    <Twemoji key={message.replyingTo.content} options={{ className: `${styles.emoji} ${styles.emojiReply}` }}>
                        <MessageMarkdown content={`${message.replyingTo.content.split("\n")[0]}${message.replyingTo.content.includes("\n") ? "..." : ""}`} color={message.color || undefined} />
                    </Twemoji>
                </div>}

                <div className={styles.messageContainer}>
                    {showHeader && <Link to={`/dashboard?name=${author.username}`} className={combineClasses([styles.messageAvatarContainer, styles.messageAvatar])} onClick={(e) => {
                        if (window.innerWidth <= 850) e.preventDefault();
                    }} onContextMenu={onUserContextMenu}
                        style={big ? {
                            transform: "scale(1.4)",
                            marginLeft: 5
                        } : undefined}
                    >
                        <Blook
                            src={getUserAvatarPath(author)}
                            shiny={author.avatar?.shiny}
                            draggable={false}
                            allowPushing={false}
                        />
                    </Link>}

                    <div
                        className={styles.messageContentContainer}
                        style={big ? {
                            marginLeft: 75
                        } : undefined}
                    >
                        {showHeader && <div className={styles.usernameContainer} onContextMenu={onUserContextMenu}
                            style={big ? {
                                marginTop: 15
                            } : undefined}
                        >
                            <Username user={author} onClick={(e) => {
                                if (window.innerWidth <= 850) e.preventDefault();
                            }} />

                            <div className={styles.messageBigTimestamp}>
                                {timestamps(message.createdAt.toString())}
                            </div>

                            {
                                // TODO: badges on messages

                                author.badges.length > 0 && <div className={styles.messageBadgeContainer}>
                                    {
                                        // badges.map((badge, index) => <img key={index} src={badge} className={styles.messageBadge} />)
                                    }
                                </div>
                            }
                        </div>}

                        <div style={{
                            opacity: (isSending && !message.error) ? 0.5 : "",
                            color: message.error ? "#ce1313" : ""
                        }} className={styles.messageContent}>
                            {!showHeader && <div className={styles.messageSmallTimestamp}>
                                {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </div>}

                            {!isEditing
                                ? <Twemoji key={message.content} options={{ className: styles.emoji }}><MessageMarkdown content={message.content} color={message.color || undefined} /></Twemoji>
                                : <>
                                    <MarkdownEditor
                                        content={message.content}
                                        color={message.color || undefined}
                                        className={styles.editingMessageInput}
                                        autoFocus={true}
                                        getEditor={(editor) => editorRef.current = editor}
                                        onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => {
                                            if (e.repeat || isComposingKey(e)) return;

                                            if (e.key === "Enter" && !e.shiftKey && !isTouchDevice()) {
                                                e.preventDefault();

                                                saveEdit();
                                            } else if (e.key === "Escape") cancelEdit();
                                        }}
                                    />

                                    <div className={styles.editingMessageText}>
                                        {isTouchDevice() ? "" : "escape to "}<span
                                            className={styles.editingMessageCancelText}
                                            onMouseDown={(e) => e.preventDefault()}
                                            onClick={cancelEdit}
                                        >
                                            cancel
                                        </span> | {isTouchDevice() ? "" : "enter to "}<span
                                            className={styles.editingMessageSaveText}
                                            onMouseDown={(e) => e.preventDefault()}
                                            onClick={saveEdit}
                                        >
                                            save
                                        </span>
                                    </div>
                                </>
                            }
                        </div>
                    </div>

                    {message.editedAt && <span className={styles.edited}>(edited)</span>}
                </div>
            </li>
        </span>
    );
});
