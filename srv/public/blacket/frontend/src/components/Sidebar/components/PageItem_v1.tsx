import { CSSProperties, memo, useCallback } from "react";
import { Link } from "react-router-dom";
import combineClasses from "@functions/core/combineClasses";
import styles from "../sidebar.module.scss";

import { PageItemProps } from "../sidebar.d";

export default memo(function PageItem({ page, active, notification, collapsed, onClick, ...props }: PageItemProps) {
    const handleClick = useCallback(() => {
        onClick?.();
    }, [onClick]);

    return (
        <Link
            data-active={active}
            className={styles.page}
            to={page.link}
            onClick={handleClick}
            title={collapsed ? page.text : undefined}
            {...props}
        >
            <i className={combineClasses([styles.pageIcon, page.icon])} />
            <div
                className={styles.pageText}
                style={{ "--page-text-base-size": `${page.textSizeOverride || 20}px` } as CSSProperties}
            >
                {page.text}
            </div>

            {!!notification && (
                <div className={styles.notificationIndicator} data-collapsed={collapsed}>
                    <div>{notification}</div>
                </div>
            )}
        </Link>
    );
});
