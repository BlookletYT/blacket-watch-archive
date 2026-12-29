import { memo, useEffect, useState } from "react";
import { Loader, Username } from "@components/index";
import { formatTimeRemaining } from "@functions/blacket/formatTime";
import styles from "../market.module.scss";

import { BoosterContainerProps, TimeRemainingStrings } from "../market.d";

const remaining = (booster?: { expiresAt: Date | string; } | null) => booster ? formatTimeRemaining(new Date(booster.expiresAt)) : "";

const computeStrings = (boosters: BoosterContainerProps["boosters"]): TimeRemainingStrings => ({
    global: { chance: remaining(boosters?.global.chance), shiny: remaining(boosters?.global.shiny) },
    personal: { chance: remaining(boosters?.personal.chance), shiny: remaining(boosters?.personal.shiny) }
});

const sameStrings = (a: TimeRemainingStrings, b: TimeRemainingStrings) =>
    a.global.chance === b.global.chance && a.global.shiny === b.global.shiny
    && a.personal.chance === b.personal.chance && a.personal.shiny === b.personal.shiny;

function BoosterContainer({ boosters }: BoosterContainerProps) {
    const [timeRemainingStrings, setTimeRemainingStrings] = useState<TimeRemainingStrings>(() => computeStrings(boosters));

    useEffect(() => {
        setTimeRemainingStrings((prev) => {
            const next = computeStrings(boosters);
            return sameStrings(prev, next) ? prev : next;
        });

        if (!boosters || (!boosters.global.chance && !boosters.global.shiny && !boosters.personal.chance && !boosters.personal.shiny)) return;

        const interval = setInterval(() => setTimeRemainingStrings((prev) => {
            const next = computeStrings(boosters);
            return sameStrings(prev, next) ? prev : next;
        }), 1000);

        return () => clearInterval(interval);
    }, [boosters]);

    return (
        <div className={styles.boosterContainer}>
            <div className={styles.boosterText}>
                {!boosters && <Loader noModal style={{ transform: "scale(0.8)", marginLeft: "25px" }} />}

                {boosters && <>
                    <div>
                        {boosters.personal.chance && <>You have {boosters.personal.chance.multiplier}x better odds to find rares! This booster expires in {timeRemainingStrings.personal.chance}. <br /></>}
                        {boosters.global.chance ? <div style={{ display: "flex", flexDirection: "row", gap: 5 }}>
                            <Username user={boosters.global.chance.user!} /> is boosting your odds by {boosters.global.chance.multiplier}x to find rares! This booster expires in {timeRemainingStrings.global.chance}.
                        </div> : "No ongoing global chance booster."}
                    </div>

                    <div>
                        {boosters.personal.shiny && <>You have {boosters.personal.shiny.multiplier}x better odds to find shinies! This booster expires in {timeRemainingStrings.personal.shiny}. <br /></>}
                        {boosters.global.shiny ? <>
                            <Username user={boosters.global.shiny.user!} /> is boosting your odds by {boosters.global.shiny.multiplier}x to find shinies! This booster expires in {timeRemainingStrings.global.shiny}.
                        </> : "No ongoing global shiny booster."}
                    </div>
                </>}
            </div>
        </div>
    );
}

export default memo(BoosterContainer);
