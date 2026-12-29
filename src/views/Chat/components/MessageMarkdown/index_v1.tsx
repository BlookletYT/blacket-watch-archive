import { CSSProperties, Fragment, memo, ReactNode, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCachedUser } from "@stores/CachedUserStore/index";
import { useModal } from "@stores/ModalStore/index";
import AreYouSureLinkModal from "../AreYouSureLinkModal";
import { flattenMarkdown, marksToStyle, parseMarkdown, Segment } from "@functions/blacket/parseMarkdown";

import { MessageMarkdownProps } from "../../chat.d";

function Mention({ userId }: { userId: string; }) {
    const navigate = useNavigate();
    const addCachedUser = useCachedUser((s) => s.addCachedUser);
    const user = useCachedUser((s) => s.cachedUsersById.get(userId));

    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        addCachedUser(userId).catch(() => setNotFound(true));
    }, [userId]);

    if (notFound) return <span className="mention">@Unknown User</span>;

    const loaded = user && user.username !== userId;

    return (
        <span
            className="mention"
            data-mention
            onClick={() => loaded && navigate(`/dashboard?name=${user.username}`)}
        >
            @{loaded ? user.username : "..."}
        </span>
    );
}

function Link({ url, style }: { url: string, style: CSSProperties }) {
    return (
        <a
            href={url}
            style={style}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
                e.preventDefault();

                useModal.getState().createModal(<AreYouSureLinkModal link={url} />);
            }}
        >
            {url}
        </a>
    );
}

function renderSegment(segment: Segment, i: number): ReactNode {
    switch (segment.kind) {
        case "syntax": return null;
        case "mention": return <Mention key={i} userId={segment.userId} />;
        case "link": return <Link key={i} url={segment.url} style={marksToStyle(segment.marks)} />;
        case "text": return Object.keys(segment.marks).length
            ? <span key={i} style={marksToStyle(segment.marks)}>{segment.text}</span>
            : <Fragment key={i}>{segment.text}</Fragment>;
    }
}

export default memo(function MessageMarkdown({ content, color, className }: MessageMarkdownProps) {
    const segments = useMemo(() => flattenMarkdown(parseMarkdown(content)), [content]);

    return <span className={className} style={{ color }}>{segments.map(renderSegment)}</span>;
});
