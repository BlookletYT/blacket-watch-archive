import { useState, useEffect, useRef, useCallback } from "react";
import { Tooltip } from "react-tooltip";
import { gainToDb } from "tone";
import { useLoading } from "@stores/LoadingStore";
import { useUser } from "@stores/UserStore/index";
import { useResource } from "@stores/ResourceStore";
import { useModal } from "@stores/ModalStore/index";
import { useAudio } from "@stores/AudioStore/index";
import { useData } from "@stores/DataStore/index";
import { api } from "@api/index";
import { useLocalStorageState } from "@functions/core/hooks/useLocalStorageState";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import { SidebarBody, PageHeader, Modal, Button, SearchBox, Loader } from "@components/index";
import PackOpener from "@components/PackOpener/index";
import type { PackOpenerRef } from "@components/PackOpener/packOpener.d";
import { ASSETS } from "@constants/index";
import { OpenPackModal, Category, Pack, Item, BoosterContainer } from "./components";
import styles from "./market.module.scss";

import { DataBoostersEntity, MarketOpenPackDto, NotFound, Pack as PackType, RarityAnimationTypeEnum, UserBlook } from "@blacket/types";
import { BigButtonClickType, LittleButton, SearchOptions } from "./market.d";
import { AudioChannel } from "@stores/AudioStore/audioStore.d";

const DEFAULT_PACK_AMBIENCE = ASSETS.AUDIO.PACK.AMBIENCE;

