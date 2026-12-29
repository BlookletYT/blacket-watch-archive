import { useCallback } from "react";

import { Blook, Item } from "@blacket/types";
import { ItemContainerOptions } from "../itemContainer.d";
import { InventoryIndex } from "../utils";

export function useBlookVisibility(inventory: InventoryIndex, mergedOptions: ItemContainerOptions) {
    return useCallback((blook: Blook) => {
        const amountNormal = inventory.blookAmount(blook.id, false);
        const amountShiny = inventory.blookAmount(blook.id, true);
        const locked = amountNormal <= 0;

        if (mergedOptions.rarities && !mergedOptions.rarities.includes(blook.rarityId)) return false;
        if (mergedOptions.searchQuery && !blook.name.toLowerCase().includes(mergedOptions.searchQuery.toLowerCase())) return false;

        if (!locked || (locked && mergedOptions.showLocked)) return true;
        if (amountShiny > 0 && mergedOptions.showShiny) return true;

        return false;
    }, [inventory, mergedOptions.rarities, mergedOptions.searchQuery, mergedOptions.showLocked, mergedOptions.showShiny]);
}

export function useItemVisibility(inventory: InventoryIndex, mergedOptions: ItemContainerOptions) {
    return useCallback((item: Item) => {
        if (mergedOptions.searchQuery && !item.name.toLowerCase().includes(mergedOptions.searchQuery.toLowerCase())) return false;

        return inventory.userItems(item.id).length > 0;
    }, [inventory, mergedOptions.searchQuery]);
}
