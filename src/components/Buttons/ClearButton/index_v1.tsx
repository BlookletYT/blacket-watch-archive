import { Link } from "react-router-dom";
import combineClasses from "@functions/core/combineClasses";
import styles from "./clearButton.module.scss";

import { ClearButtonProps } from "./clearButton.d";

export default function ClearButton({ to, className = "", children, ...props }: ClearButtonProps) {
    if (!to) return <div className={combineClasses([styles.clearButton, className])} role="button" {...props}>{children}</div>;
    else return <Link to={to} className={combineClasses([styles.clearButton, className])} {...props}>{children}</Link>;
}
