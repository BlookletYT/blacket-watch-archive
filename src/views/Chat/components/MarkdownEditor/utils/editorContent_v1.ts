import { Editor, Element, Text, Transforms } from "slate";
import { ReactEditor } from "slate-react";

import { ElementType } from "../../../chat.d";

export const getEditorContent = (editor: Editor) => editor.children
    .map((paragraph) => Element.isElement(paragraph)
        ? paragraph.children.map((child: any) => child.type === ElementType.MENTION ? `<@${child.user.id}>` : Text.isText(child) ? child.text : "").join("")
        : "")
    .join("\n")
    .trim();

export const clearEditor = (editor: Editor) => {
    Transforms.delete(editor, { at: { anchor: Editor.start(editor, []), focus: Editor.end(editor, []) } });
    Transforms.setNodes(editor, { type: "paragraph" } as Partial<Element>, { at: [0] });
    Transforms.select(editor, Editor.start(editor, []));
};

export const withFlushedInput = (editor: ReactEditor, callback: () => void) => {
    if (ReactEditor.isComposing(editor)) {
        ReactEditor.blur(editor);
        ReactEditor.focus(editor);
    }

    if (ReactEditor.androidPendingDiffs(editor)?.length) {
        ReactEditor.androidScheduleFlush(editor);

        setTimeout(callback);
    } else callback();
};

export const isComposingKey = (e: { nativeEvent?: KeyboardEvent, isComposing?: boolean, keyCode?: number; }) =>
    e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229;

export const isTouchDevice = () => window.matchMedia("(pointer: coarse)").matches;
