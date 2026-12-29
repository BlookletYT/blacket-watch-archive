import { useCallback, useMemo } from "react";
import { useLoadedConfig } from "@stores/ConfigStore/index";
import { getBlookChance } from "@functions/blacket/blookChance";

import { Rarity } from "@blacket/types";
import { FlatCell, SortField, SortDirection, ItemContainerOptions } from "../itemContainer.d";

type Comparator = (a: FlatCell, b: FlatCell) => number;

// default ordering: items first, then blooks by priority, normal before shiny
const comparePriority: Comparator = (a, b) => {
    if (a.item && !b.item) return -1;
    if (!a.item && b.item) return 1;

    if (a.blook && b.blook) {
        const priorityDiff = a.blook.priority - b.blook.priority;
        if (priorityDiff !== 0) return priorityDiff;

        return Number(a.shiny) - Number(b.shiny);
    }

    return 0;
};

export function useSortCells(mergedOptions: ItemContainerOptions, rarities: Rarity[]) {
    const { sortBy, sortDirection } = mergedOptions;
    const { baseShinyChance } = useLoadedConfig();

    const rarityPriority = useMemo(() => new Map(rarities.map((r) => [r.id, r.priority])), [rarities]);

    return useCallback((cells: FlatCell[]): FlatCell[] => {
        if (!sortBy) return [...cells];

        const dataOf = (cell: FlatCell) => cell.blook ?? cell.item;

        let compareField: Comparator;

        switch (sortBy) {
            case SortField.NAME:
                compareField = (a, b) => (dataOf(a)?.name ?? "").localeCompare(dataOf(b)?.name ?? "", undefined, { sensitivity: "base" });
                break;

            case SortField.RARITY:
                compareField = (a, b) => (rarityPriority.get(dataOf(a)?.rarityId ?? -1) ?? 0) - (rarityPriority.get(dataOf(b)?.rarityId ?? -1) ?? 0);
                break;

            case SortField.CHANCE:
                compareField = (a, b) => {
                    const chanceOf = (cell: FlatCell) => getBlookChance(cell.blook?.chance ?? 0, cell.shiny, baseShinyChance);

                    return chanceOf(a) - chanceOf(b);
                };
                break;

            case SortField.QUANTITY:
                compareField = (a, b) => a.quantity - b.quantity;
                break;

            case SortField.PRIORITY:
            default:
                compareField = comparePriority;
        }

        const direction = sortDirection === SortDirection.DESCENDING ? -1 : 1;

        // ties fall back to the default priority ordering so the result is deterministic
        return [...cells].sort((a, b) => (compareField(a, b) * direction) || comparePriority(a, b));
    }, [sortBy, sortDirection, rarityPriority, baseShinyChance]);
}
