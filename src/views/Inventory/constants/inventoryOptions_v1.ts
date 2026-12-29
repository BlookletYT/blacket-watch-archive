import { SortField } from "@components/ItemContainer/itemContainer.d";
import { SortDirection, SortOption } from "@components/SortOptions/sortOptions.d";
import { InventoryFilter } from "../inventory.d";

export const FILTER_OPTIONS = [
    { value: InventoryFilter.ALL, label: "All", icon: "fas fa-layer-group" },
    { value: InventoryFilter.BLOOKS, label: "Blooks", icon: "fas fa-square" },
    { value: InventoryFilter.ITEMS, label: "Items", icon: "fas fa-flask-round-potion" }
];

export const SORT_OPTIONS: SortOption<SortField>[] = [
    { field: SortField.NAME, label: "Name", icon: "fas fa-font", defaultDirection: SortDirection.ASCENDING },
    { field: SortField.RARITY, label: "Rarity", icon: "fas fa-star", defaultDirection: SortDirection.DESCENDING },
    { field: SortField.CHANCE, label: "Chance", icon: "fas fa-percentage", defaultDirection: SortDirection.ASCENDING },
    { field: SortField.QUANTITY, label: "Quantity", icon: "fas fa-hashtag", defaultDirection: SortDirection.DESCENDING }
];
