import { Link } from "react-router-dom";
import combineClasses from "@functions/core/combineClasses";
import normalStyles from "./genericButton.module.scss";
import vhStyles from "./genericButtonVh.module.scss";

import { GenericButtonProps } from "./genericButton.d";

export default function GenericButton({ to, icon, className = "", type = "button", backgroundColor, useVhStyles = false, viewTransition, children, ...props }: GenericButtonProps) {
    const styles = useVhStyles ? vhStyles : normalStyles;

    if (!to) return (
        <button className={combineClasses([styles.button, className])} type={type} {...props}>
            {/* <div className={styles.buttonShadow} /> */}
            <div style={{ background: backgroundColor && backgroundColor }} className={styles.buttonEdge} />
            <div style={{ background: backgroundColor && backgroundColor }} className={styles.buttonInside}>
                {icon && <i className={combineClasses([styles.buttonInsideIcon, icon])} />}
                {children}
            </div>
        </button>
    );
    else return (
        <Link to={to} className={combineClasses([styles.button, className])} viewTransition={viewTransition} {...props}>
            {/* <div className={styles.buttonShadow} /> */}
            <div style={{ background: backgroundColor && backgroundColor }} className={styles.buttonEdge} />
            <div style={{ background: backgroundColor && backgroundColor }} className={styles.buttonInside}>
                {icon && <i className={combineClasses([styles.buttonInsideIcon, icon])} />}
                {children}
            </div>
        </Link>
    );
}
