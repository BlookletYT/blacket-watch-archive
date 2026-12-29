import { useResource } from "@stores/ResourceStore/index";
import { useAudio } from "@stores/AudioStore/index";
import { ImageOrVideo } from "@components/index";
import Pack3D from "@components/Pack3D/index";
import { TILE_TEXTURE_WIDTH } from "@components/Pack3D/packConstants";
import { ASSETS } from "@constants/index";
import styles from "../../../../Market/market.module.scss";

import { Pack } from "@blacket/types";

interface PackTileProps {
    pack: Pack;
    texture: string;
    onClick: () => void;
}

export default function PackTile({ pack, texture, onClick }: PackTileProps) {
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);
    const playSound = useAudio((s) => s.playSound);

    return (
        <div className={styles.packContainer} onClick={onClick} onMouseEnter={() => playSound("tick")}>
            <ImageOrVideo className={styles.packBackground} src={resourceIdToPath(pack.backgroundId)} />

            <div className={styles.packImageHolder}>
                <Pack3D lazy texture={texture} textureWidth={TILE_TEXTURE_WIDTH} packWidth={148} rotation={10} mode="hover" hoverArea="element" />
            </div>

            <div className={styles.bottomLeftText}>
                <img src={ASSETS.ICONS.TOKEN} alt="Token Icon" />
                {pack.price.toLocaleString()}
            </div>
        </div>
    );
}
