import { CSSProperties, useMemo } from "react";
import { useData } from "@stores/DataStore/index";
import { useResource } from "@stores/ResourceStore/index";
import { ImageOrVideo } from "@components/index";
import combineClasses from "@functions/core/combineClasses";
import styles from "../home.module.scss";

export default function RarityLadder() {
    const rarities = useData((s) => s.rarities);
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);

    const ladder = useMemo(() => [...rarities].sort((a, b) => a.priority - b.priority), [rarities]);

    if (ladder.length === 0) return null;

    return (
        <div className={combineClasses([styles.sectionContent, styles.ladder])} aria-hidden>
            {ladder.map((rarity, index) => (
                <div
                    key={rarity.id}
                    className={styles.ladderStep}
                    style={{ "--step": ladder.length > 1 ? index / (ladder.length - 1) : 0 } as CSSProperties}
                >
                    {rarity.color === "rainbow" ? <div
                        className={combineClasses(["rainbowOverlay", styles.ladderIcon])}
                        style={{ "--mask-image": `url(${resourceIdToPath(rarity.imageId)})` } as CSSProperties}
                    /> : <ImageOrVideo
                        className={styles.ladderIcon}
                        src={resourceIdToPath(rarity.imageId)}
                        alt=""
                        draggable={false}
                    />}

                    <div
                        className={combineClasses([styles.ladderColumn, rarity.color === "rainbow" && styles.ladderRainbow])}
                        style={rarity.color === "rainbow" ? undefined : { background: rarity.color }}
                    >
                        <div className={styles.ladderCap} />
                    </div>
                </div>
            ))}
        </div>
    );
}
