import { HTMLAttributes, ReactNode } from "react";
import { ClientMessage } from "@stores/ChatStore/chatStore";
import { PublicUser } from "@blacket/types";
import { Marks } from "@functions/blacket/parseMarkdown";

export enum ElementType {
    MENTION = "mention"
}

export interface ChatMessagesContainerProps extends HTMLAttributes<HTMLUListElement> {
    aboveInput: boolean;
}

export interface ChatMessageProps {
    message: ClientMessage;
    newUser: boolean;
    mentionsMe: boolean;
    isEditing: boolean;
}

export interface AreYouSureLinkModalProps {
    link: string;
}

export interface MarkdownEditorProps extends HTMLAttributes<HTMLDivElement> {
    content?: ReactNode;
    color?: string;
    placeholder?: string;
    getEditor?: (editor: any) => void;
}

export interface MessageMarkdownProps {
    content: string;
    color?: string;
    className?: string;
}

export interface ElementProps {
    attributes: any;
    children: any;
    element: any;
}

export interface MentionElementProps extends ElementProps {
    element: {
        user: PublicUser;
    };
}

export interface Leaf {
    text: string;
    marks?: Marks;

    syntax?: boolean;
    link?: boolean;
    mention?: boolean;
}

export interface LeafProps {
    attributes: any;
    children: any;
    leaf: Leaf;
}

export interface InputContainerProps {
    placeholder: string;
    maxLength: number;
}
