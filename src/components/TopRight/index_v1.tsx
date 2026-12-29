import { useEffect, memo, useMemo } from "react";
import { useUserStore } from "@stores/UserStore/index";
import { Balance, UserDropdown } from "./components/index";
import styles from "./topRight.module.scss";

import { TopRightProps } from "./topRight.d";

export default memo(function TopRight({ content, desktopOnly = false }: TopRightProps) {
    const hasUser = useUserStore((s) => !!s.user);

    const showExperience = useMemo(() => content.includes("experience"), [content]);
    const showCrystals = useMemo(() => content.includes("crystals"), [content]);
    const showDiamonds = useMemo(() => content.includes("diamonds"), [content]);
    const showTokens = useMemo(() => content.includes("tokens"), [content]);

    useEffect(() => {
        document.body.setAttribute("has-top-right", "true");

        return () => {
            document.body.removeAttribute("has-top-right");
        };
    }, []);

    if (!hasUser) return null;

    return (
        <div className={styles.container} data-desktop-only={desktopOnly}>
            {showExperience && <Balance type="experience" />}
            {showCrystals && <Balance type="crystals" />}
            {showDiamonds && <Balance type="diamonds" />}
            {showTokens && <Balance type="tokens" />}

            <UserDropdown />
        </div>
    );
}, (prevProps, nextProps) => {
    return (
        prevProps.content === nextProps.content &&
        prevProps.desktopOnly === nextProps.desktopOnly
    );
});
