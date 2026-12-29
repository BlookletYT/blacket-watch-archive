import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import { useUserStore } from "@stores/UserStore/index";
import { processMarkdownTokens } from "./functions/index";

import { MarkdownProps } from "./markdown.d";

const REHYPE_PLUGINS = [rehypeRaw];
const REMARK_PLUGINS = [remarkGfm, remarkBreaks];

export default function Markdown({ userOverride, children }: MarkdownProps) {
    const usesUsername = typeof children !== "string" || children.includes("{username}");
    const user = useUserStore((s) => usesUsername ? s.user : null);

    const currentUser = userOverride ?? user;

    return (
        <ReactMarkdown
            rehypePlugins={REHYPE_PLUGINS}
            remarkPlugins={REMARK_PLUGINS}
            components={{
                p({ children }) {
                    return <p>{processMarkdownTokens(children, currentUser ?? undefined)}</p>;
                }
            }}
        >
            {children}
        </ReactMarkdown>
    );
}
