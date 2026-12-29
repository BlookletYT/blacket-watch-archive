import { useState } from "react";
import Textfit from "react-textfit";
import { useData } from "@stores/DataStore/index";
import { useResource } from "@stores/ResourceStore/index";
import { useUser } from "@stores/UserStore/index";
import { useModal } from "@stores/ModalStore/index";
import { useLocalStorageState } from "@functions/core/hooks/useLocalStorageState";
import { useMediaQuery } from "@functions/core/hooks/useMediaQuery";
import { getBlookChance } from "@functions/blacket/blookChance";
import { useLoadedConfig } from "@stores/ConfigStore/index";
import { Blook, Button, Markdown, PageHeader, RarityLabel, SearchBox, SortOptions, SortOptionsModal } from "@components/index";
import ItemContainer from "@components/ItemContainer/index";
import { Info, SellBlooksModal, AuctionModal } from "./components/index";
import { FILTER_OPTIONS, SORT_OPTIONS } from "./constants";
import styles from "./inventory.module.scss";

import { SelectedTypeEnum, SortField } from "@components/ItemContainer/itemContainer.d";
import { Sort, SortDirection } from "@components/SortOptions/sortOptions.d";
import { InventoryFilter } from "./inventory.d";
import { AuctionTypeEnum, ItemTypeEnum, UserBlook, UserItem } from "@blacket/types";
import { SHINY_SELL_MULTIPLIER } from "@blacket/common";

