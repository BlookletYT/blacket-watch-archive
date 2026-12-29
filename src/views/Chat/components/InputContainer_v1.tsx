import { KeyboardEventHandler, memo, useMemo, useRef } from "react";
import { ReactEditor } from "slate-react";
import { useUser } from "@stores/UserStore/index";
import { chatActions, useChatStore } from "@stores/ChatStore/index";
import { useCachedUser } from "@stores/CachedUserStore/index";
import { useModal } from "@stores/ModalStore/index";
import UsersTypingContainer from "./UsersTypingContainer";
import FileUploadContainer from "./FileUploadContainer";
import ChangeChatColorModal from "./ChangeChatColorModal";
import MarkdownEditor from "./MarkdownEditor";
import { clearEditor, getEditorContent, isComposingKey, isTouchDevice, withFlushedInput } from "./MarkdownEditor/utils";
import styles from "../chat.module.scss";

import { InputContainerProps } from "../chat.d";
import { PermissionTypeEnum } from "@blacket/types";

export default memo(function InputContainer({ placeholder }: InputContainerProps) {
    const { user } = useUser();

    const { sendMessage, startTyping, setReplyingTo, setEditing } = chatActions;
    const replyingToAuthorId = useChatStore((s) => s.replyingTo?.authorId);
    const isReplying = replyingToAuthorId !== undefined;
    const replyingToUsername = useCachedUser((s) => replyingToAuthorId === undefined ? undefined : s.cachedUsersById.get(replyingToAuthorId)?.username);

    const editorRef = useRef<ReactEditor | null>(null);
    const isTouch = useMemo(isTouchDevice, []);

    if (!user) return null;

    const send = () => {
        const editor = editorRef.current;
        if (!editor) return;

        withFlushedInput(editor, () => {
            const content = getEditorContent(editor);
            if (content.replace(/\s/g, "").length === 0) return;

            sendMessage(content);

            clearEditor(editor);
        });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.repeat || isComposingKey(e)) return;

        switch (e.key) {
            case "Enter": {
                if (!e.shiftKey && !isTouch) {
                    e.preventDefault();

                    send();
                }

                break;
            }
            case "ArrowUp": {
                const editor = editorRef.current;
                const { messages, editing } = useChatStore.getState();
                if (!editor || editing || getEditorContent(editor) !== "") return;

                e.preventDefault();

                const lastMessage = messages.find((message) => message.authorId === user.id);
                if (!lastMessage) return;

                setEditing(lastMessage);

                break;
            }
        }
    };

    const openColorPickerModal = () => useModal.getState().createModal(<ChangeChatColorModal />);

    return (
        <div className={styles.messageForm}>
            <UsersTypingContainer />

            <div
                style={{
                    position: "absolute",
                    bottom: "99%"
                }}
            ></div>

            <div style={{
                transform: isReplying ? "rotateX(0)" : "rotateX(90deg)",
                transformOrigin: "bottom",
                transition: "transform 0.2s ease",
                overflow: "hidden"
            }} className={styles.aboveInputContainer}>
                <div>Replying to <b>{replyingToUsername ?? ""}</b></div>
                <i className="fas fa-times" onClick={() => setReplyingTo(null)} />
            </div>

            <div className={styles.leftInputButtonsContainer}>
                {user.hasPermission(PermissionTypeEnum.UPLOAD_FILES_SMALL) && <FileUploadContainer />}
            </div>

            <MarkdownEditor
                className={styles.messageInput}
                color={user.settings.chatColor || undefined}
                placeholder={placeholder}
                spellCheck
                // focusing on load would pop the keyboard up on phones
                autoFocus={!isTouch}
                onInput={() => startTyping()}
                onKeyDown={handleKeyDown as unknown as KeyboardEventHandler}
                getEditor={(editor) => editorRef.current = editor}
            />

            <div className={styles.rightInputButtonsContainer}>
                {user.hasPermission(PermissionTypeEnum.USE_CHAT_COLORS) && <div className={styles.inputButton} onClick={openColorPickerModal}>
                    <i className="fas fa-paint-brush" />
                </div>}

                {/* preventDefault on mousedown keeps focus in the editor, so tapping send doesn't close the keyboard */}
                <div className={styles.inputButton} onMouseDown={(e) => e.preventDefault()} onClick={send}>
                    <i className="fas fa-paper-plane" />
                </div>
            </div>
        </div>
    );
});
