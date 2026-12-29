import { memo } from "react";
import { useUserStore } from "@stores/UserStore/index";
import { ASSETS } from "@constants/index";
import styles from "../topRight.module.scss";

import { BalanceProps, BalanceType } from "../topRight.d";

const BALANCE_ICONS: Record<BalanceType, string> = {
    tokens: ASSETS.ICONS.TOKEN,
    diamonds: ASSETS.ICONS.DIAMOND,
    crystals: ASSETS.ICONS.CRYSTAL,
    experience: ASSETS.ICONS.EXPERIENCE
};

export default memo(function Balance({ type }: BalanceProps) {
    const amount = useUserStore((s) => s.user?.[type] ?? 0);

    return (
        <div className={styles.balance}>
            <img src={BALANCE_ICONS[type]} draggable={false} />
            {amount.toLocaleString()}
        </div>
    );
});