export default function Inventory() {
    const { user, getBlookAmount } = useUser();

    const getBlookById = useData((s) => s.getBlookById);
    const getItemById = useData((s) => s.getItemById);
    const getRarityById = useData((s) => s.getRarityById);
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);
    const createModal = useModal((s) => s.createModal);
    const { baseShinyChance } = useLoadedConfig();

    const [selectedType, setSelectedType] = useState<SelectedTypeEnum | null>(null);
    const [selected, setSelected] = useState<UserBlook | UserItem | null>(null);

    const [showLocked, setShowLocked] = useLocalStorageState<boolean>("inventory:showLocked", false);
    const [searchQuery, setSearchQuery] = useLocalStorageState<string>("inventory:searchQuery", "");
    const [filter, setFilter] = useLocalStorageState<InventoryFilter>("inventory:filter", InventoryFilter.ALL);
    const [sort, setSort] = useLocalStorageState<Sort<SortField> | null>("inventory:sort", null);

    const isMobile = useMediaQuery("(max-width: 768px)");

    // TODO: existCount and recentAveragePrice are never fetched, so both rows show "Loading..." forever
    const [existCount, setExistCount] = useState<number | null | undefined>(undefined);
    const [recentAveragePrice, setRecentAveragePrice] = useState<number | null | undefined>(undefined);

    const isBlook = selectedType === SelectedTypeEnum.BLOOK;
    const isItem = selectedType === SelectedTypeEnum.ITEM;
    const isShiny = isBlook && !!(selected as UserBlook | null)?.shiny;

    const blook = isBlook ? getBlookById((selected as UserBlook | null)?.blookId) ?? null : null;
    const item = isItem ? getItemById((selected as UserItem | null)?.itemId) ?? null : null;
    const rarity = getRarityById((blook ?? item)?.rarityId) ?? null;
    const description = blook
        ? blook.description || "No description available for this blook."
        : item ? item.description || "No description available for this item." : "";

    const backgroundSrc = isBlook ? resourceIdToPath(blook?.backgroundId) : window.constructCDNUrl("/content/blooks/backgrounds/Default.png");
    const imageProps = {
        src: resourceIdToPath(isBlook ? blook?.imageId : item?.imageId),
        shiny: isShiny,
        big: isBlook ? blook?.isBig : false,
        allowPushing: !isBlook
    };

    const getSerialBlook = (blookId: number, shiny: boolean, highest: boolean): number | null => {
        const blooks = user.blooks
            .filter((b) => b.blookId === blookId && b.shiny === shiny)
            .sort((a, b) => highest ? (b.serial ?? 0) - (a.serial ?? 0) : (a.serial ?? 0) - (b.serial ?? 0));

        return blooks.length === 0 ? null : blooks[0].serial;
    };

    const formatSerial = (serial: number | null): string => serial !== null ? `#${serial}` : "V2 Blook (N/A)";

    const getExistCountLabel = (): string => {
        if (existCount === undefined) return "Loading...";

        return existCount?.toLocaleString() ?? "N/A";
    };

    const getRecentAveragePriceLabel = (): string => {
        if (recentAveragePrice === undefined) return "Loading...";

        return recentAveragePrice?.toLocaleString() ?? "N/A";
    };

    return (
        <>
            {!isMobile && <PageHeader>Inventory</PageHeader>}

            <div
                className={styles.leftSide}
            >
                <SearchBox
                    noPadding={true}
                    placeholder={`Search ${filter === InventoryFilter.BLOOKS ? "blooks" : filter === InventoryFilter.ITEMS ? "items" : "inventory"}...`}
                    value={searchQuery}
                    dropdown={{
                        value: filter,
                        options: FILTER_OPTIONS,
                        onChange: setFilter
                    }}
                    buttons={[
                        ...(isMobile ? [{
                            icon: "fas fa-arrow-down-wide-short",
                            tooltip: "Sort",
                            onClick: () => createModal(<SortOptionsModal title="Sort Inventory" options={SORT_OPTIONS} sort={sort} onChange={setSort} />)
                        }] : []),
                        {
                            icon: showLocked ? "fas fa-lock-open" : "fas fa-lock",
                            tooltip: showLocked ? "Hide Locked" : "Show Locked",
                            onClick: () => setShowLocked(!showLocked)
                        },
                        {
                            icon: "fas fa-times",
                            tooltip: "Reset Search",
                            onClick: () => setSearchQuery("")
                        }
                    ]}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />

                {!isMobile && <SortOptions className={styles.inventorySortBar} options={SORT_OPTIONS} sort={sort} onChange={setSort} />}

                <ItemContainer
                    className={isMobile ? undefined : styles.inventoryItems}
                    user={user}
                    options={{
                        showItems: filter !== InventoryFilter.BLOOKS,
                        showBlooks: filter !== InventoryFilter.ITEMS,
                        showShiny: true,
                        showLocked: showLocked,
                        showPacks: true,

                        searchQuery: searchQuery,

                        sortBy: sort?.field ?? SortField.PRIORITY,
                        sortDirection: sort?.direction ?? SortDirection.ASCENDING
                    }}
                    onClick={(item) => {
                        setSelectedType(item.type);
                        setSelected(item.item || null);
                    }}
                />
            </div>

            {selected && (blook || item) && rarity && <div className={styles.rightSide}>
                <div className={styles.backgroundImageM}>
                    <img
                        src={backgroundSrc}
                        draggable={false}
                    />
                </div>

                <div className={styles.top}>
                    <div className={styles.topBackgroundImage}>
                        <img
                            src={backgroundSrc}
                            draggable={false}
                        />
                    </div>

                    <div className={styles.itemContainerM}>
                        <div className={styles.basicInfoM}>
                            <Textfit className={styles.itemNameM} mode="multi" min={0} max={100}>
                                {isBlook
                                    ? `${isShiny ? "Shiny " : ""}${blook?.name}`
                                    : item?.name
                                }
                            </Textfit>

                            <Textfit className={styles.itemDescriptionM} mode="multi" min={0} max={20}>
                                <Markdown>
                                    {description}
                                </Markdown>
                            </Textfit>
                        </div>

                        <div className={styles.itemImageContainerM}>
                            <Blook {...imageProps} className={styles.itemImageM} />
                        </div>
                    </div>

                    <div className={styles.itemContainer}>
                        <div className={styles.itemImageContainer}>
                            <Blook {...imageProps} className={styles.itemImage} />
                        </div>

                        <div className={styles.basicInfo}>
                            <Textfit className={styles.itemName} mode="single" min={0} max={1000}>
                                {isBlook
                                    ? blook?.name
                                    : item?.name
                                }
                            </Textfit>

                            <div className={styles.rarityLabelContainer}>
                                <div className={styles.rarityLabel}>
                                    <RarityLabel text={rarity.name} backgroundColor={rarity.color} />
                                </div>
                                {isShiny && <>
                                    <div className={styles.rarityDivider} />

                                    <div className={styles.rarityLabel}>
                                        <RarityLabel text={"Shiny"} backgroundColor={"shiny"} />
                                    </div>
                                </>}
                            </div>
                        </div>
                    </div>
                </div>

                <div className={styles.bottom}>
                    <Textfit className={styles.description} mode="multi" min={0} max={1000}>
                        <Markdown>
                            {description}
                        </Markdown>
                    </Textfit>

                    <div className={styles.infoContainer}>
                        <Info
                            name="Rarity"
                            icon="fas fa-star"
                            mobile={true}
                        >
                            <RarityLabel
                                text={rarity.name}
                                backgroundColor={rarity.color}
                            />
                        </Info>

                        {blook && isBlook ? <Info
                            name="Amount"
                            icon="fas fa-hashtag"
                        >
                            {getBlookAmount(blook.id, isShiny)}
                        </Info> : item && <Info
                            name="Uses Left"
                            icon="fas fa-hashtag"
                        >
                            {(selected as UserItem).usesLeft}
                        </Info>}

                        {item && isItem && <>
                            <Info
                                name="Usable"
                                icon="fas fa-hand-pointer"
                            >
                                {item.canUse ? "Yes" : "No"}
                            </Info>

                            <Info
                                name="Tradable"
                                icon="fas fa-scale-balanced"
                            >
                                {item.canTrade ? "Yes" : "No"}
                            </Info>

                            <Info
                                name="Auctionable"
                                icon="fas fa-building-columns"
                            >
                                {item.canAuction ? "Yes" : "No"}
                            </Info>
                        </>}

                        {blook && isBlook && <Info
                            name="Chance"
                            icon="fas fa-percentage"
                        >
                            {getBlookChance(blook.chance, isShiny, baseShinyChance)}%
                        </Info>}

                        {blook && isBlook && <Info
                            name="Sell Price"
                            icon="fas fa-dollar-sign"
                        >
                            {blook.price * (isShiny ? SHINY_SELL_MULTIPLIER : 1)}
                        </Info>}

                        {blook && isBlook && <Info
                            name="Lowest Serial"
                            icon="fas fa-arrow-down-1-9"
                        >
                            {formatSerial(getSerialBlook(blook.id, isShiny, false))}
                        </Info>}
                        {blook && isBlook && <Info
                            name="Highest Serial"
                            icon="fas fa-arrow-up-1-9"
                        >
                            {formatSerial(getSerialBlook(blook.id, isShiny, true))}
                        </Info>}

                        <Info
                            name="Recent Average Price"
                            icon="fas fa-gem"
                        >
                            {getRecentAveragePriceLabel()}
                        </Info>
                        <Info
                            name="Exist Count"
                            icon="fas fa-database"
                        >
                            {getExistCountLabel()}
                        </Info>

                    </div>

                    <div className={styles.actionsContainer}>
                        <div className={styles.actions}>
                            {isBlook && <Button.GenericButton onClick={() => {
                                if (blook && isBlook) {
                                    createModal(<SellBlooksModal blook={blook} shiny={isShiny} />);
                                }
                            }}
                                icon="fas fa-gem"
                            >
                                Sell
                            </Button.GenericButton>}

                            {isItem && item?.canUse && <Button.GenericButton onClick={() => {
                                // on click handle
                            }}
                                icon="fas fa-hand-pointer"
                            >
                                Use
                            </Button.GenericButton>}

                            <Button.GenericButton onClick={() => {
                                if (blook && isBlook) {
                                    createModal(<AuctionModal type={AuctionTypeEnum.BLOOK} blook={blook} shiny={isShiny} />);
                                } else if (item && isItem) {
                                    createModal(<AuctionModal type={AuctionTypeEnum.ITEM} item={item} />);
                                }
                            }}
                                icon="fas fa-building-columns"
                            >
                                Auction
                            </Button.GenericButton>
                        </div>
                    </div>
                </div>
            </div>}
        </>
    );
}
