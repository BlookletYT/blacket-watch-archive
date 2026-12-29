import { parseColor } from "@functions/blacket/parseColor";
import { useData } from "@stores/DataStore/index";
import combineClasses from "@functions/core/combineClasses";
import styles from "./title.module.scss";

import { TitleProps } from "./title.d";

export default function Title({ title, className, style = {}, ...props }: TitleProps) {
    const getTitleById = useData((s) => s.getTitleById);
    const fontIdToName = useData((s) => s.fontIdToName);

    const t = typeof title === "number" ? getTitleById(title) : title;
    if (!t) return null;

    const gradientStyle = parseColor(t.color);

    return <span
        className={combineClasses([className, styles.title, t.color === "rainbow" && "rainbow"])}
        style={{
            color: t.color,
            fontFamily: fontIdToName(t.fontId!),
            fontWeight: t.bold ? "bold" : "normal",
            fontStyle: t.italic ? "italic" : "normal",
            textDecoration: t.underline ? "underline" : "none",
            ...style,
            ...gradientStyle
        }}
        {...props}
    >
        {t.name}
    </span>;
}
