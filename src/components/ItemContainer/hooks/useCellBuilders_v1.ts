import { useCallback } from "react";
import { sizeOf } from "../utils";

import { Blook, Item } from "@blacket/types";
import { FlatCell, ItemContainerOptions } from "../itemContainer.d";
import { InventoryIndex } from "../utils";

export function useBuildCellsForBlook(
    inventory: InventoryIndex,
    isBlookVisible: (blook: Blook) => boolean,
    mergedOptions: ItemContainerOptions
) {
    return useCallback((blook: Blook): FlatCell[] => {
        if (!isBlookVisible(blook)) return [];

        const normalAmt = inventory.blookAmount(blook.id, false);
        const shinyAmt = inventory.blookAmount(blook.id, true);
        const locked = normalAmt <= 0;
        const { w, h } = sizeOf(blook);

        const cells: FlatCell[] = [];

        if (!(locked && !mergedOptions.showLocked)) {
            cells.push({
                key: `${blook.id}-n`,
                blook,
                shiny: false,
                amount: normalAmt,
                quantity: normalAmt,
                locked,
                userBlook: inventory.firstUserBlook(blook.id, false),
                w,
                h
            });
        }

        if (shinyAmt > 0 && mergedOptions.showShiny) {
            cells.push({
                key: `${blook.id}-s`,
                blook,
                shiny: true,
                amount: shinyAmt,
                quantity: shinyAmt,
                locked: false,
                userBlook: inventory.firstUserBlook(blook.id, true),
                w,
                h
            });
        }

        return cells;
    }, [inventory, isBlookVisible, mergedOptions.showLocked, mergedOptions.showShiny]);
}

export function useBuildCellsForItem(inventory: InventoryIndex, mergedOptions: ItemContainerOptions) {
    return useCallback((item: Item): FlatCell[] => {
        if (mergedOptions.searchQuery && !item.name.toLowerCase().includes(mergedOptions.searchQuery.toLowerCase())) return [];

        const userItems = inventory.userItems(item.id);
        if (userItems.length === 0) return [];

        const { w, h } = sizeOf(item);

        return userItems.map((userItem) => ({
            key: `item-${userItem.id}`,
            item,
            shiny: false,
            amount: 1,
            quantity: userItems.length,
            locked: false,
            userItem,
            w,
            h
        }));
    }, [inventory, mergedOptions.searchQuery]);
}
