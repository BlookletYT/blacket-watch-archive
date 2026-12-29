import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { type Collection as CollectionType, type List as ListType } from "react-virtualized";
import { useData } from "@stores/DataStore/index";
import { useResource } from "@stores/ResourceStore/index";
import { DEFAULT_OPTIONS, ITEMS_SECTION_ID, MISC_SECTION_ID } from "./constants";
import { FlatRenderer, PackRenderer, useTileRenderer } from "./renderers";
import { useSortCells, useBlookVisibility, useItemVisibility, useBuildCellsForBlook, useBuildCellsForItem } from "./hooks";
import { buildInventoryIndex } from "./utils";
import combineClasses from "@functions/core/combineClasses";
import styles from "./itemContainer.module.scss";

import { ItemContainerProps, FlatCell } from "./itemContainer.d";

export default function ItemContainer({ user, options, onClick, ...props }: ItemContainerProps) {
    const packs = useData((s) => s.packs);
    const blooks = useData((s) => s.blooks);
    const items = useData((s) => s.items);
    const rarities = useData((s) => s.rarities);
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);

    // deferring the query keeps the input responsive
    const searchQuery = useDeferredValue(options?.searchQuery);
    const mergedOptions = { ...DEFAULT_OPTIONS, ...options, ...(searchQuery !== undefined ? { searchQuery } : {}) };

    const inventory = useMemo(() => buildInventoryIndex(user.id, user.blooks, user.items), [user.id, user.blooks, user.items]);

    const sortCells = useSortCells(mergedOptions, rarities);
    const isBlookVisible = useBlookVisibility(inventory, mergedOptions);
    const isItemVisible = useItemVisibility(inventory, mergedOptions);

    const buildCellsForBlook = useBuildCellsForBlook(inventory, isBlookVisible, mergedOptions);
    const buildCellsForItem = useBuildCellsForItem(inventory, mergedOptions);

    const miscBlooks = useMemo(() => {
        const packIds = new Set(packs.map((p) => p.id));
        return blooks.filter((b) => b.packId === null || !packIds.has(b.packId));
    }, [packs, blooks]);

    const visiblePacks = useMemo(() => {
        if (!mergedOptions.showPacks) return [];

        const visiblePacksList = [];

        if (mergedOptions.showItems && items.length > 0) {
            visiblePacksList.push(...items.some((item) => isItemVisible(item)) ? [{ id: ITEMS_SECTION_ID, name: "", iconId: null }] : []);
        }

        if (mergedOptions.showBlooks) {
            visiblePacksList.push(...packs.filter((pack) => blooks.some((b) => b.packId === pack.id && isBlookVisible(b))));

            if (miscBlooks.some((b) => isBlookVisible(b))) visiblePacksList.push({ id: MISC_SECTION_ID, name: "", iconId: null });
        }

        return visiblePacksList;
    }, [
        mergedOptions.showBlooks, mergedOptions.showItems, mergedOptions.showPacks,
        packs, blooks, items, miscBlooks,
        isBlookVisible, isItemVisible
    ]);

    // FLAT MODE
    const flatCells = useMemo<FlatCell[]>(() => {
        if (mergedOptions.showPacks) return [];

        const arr: FlatCell[] = [];

        if (mergedOptions.showItems) {
            for (const item of items) arr.push(...buildCellsForItem(item));
        }

        if (mergedOptions.showBlooks) {
            for (const blook of blooks) arr.push(...buildCellsForBlook(blook));
        }

        return sortCells(arr);
    }, [blooks, items, buildCellsForBlook, buildCellsForItem, mergedOptions.showBlooks, mergedOptions.showItems, mergedOptions.showPacks, sortCells]);

    // PACK MODE
    const packCellsMap = useMemo(() => {
        const map = new Map<number, FlatCell[]>();

        if (!mergedOptions.showPacks) return map;

        if (mergedOptions.showItems) {
            const itemCells: FlatCell[] = [];
            for (const item of items) itemCells.push(...buildCellsForItem(item));
            if (itemCells.length > 0) {
                map.set(ITEMS_SECTION_ID, sortCells(itemCells));
            }
        }

        if (mergedOptions.showBlooks) {
            for (const pack of packs) {
                const packBlooks = blooks.filter((b) => b.packId === pack.id);
                const cells: FlatCell[] = [];

                for (const blook of packBlooks) cells.push(...buildCellsForBlook(blook));

                if (cells.length > 0) {
                    map.set(pack.id, sortCells(cells));
                }
            }

            const miscCells: FlatCell[] = [];
            for (const blook of miscBlooks) miscCells.push(...buildCellsForBlook(blook));
            if (miscCells.length > 0) map.set(MISC_SECTION_ID, sortCells(miscCells));
        }

        return map;
    }, [packs, blooks, items, miscBlooks, buildCellsForBlook, buildCellsForItem, mergedOptions.showPacks, mergedOptions.showItems, mergedOptions.showBlooks, sortCells]);

    const flatRef = useRef<CollectionType | null>(null);
    const listRef = useRef<ListType | null>(null);
    const [flatWidth, setFlatWidth] = useState(0);
    const [listWidth, setListWidth] = useState(0);

    // recompute flat collection when width/data changes
    useEffect(() => {
        flatRef.current?.recomputeCellSizesAndPositions();
    }, [flatWidth, flatCells]);

    // recompute list heights when width/data changes
    useEffect(() => {
        listRef.current?.recomputeRowHeights();
        (listRef.current as any)?.forceUpdateGrid?.();
    }, [listWidth, visiblePacks, packCellsMap]);

    const renderTile = useTileRenderer({ mergedOptions, userId: user.id, onClick });

    return (
        <div className={combineClasses([props.className, styles.itemsContainer])} style={props.style}>
            {(mergedOptions.showItems || mergedOptions.showBlooks) && (
                mergedOptions.showPacks ? (
                    <PackRenderer
                        visiblePacks={visiblePacks}
                        packCellsMap={packCellsMap}
                        listWidth={listWidth}
                        setListWidth={setListWidth}
                        listRef={listRef}
                        renderTile={renderTile}
                        resourceIdToPath={resourceIdToPath}
                    />
                ) : (
                    <FlatRenderer
                        flatCells={flatCells}
                        flatWidth={flatWidth}
                        setFlatWidth={setFlatWidth}
                        flatRef={flatRef}
                        renderTile={renderTile}
                    />
                )
            )}
        </div>
    );
}
