import { Sort, SortDirection, SortOption } from "./sortOptions.d";

export function getNextSort<F extends string | number>(current: Sort<F> | null, option: SortOption<F>): Sort<F> | null {
    if (current?.field !== option.field) return { field: option.field, direction: option.defaultDirection };

    if (current.direction === option.defaultDirection) {
        return {
            field: option.field,
            direction: option.defaultDirection === SortDirection.ASCENDING ? SortDirection.DESCENDING : SortDirection.ASCENDING
        };
    }

    return null;
}
