import { memo, useRef, useEffect } from "react";
import { gainToDb } from "tone";
import { useResource } from "@stores/ResourceStore/index";
import { useAudio } from "@stores/AudioStore/index";
import { ImageOrVideo } from "@components/index";
import Pack3D from "@components/Pack3D/index";
import { TILE_TEXTURE_WIDTH } from "@components/Pack3D/packConstants";
import { ASSETS } from "@constants/index";
import styles from "../market.module.scss";

import { PackProps } from "../market.d";

// one mousemove listener and one frame for every pack on the page, instead of one of each per pack
const pointerSubscribers = new Set<(x: number, y: number) => void>();
let pointerFrame = 0;
let pointerX = 0;
let pointerY = 0;

const flushPointer = () => {
    pointerFrame = 0;

    for (const subscriber of pointerSubscribers) subscriber(pointerX, pointerY);
};

const onPointerMove = (e: MouseEvent) => {
    pointerX = e.clientX;
    pointerY = e.clientY;

    if (!pointerFrame) pointerFrame = requestAnimationFrame(flushPointer);
};

const subscribeToPointer = (subscriber: (x: number, y: number) => void) => {
    if (pointerSubscribers.size === 0) window.addEventListener("mousemove", onPointerMove);

    pointerSubscribers.add(subscriber);

    return () => {
        pointerSubscribers.delete(subscriber);
        if (pointerSubscribers.size > 0) return;

        window.removeEventListener("mousemove", onPointerMove);

        if (pointerFrame) cancelAnimationFrame(pointerFrame);
        pointerFrame = 0;
    };
};

function Pack({ pack, ambienceEnabled = true, paused = false, hidden = false, onSelect, style, ...props }: PackProps) {
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);
    const getSound = useAudio((s) => s.getSound);
    const playSound = useAudio((s) => s.playSound);

    const packRef = useRef<HTMLDivElement>(null);
    const ambienceIdRef = useRef<string>(`pack-ambience-${pack.id}`);

    useEffect(() => {
        if (!ambienceEnabled || hidden) return;

        const update = async (x: number, y: number) => {
            if (!packRef.current) return;

            const rect = packRef.current.getBoundingClientRect();
            const dx = x - (rect.left + rect.width / 2);
            const dy = y - (rect.top + rect.height / 2);
            const dist = Math.sqrt(dx * dx + dy * dy);
            const volume = dist < 180 ? 1 - dist / 180 : 0;

            const sound = await getSound(ambienceIdRef.current);
            if (sound) {
                if (sound.state === "stopped") await playSound(ambienceIdRef.current);

                sound.volume.value = gainToDb(volume * 0.1);
            }
        };

        return subscribeToPointer(update);
    }, [ambienceEnabled, hidden, getSound, playSound]);

    const onHover = () => playSound("tick");

    return (
        <div
            ref={packRef}
            className={styles.packContainer}
            onClick={onSelect ? () => onSelect(pack) : undefined}
            onMouseEnter={onHover}
            style={hidden ? { ...style, display: "none" } : style}
            {...props}
        >
            <ImageOrVideo className={styles.packBackground} src={resourceIdToPath(pack.backgroundId)} />

            <div className={styles.packImageHolder}>
                <Pack3D lazy texture={resourceIdToPath(pack.imageId)} textureWidth={TILE_TEXTURE_WIDTH} packWidth={150} rotation={10} mode="hover" hoverArea="element" paused={paused} />
            </div>

            <div className={styles.bottomLeftText}>
                <img src={ASSETS.ICONS.TOKEN} alt="Token Icon" />
                {pack.price.toLocaleString()}
            </div>
        </div>
    );
}

export default memo(Pack);
