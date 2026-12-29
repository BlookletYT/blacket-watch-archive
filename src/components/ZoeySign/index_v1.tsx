import Textfit from "react-textfit";
import combineClasses from "@functions/core/combineClasses";
import { ASSETS } from "@constants/index";
import styles from "./zoeySign.module.scss";

import { ZoeySignProps } from "./zoeySign.d";

export default function ZoeySign({ children, ...props }: ZoeySignProps) {
    return (
        <div className={combineClasses([styles.imageContainer, props.className])} {...props}>
            <Textfit className={styles.textOverlay} mode="single">
                {children}
            </Textfit>

            <img className={styles.image} src={ASSETS.ZOEY.SIGN} alt={`zoey holding sign saying ${children?.toString()}`} draggable={false} />
        </div>
    );
}
