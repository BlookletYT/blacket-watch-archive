import combineClasses from "@functions/core/combineClasses";
import styles from "./toggleButton.module.scss";

import { ToggleButtonProps } from "./toggleButton.d";

export default function ToggleButton({ active = false, icon, className = "", onClick, onKeyDown, children, ...props }: ToggleButtonProps) {
    return (
        <div
            className={combineClasses([styles.toggleButton, className])}
            data-active={active}
            role="button"
            tabIndex={0}
            aria-pressed={active}
            onClick={onClick}
            onKeyDown={(e) => {
                onKeyDown?.(e);

                if (e.defaultPrevented || !onClick) return;
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.currentTarget.click();
                }
            }}
            {...props}
        >
            {icon && <i className={icon} />}
            {children}
        </div>
    );
}
