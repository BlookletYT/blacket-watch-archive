import { CSSProperties } from "react";

interface Span {
    start: number;
    end: number;
}

export type FormatType = "bold" | "italic" | "underline" | "strikethrough";

export type MarkdownNode =
    | Span & { type: "text", text: string; }
    | Span & { type: "escape", char: string; }
    | Span & { type: "link", url: string; }
    | Span & { type: "mention", userId: string; }
    | Span & { type: FormatType, innerStart: number, innerEnd: number, children: MarkdownNode[]; }
    | Span & { type: "color", color: string, innerStart: number, innerEnd: number, children: MarkdownNode[]; };

type FormatRule = {
    kind: "format";
    trigger: string;
    regex: RegExp;
    delimiter: (match: RegExpExecArray) => number;
    inner: (match: RegExpExecArray) => string;
    wrapItalic?: boolean;
    build: (match: RegExpExecArray, children: MarkdownNode[], span: Span & { innerStart: number, innerEnd: number; }) => MarkdownNode | null;
};

type LeafRule = {
    kind: "leaf";
    trigger: string;
    regex: RegExp;
    build: (match: RegExpExecArray, span: Span) => MarkdownNode | null;
};

const TRAILING_PUNCTUATION = /[.,!?;:'")\]]+$/;

const format = (type: FormatType, trigger: string, regex: RegExp, delimiterLength: number, wrapItalic = false): FormatRule => ({
    kind: "format",
    trigger,
    regex,
    wrapItalic,
    delimiter: () => delimiterLength,
    inner: (m) => m[1],
    build: (_, children, span) => ({ type, children, ...span })
});

const RULES: (FormatRule | LeafRule)[] = [
    // backslash escape: \* \_ \~ \< \\ render the character literally
    {
        kind: "leaf",
        trigger: "\\",
        regex: /\\([*_~<\\])/y,
        build: (m, span) => ({ type: "escape", char: m[1], ...span })
    },
    {
        kind: "leaf",
        trigger: "<",
        regex: /<@(\d+)>/y,
        build: (m, span) => ({ type: "mention", userId: m[1], ...span })
    },
    {
        kind: "format",
        trigger: "<",
        regex: /<(#?[a-zA-Z0-9]+)>([\s\S]+?)<\1>/y,
        delimiter: (m) => m[1].length + 2,
        inner: (m) => m[2],
        build: (m, children, span) => CSS.supports("color", m[1])
            ? { type: "color", color: m[1], children, ...span }
            : null
    },
    {
        kind: "leaf",
        trigger: "h",
        regex: /https?:\/\/[^\s<>"'`]+/y,
        build: (m, span) => {
            const url = m[0].replace(TRAILING_PUNCTUATION, "");

            return { type: "link", url, start: span.start, end: span.start + url.length };
        }
    },
    format("bold", "*", /\*\*\*([\s\S]+?)\*\*\*/y, 3, true),
    format("bold", "*", /\*\*([\s\S]+?)\*\*/y, 2),
    format("italic", "*", /\*(?!\*)([\s\S]+?)\*(?!\*)/y, 1),
    format("underline", "_", /__([\s\S]+?)__/y, 2),
    format("strikethrough", "~", /~~([\s\S]+?)~~/y, 2)
];

const TRIGGERS = new Set(RULES.map((rule) => rule.trigger));

// tries one rule at position `i`, returns the node it produces or null
function matchRule(rule: FormatRule | LeafRule, input: string, i: number, offset: number): MarkdownNode | null {
    rule.regex.lastIndex = i;
    const match = rule.regex.exec(input);
    if (!match) return null;

    const start = offset + i;
    const end = start + match[0].length;

    if (rule.kind === "leaf") return rule.build(match, { start, end });

    const delimiter = rule.delimiter(match);
    const innerStart = start + delimiter;
    const innerEnd = end - delimiter;
    let children = parseMarkdown(rule.inner(match), innerStart);

    if (rule.wrapItalic) children = [{ type: "italic", children, start: innerStart - 1, end: innerEnd + 1, innerStart, innerEnd }];

    return rule.build(match, children, { start, end, innerStart, innerEnd });
}

// `offset` is where `input` starts inside the full message, so nested nodes get absolute positions
export function parseMarkdown(input: string, offset = 0): MarkdownNode[] {
    const nodes: MarkdownNode[] = [];
    let bufferStart = 0;
    let i = 0;

    const flush = () => {
        if (i > bufferStart) nodes.push({ type: "text", text: input.slice(bufferStart, i), start: offset + bufferStart, end: offset + i });
    };

    while (i < input.length) {
        let node: MarkdownNode | null = null;

        if (TRIGGERS.has(input[i])) {
            for (const rule of RULES) {
                if (rule.trigger === input[i] && (node = matchRule(rule, input, i, offset))) break;
            }
        }

        if (!node) {
            i++;

            continue;
        }

        flush();
        nodes.push(node);
        i += node.end - node.start;
        bufferStart = i;
    }

    flush();

    return nodes;
}

export interface Marks {
    bold?: boolean;
    italic?: boolean;
    underlined?: boolean;
    strikethrough?: boolean;
    color?: string;
}

export type Segment = Span & { marks: Marks; } & (
    | { kind: "text", text: string; }
    | { kind: "syntax"; }
    | { kind: "link", url: string; }
    | { kind: "mention", userId: string; }
);

const FORMAT_MARKS: Record<FormatType, keyof Marks> = {
    bold: "bold",
    italic: "italic",
    underline: "underlined",
    strikethrough: "strikethrough"
};

export function flattenMarkdown(nodes: MarkdownNode[], marks: Marks = {}, out: Segment[] = []): Segment[] {
    for (const node of nodes) {
        switch (node.type) {
            case "text":
                out.push({ kind: "text", text: node.text, marks, start: node.start, end: node.end });
                break;
            case "escape":
                out.push({ kind: "syntax", marks, start: node.start, end: node.start + 1 });
                out.push({ kind: "text", text: node.char, marks, start: node.start + 1, end: node.end });
                break;
            case "link":
                out.push({ kind: "link", url: node.url, marks, start: node.start, end: node.end });
                break;
            case "mention":
                out.push({ kind: "mention", userId: node.userId, marks: {}, start: node.start, end: node.end });
                break;
            default: {
                const inner: Marks = node.type === "color"
                    ? { ...marks, color: node.color }
                    : { ...marks, [FORMAT_MARKS[node.type]]: true };

                out.push({ kind: "syntax", marks, start: node.start, end: node.innerStart });
                flattenMarkdown(node.children, inner, out);
                out.push({ kind: "syntax", marks, start: node.innerEnd, end: node.end });
            }
        }
    }

    return out;
}

export const marksToStyle = (marks: Marks): CSSProperties => {
    const style: CSSProperties = {};

    if (marks.bold) style.fontWeight = "bold";
    if (marks.italic) style.fontStyle = "italic";
    if (marks.underlined || marks.strikethrough) style.textDecoration = [
        marks.underlined && "underline",
        marks.strikethrough && "line-through"
    ].filter(Boolean).join(" ");
    if (marks.color) style.color = marks.color;

    return style;
};