export default function Market() {
    const { user } = useUser();

    const setLoading = useLoading((s) => s.setLoading);
    const createModal = useModal((s) => s.createModal);
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);
    const stopSounds = useAudio((s) => s.stopSounds);
    const defineSounds = useAudio((s) => s.defineSounds);
    const packs = useData((s) => s.packs);
    const getPackById = useData((s) => s.getPackById);
    const getRarityById = useData((s) => s.getRarityById);
    const getBlookById = useData((s) => s.getBlookById);
    const itemShop = useData((s) => s.itemShop);

    const [currentPack, setCurrentPack] = useState<PackType | null>(null);
    const [packReady, setPackReady] = useState<boolean>(false);
    const [autoOpen, setAutoOpen] = useState<boolean>(false);
    const [autoOpenLoading, setAutoOpenLoading] = useState<boolean>(false);
    const [unlockedBlook, setUnlockedBlook] = useState<UserBlook | null>(null);
    const [bigButtonEvent, setBigButtonEvent] = useState<BigButtonClickType>(BigButtonClickType.CLOSE);
    const [search, setSearch] = useLocalStorageState<SearchOptions>("market:search", { query: "", onlyPurchasable: false });
    const [boosters, setBoosters] = useState<DataBoostersEntity | null>(null);

    const packOpenerRef = useRef<PackOpenerRef>(null);

    const toggleInstantOpen = () => {
        setLoading("Changing settings");
        api.settings.changeSetting({ key: "openPacksInstantly", value: !user.settings.openPacksInstantly })
            .then(() => setLoading(false))
            .catch(() => createModal(<Modal.ErrorModal>Failed to change settings.</Modal.ErrorModal>))
            .finally(() => setLoading(false));
    };

    const toggleAutoOpen = () => {
        setAutoOpen(!autoOpen);
    };

    const isNew = (blookId: number) => user.blooks?.find((b) => b.blookId === blookId) ? false : true;

    const purchasePack = (dto: MarketOpenPackDto) => new Promise<void>((resolve, reject) => {
        const pack = getPackById(dto.packId);
        if (!pack) {
            createModal(<Modal.ErrorModal>{NotFound.UNKNOWN_PACK}</Modal.ErrorModal>);

            return reject(new Error(NotFound.UNKNOWN_PACK));
        }

        if (user.settings.openPacksInstantly && user.tokens < pack.price) {
            return reject(createModal(<Modal.ErrorModal>You do not have enough tokens to purchase this pack.</Modal.ErrorModal>));
        }

        if (user.settings.openPacksInstantly && !autoOpen) setLoading(`Opening ${pack.name} pack`);
        else if (autoOpen) {
            setAutoOpenLoading(true);
        }

        api.market.openPack(dto)
            .then(async (blook) => {
                setAutoOpenLoading(false);

                // auto open buys the next one with the pack still on screen, so it has to be put back together
                packOpenerRef.current?.reset(true);

                setTimeout(() => {
                    setCurrentPack(pack);

                    setBigButtonEvent(BigButtonClickType.OPEN);

                    resolve(setUnlockedBlook(blook));
                }, 1);
            })
            .catch((err) => {
                if (user.settings.openPacksInstantly) createModal(<Modal.ErrorModal>{getErrorMessage(err)}</Modal.ErrorModal>);
                reject(err);
            })
            .finally(() => {
                if (user.settings.openPacksInstantly) setLoading(false);
            });
    });

    // for stability, keep a ref to the latest values used in the onPackSelect callback
    const latestRef = useRef({ user, purchasePack, createModal });
    latestRef.current = { user, purchasePack, createModal };
    const onPackSelect = useCallback((pack: PackType) => {
        const { user, purchasePack, createModal } = latestRef.current;

        if (!user.settings.openPacksInstantly) createModal(<OpenPackModal
            pack={pack}
            userTokens={user.tokens}
            onYesButton={() => latestRef.current.purchasePack({ packId: pack.id })}
        />);
        else purchasePack({ packId: pack.id });
    }, []);

    const handleBigClick = async () => {
        if (!unlockedBlook) return;

        const blook = getBlookById(unlockedBlook.blookId)!;
        const rarity = getRarityById(blook.rarityId)!;

        switch (bigButtonEvent) {
            case BigButtonClickType.OPEN: {
                if (!packReady) return;

                setBigButtonEvent(BigButtonClickType.OPENING);

                packOpenerRef.current?.start({
                    type: rarity.animationType as RarityAnimationTypeEnum,
                    color: rarity.color,
                    userBlook: unlockedBlook
                });

                break;
            }

            case BigButtonClickType.CLOSE:
                setAutoOpen(false);

                setCurrentPack(null);
                setUnlockedBlook(null);
                setPackReady(false);

                break;

            case BigButtonClickType.OPENING:
                setAutoOpen(false);
                break;

            default:
                break;
        }
    };

    useEffect(() => {
        if (autoOpen && unlockedBlook && packReady && bigButtonEvent === BigButtonClickType.OPEN) handleBigClick();
    }, [autoOpen, unlockedBlook, packReady, bigButtonEvent]);

    useEffect(() => {
        if (autoOpen && currentPack && bigButtonEvent === BigButtonClickType.CLOSE) purchasePack({ packId: currentPack.id }).catch(() => { });
    }, [autoOpen, bigButtonEvent, currentPack]);

    useEffect(() => {
        api.data.getBoosters()
            .then(setBoosters);

        for (const pack of packs) {
            const ambiencePath = pack.ambienceId ? resourceIdToPath(pack.ambienceId) : null;

            defineSounds([{
                id: `pack-ambience-${pack.id}`,
                url: !ambiencePath || ambiencePath === window.errorImage ? DEFAULT_PACK_AMBIENCE : ambiencePath,
                fallbackUrl: DEFAULT_PACK_AMBIENCE,
                options: {
                    loop: true,
                    volume: gainToDb(0.1),
                    preload: true,
                    channel: AudioChannel.MUSIC
                }
            }]);
        }

        return () => {
            stopSounds(packs.map((pack) => `pack-ambience-${pack.id}`));
        };
    }, []);

    const LITTLE_BUTTONS: LittleButton[] = [
        {
            children: <>Instant Open: {user.settings.openPacksInstantly ? "On" : "Off"}</>,
            onClick: toggleInstantOpen
        },
        {
            children: <>Convert Diamonds</>,
            onClick: () => { }
        }
    ];

    return (
        <>
            <SidebarBody pushOnMobile={true}>
                <PageHeader>Market</PageHeader>

                <div className={styles.buttonHolderMobile}>
                    {LITTLE_BUTTONS.map((button, index) => <Button.LittleButton key={index} onClick={button.onClick}>{button.children}</Button.LittleButton>)}
                </div>

                <div className={styles.leftSide}>
                    <BoosterContainer boosters={boosters} />

                    <SearchBox
                        placeholder="Search for a pack or item..."
                        containerProps={{
                            style: { margin: "20px 5% 10px" }
                        }}
                        buttons={[
                            { icon: !search.onlyPurchasable ? "fas fa-eye" : "fas fa-eye-slash", tooltip: "Only Purchasable", onClick: () => setSearch({ ...search, onlyPurchasable: !search.onlyPurchasable }) },
                            {
                                icon: "fas fa-times", tooltip: "Reset Search", onClick: () => {
                                    setSearch({ ...search, query: "" });
                                }
                            }
                        ]}
                        value={search.query}
                        onChange={(e) => {
                            setSearch({
                                ...search,
                                query: e.target.value
                            });
                        }}
                    />

                    <Category header={"Packs"}>
                        <div className={styles.packsWrapper}>
                            {packs
                                .filter((pack) => pack.enabled)
                                .map((pack) =>
                                    <Pack
                                        key={pack.id}
                                        pack={pack}
                                        ambienceEnabled={!currentPack}
                                        paused={!!currentPack}
                                        onSelect={onPackSelect}
                                        hidden={!(pack.name.toLowerCase().includes(search.query.toLowerCase())
                                            && (!search.onlyPurchasable || user.tokens >= pack.price))}
                                    />)}

                            {!packs.some((pack) =>
                                pack.name.toLowerCase().includes(search.query.toLowerCase())
                                && (!search.onlyPurchasable || user.tokens >= pack.price)
                            ) && "No packs found."}
                        </div>
                    </Category>

                    {/*
                        pro-tip for future:

                        const weeklyItems = itemShop.filter(item => item.weekly);
                        const nonWeeklyItems = itemShop.filter(item => !item.weekly);
                    */}

                    <Category header="Weekly Shop">
                        <div className={styles.itemShopContainer}>
                            {/* todo: item shop (Bleh :P <[tboyj]) */}
                            {(() => {
                                const weeklyItems = itemShop.filter((entry) => entry.weekly);

                                return weeklyItems.length > 0 ? weeklyItems.map((entry) => <Item itemShop={entry} key={entry.id}></Item>) : "No items found."; // no items found works
                            })()}
                        </div>
                    </Category>
                    {/* TODO: Test values by adding data to the ItemShop table. */}
                    <Category header="Item Shop">
                        <div className={styles.itemShopContainer}>
                            {/* TODO: item shop */}
                            {(() => {
                                const nonWeeklyItems = itemShop.filter((entry) => !entry.weekly);

                                return nonWeeklyItems.length > 0 ? nonWeeklyItems.map((entry) => <Item itemShop={entry} key={entry.id}></Item>) : "No items found."; // no items found works
                            })()}
                        </div>
                    </Category>
                </div>
            </SidebarBody>

            <div className={styles.rightSide}>
                <div className={styles.marketContainer}>
                    <img className={styles.rightSideStore} src={ASSETS.ZOEY.SHOP} alt="Shopkeeper" />

                    <div className={styles.buttonHolder}>
                        {LITTLE_BUTTONS.map((button, index) => <Button.LittleButton key={index} onClick={button.onClick}>{button.children}</Button.LittleButton>)}
                    </div>
                </div>
            </div>

            {currentPack && <PackOpener
                key={currentPack.id}
                ref={packOpenerRef}
                pack={currentPack}
                isNew={!!unlockedBlook && isNew(unlockedBlook.blookId)}
                background={autoOpen}
                onReady={() => setPackReady(true)}
                onPackClick={() => {
                    if (bigButtonEvent === BigButtonClickType.OPEN) handleBigClick();
                }}
                onSettled={() => setBigButtonEvent(BigButtonClickType.CLOSE)}
            >
                {bigButtonEvent !== BigButtonClickType.OPEN && <div className={styles.openBigButton} onClick={handleBigClick} />}

                {autoOpenLoading && <Loader className={styles.autoOpenLoader} noModal />}

                <Tooltip id="autoOpen" place="top">Auto Open</Tooltip>
                <div
                    className={styles.autoOpenIcon}
                    data-active={autoOpen}
                    onClick={toggleAutoOpen}
                    data-tooltip-id="autoOpen"
                >
                    <i className="fas fa-sync-alt" />
                </div>
            </PackOpener>}
        </>
    );
}
