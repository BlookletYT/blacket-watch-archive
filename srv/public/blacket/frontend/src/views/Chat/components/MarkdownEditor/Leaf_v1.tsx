import { marksToStyle } from "@functions/blacket/parseMarkdown";
import { LeafProps } from "../../chat.d";

export default function Leaf({ attributes, children, leaf }: LeafProps) {
    if (leaf.mention) return <span {...attributes} className="mention">{children}</span>;

    const style = marksToStyle({ ...leaf.marks, underlined: leaf.marks?.underlined || leaf.link });
    if (leaf.syntax) style.opacity = 0.5;

    return <span {...attributes} style={style}>{children}</span>;
}
