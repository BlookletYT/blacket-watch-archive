import { LittleButtonProps } from "./littleButton.d";

import combineClasses from "@functions/core/combineClasses";
import styles from "./littleButton.module.scss";

export default function LittleButton({ className = "", children, ...props }: LittleButtonProps) {
    return <div className={combineClasses([styles.littleButton, className])} role="button" {...props}>{children}</div>;
}
