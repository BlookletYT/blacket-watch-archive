import { useState } from "react";
import { useData } from "@stores/DataStore/index";
import { Button, PageHeader, SidebarBody } from "@components/index";
import PackStage from "./components/PackStage";
import PackTile from "./components/PackTile";
import styles from "../../../Market/market.module.scss";

import { Pack } from "@blacket/types";

// the only pack with a 3d texture so far, so every pack here wears it. a real one needs a pack's front and back side by
// side in one image, the pack's normal image won't fit the model
const TEST_TEXTURE_PATH = "/content/test/bottest.png";

// how many times to repeat the packs, to see what a page with a lot of them is like
const REPEAT_OPTIONS = [1, 10];

// a copy of the market's layout to try out Pack3D in, click a pack to open the page for testing its animations
export default function DesignToolsPacks() {
    const packs = useData((s) => s.packs);

    const [openPack, setOpenPack] = useState<Pack | null>(null);
    const [repeat, setRepeat] = useState<number>(REPEAT_OPTIONS[0]);

    const texture = window.constructCDNUrl(TEST_TEXTURE_PATH);
    const enabledPacks = packs.filter((pack) => pack.enabled);

    return (
        <>
            <SidebarBody pushOnMobile={true}>
                <PageHeader>3D Packs</PageHeader>

                <div style={{ margin: "0 5%" }}>
                    <Button.LittleButton onClick={() => setRepeat(repeat === REPEAT_OPTIONS[0] ? REPEAT_OPTIONS[1] : REPEAT_OPTIONS[0])}>
                        Showing x{repeat}
                    </Button.LittleButton>

                    <div className={styles.packsWrapper}>
                        {Array.from({ length: repeat }, (_, i) => enabledPacks.map((pack) => (
                            <PackTile key={`${pack.id}-${i}`} pack={pack} texture={texture} onClick={() => setOpenPack(pack)} />
                        )))}
                    </div>
                </div>
            </SidebarBody>

            {openPack && <PackStage pack={openPack} texture={texture} onClose={() => setOpenPack(null)} />}
        </>
    );
}
