import { BaseRange, Node, Path, Text } from "slate";
import { flattenMarkdown, parseMarkdown } from "@functions/blacket/parseMarkdown";

import { Leaf } from "../../chat.d";

type Decoration = BaseRange & Omit<Leaf, "text">;

export default function decorate([node, path]: [Node, Path]): Decoration[] {
    if (!Text.isText(node) || !node.text) return [];

    return flattenMarkdown(parseMarkdown(node.text)).map((segment) => ({
        anchor: { path, offset: segment.start },
        focus: { path, offset: segment.end },
        marks: segment.marks,
        syntax: segment.kind === "syntax" || undefined,
        link: segment.kind === "link" || undefined,
        mention: segment.kind === "mention" || undefined
    }));
}
