import { useMemo } from "react";
import { useData } from "@stores/DataStore/index";
import { useResource } from "@stores/ResourceStore/index";
import { Blook } from "@components/index";
import styles from "../home.module.scss";

const SHELF_BLOOK_COUNT = 28;

export default function BlookShelf() {
    const blooks = useData((s) => s.blooks);
    const packs = useData((s) => s.packs);
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);

    const shelfBlooks = useMemo(() => {
        const enabledPackIds = new Set(packs.filter((pack) => pack.enabled && !pack.hidden).map((pack) => pack.id));
        const pool = blooks.filter((blook) => blook.packId !== null && enabledPackIds.has(blook.packId));

        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));

            [pool[i], pool[j]] = [pool[j], pool[i]];
        }

        return pool.slice(0, SHELF_BLOOK_COUNT);
    }, [blooks, packs]);

    // the row is rendered twice so the scroll can loop without a visible seam
    const group = (hidden: boolean) => (
        <div className={styles.shelfGroup} aria-hidden={hidden}>
            {shelfBlooks.map((blook) => (
                <div key={blook.id} className={styles.shelfBlook}>
                    <Blook
                        src={resourceIdToPath(blook.imageId)}
                        alt={blook.name}
                        draggable={false}
                    />
                </div>
            ))}
        </div>
    );

    return (
        <section className={styles.shelf}>
            <div className={styles.shelfTrack}>
                <div className={styles.shelfRow}>
                    {group(false)}
                    {group(true)}
                </div>
            </div>
        </section>
    );
}
