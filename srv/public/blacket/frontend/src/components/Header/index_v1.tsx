import { Link } from "react-router-dom";
import { useUserStore } from "@stores/UserStore/index";
import { useLoadedConfig } from "@stores/ConfigStore/index";
import combineClasses from "@functions/core/combineClasses";
import styles from "./header.module.scss";

import { HeaderProps } from "./header.d";

export default function Header({ noLink, right, glass = false }: HeaderProps) {
    const user = useUserStore((s) => s.user);
    const config = useLoadedConfig();

    return (
        <div className={styles.headerContainer}>
            <div className={combineClasses([styles.header, glass && styles.glass])}>
                <Link className={styles.headerLeft} to={!noLink ? user ? "/dashboard" : "/" : window.location.pathname}>{config.name}</Link>
                {right && <Link className={styles.headerRight} to={right.link}>{right.text}</Link>}
            </div>
        </div>
    );
}
