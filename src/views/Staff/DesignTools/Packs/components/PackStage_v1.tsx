import { useRef, useState } from "react";
import { useData } from "@stores/DataStore/index";
import { Button } from "@components/index";
import PackOpener from "@components/PackOpener/index";
import type { PackOpenerRef } from "@components/PackOpener/packOpener.d";

import { Pack, RarityAnimationTypeEnum, UserBlook } from "@blacket/types";

interface PackStageProps {
    pack: Pack;
    texture: string;
    onClose: () => void;
}

export default function PackStage({ pack, texture, onClose }: PackStageProps) {
    const rarities = useData((s) => s.rarities);
    const blooks = useData((s) => s.blooks);

    const [ready, setReady] = useState<boolean>(false);
    const [selected, setSelected] = useState<RarityAnimationTypeEnum>(RarityAnimationTypeEnum.COMMON);
    const [pointerMode, setPointerMode] = useState<boolean>(false);

    const packOpenerRef = useRef<PackOpenerRef>(null);

    const play = (type: RarityAnimationTypeEnum) => {
        const typeRarities = rarities.filter((rarity) => rarity.animationType === type);
        let blook = blooks.find((b) => !b.video && typeRarities.some((rarity) => rarity.id === b.rarityId));
        const rarity = typeRarities.find((r) => r.id === blook?.rarityId) ?? typeRarities[0];
        if (type === RarityAnimationTypeEnum.IRIDESCENT) {
            const iridescentBlook = blooks.find((b) => b.video && typeRarities.some((rarity) => rarity.id === b.rarityId));
            if (iridescentBlook) {
                blook = iridescentBlook;
            }
        }

        setSelected(type);

        packOpenerRef.current?.stop();
        packOpenerRef.current?.start({
            type,
            color: rarity?.color ?? "#ffffff",
            userBlook: blook && { blookId: blook.id, shiny: false } as UserBlook
        });
    };

    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    return (
        <PackOpener
            ref={packOpenerRef}
            pack={pack}
            texture={texture}
            mode={pointerMode ? "pointer" : "orbit"}
            debug={true}
            onReady={() => setReady(true)}
            onPackClick={() => play(selected)}
        >
            <div style={{
                position: "absolute",
                top: 10,
                left: "50%",
                transform: "translateX(-50%)",
                zIndex: 100,
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                alignItems: "center",
                gap: 5,
                width: "max-content",
                maxWidth: "95%",
                color: "white"
            }}>
                {Object.values(RarityAnimationTypeEnum).map((type) => <Button.LittleButton key={type} onClick={() => ready && play(type)}>
                    {selected === type ? `> ${type} <` : type}
                </Button.LittleButton>)}

                <Button.LittleButton onClick={() => packOpenerRef.current?.stop(!pointerMode)}>Reset</Button.LittleButton>
                <Button.LittleButton onClick={() => setPointerMode(!pointerMode)}>Pointer: {pointerMode ? "On" : "Off"}</Button.LittleButton>
                <Button.LittleButton onClick={onClose}>Close</Button.LittleButton>

                <div style={{ width: "100%", textAlign: "center", fontSize: 14 }}>
                    {!ready ? "loading model..." : pointerMode
                        ? isTouch
                            ? "hold to tilt, swipe to spin, tap the pack to open, pinch to zoom"
                            : "hover to tilt, drag or flick to spin, click the pack to open, scroll to zoom"
                        : isTouch
                            ? "drag to rotate, pinch to zoom"
                            : "drag to rotate, scroll to zoom, hold E/F to inflate/deflate"}
                </div>
            </div>
        </PackOpener>
    );
}
