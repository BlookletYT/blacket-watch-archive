import { useEffect, useRef, useState } from "react";
import { Blook, ImageOrVideo, RarityLabel } from "@components/index";
import { useResource } from "@stores/ResourceStore/index";
import { useData } from "@stores/DataStore/index";
import { useAudio } from "@stores/AudioStore/index";
import { useInsanePull } from "@stores/InsanePullStore/index";
import { useLoadedConfig } from "@stores/ConfigStore/index";
import { getBlookChance } from "@functions/blacket/blookChance";
import Textfit from "react-textfit";
import combineClasses from "@functions/core/combineClasses";
import { ASSETS } from "@constants/index";
import styles from "../packOpener.module.scss";

import { OpenPackBlookProps } from "../packOpener.d";
import { RarityAnimationTypeEnum } from "@blacket/types";

export default function OpenPackBlook({ userBlook, animate = false, isNew }: OpenPackBlookProps) {
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);
    const getBlookById = useData((s) => s.getBlookById);
    const getRarityById = useData((s) => s.getRarityById);
    const playSound = useAudio((s) => s.playSound);
    const isPlaying = useInsanePull((s) => s.isPlaying);
    const { baseShinyChance } = useLoadedConfig();

    const blook = getBlookById(userBlook.blookId);
    const rarity = blook && getRarityById(blook.rarityId);

    let delay = 0;

    if (
        rarity?.animationType === RarityAnimationTypeEnum.CHROMA ||
        rarity?.animationType === RarityAnimationTypeEnum.DIVINE
    ) delay = 500;

    const [show, setShow] = useState(delay === 0);

    const isPlayingRef = useRef(isPlaying);

    useEffect(() => {
        isPlayingRef.current = isPlaying;
    }, [isPlaying]);

    useEffect(() => {
        if (!animate || !rarity) return;

        const showFunction = () => {
            setShow(true);

            if (userBlook.shiny) setTimeout(() => {
                playSound("shiny");
            }, 500);
        };

        if (delay > 0) {
            const timeout = setTimeout(() => {
                if (!isPlayingRef.current) showFunction();
                else {
                    const checkPlaying = () => {

                        if (!isPlayingRef.current) setTimeout(showFunction, 700);
                        else setTimeout(checkPlaying, 100);
                    };

                    checkPlaying();
                }
            }, delay);

            return () => clearTimeout(timeout);
        } else {
            showFunction();
        }
    }, [delay, animate]);

    if (!blook || !rarity || !show) return null;

    return (
        <div
            className={combineClasses([styles.openPackBlookContainer, animate && styles.openPackBlookContainerAnimation1])}>
            <ImageOrVideo src={resourceIdToPath(blook.backgroundId)} className={styles.openPackBlookBackground} />

            {userBlook.shiny && <img className={styles.shinySunburst} src={ASSETS.SUNBURST} />}

            <div className={styles.openPackBlookBlook}>
                <Blook
                    shiny={userBlook.shiny}
                    src={resourceIdToPath(blook.imageId)}
                    big={blook.isBig}
                />
            </div>
            <div className={styles.openPackBlookTopText}>
                <Textfit className={styles.openPackBlookBlookText} mode="single" min={0} max={40}>
                    {blook.name}
                </Textfit>
                <div className={styles.openPackBlookRarityContainer}>
                    <div className={styles.openPackBlookRarityLabel}>
                        <RarityLabel text={rarity.name} backgroundColor={rarity.color} />
                    </div>

                    {userBlook.shiny && <>
                        <div className={styles.openPackBlookRarityDivider} />

                        <div className={styles.openPackBlookRarityLabel}>
                            <RarityLabel text={"Shiny"} backgroundColor={"shiny"} />
                        </div>
                    </>}
                </div>
            </div>
            <div className={styles.openPackBlookBottomText}>
                {getBlookChance(blook.chance, userBlook.shiny, baseShinyChance)}%{isNew ? " - NEW!" : ""}
            </div>
            <div className={styles.openPackBlookShadow} />
        </div >
    );
}
