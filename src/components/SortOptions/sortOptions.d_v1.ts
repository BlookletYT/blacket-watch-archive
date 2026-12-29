import { HTMLAttributes } from "react";

export enum SortDirection {
    ASCENDING = 1,
    DESCENDING = 2
}

export interface Sort<F extends string | number = string | number> {
    field: F;
    direction: SortDirection;
}

export interface SortOption<F extends string | number = string | number> {
    field: F;
    label: string;
    icon: string;
    defaultDirection: SortDirection;
}

export interface SortOptionButtonsProps<F extends string | number = string | number> {
    options: SortOption<F>[];
    sort: Sort<F> | null;
    onChange: (sort: Sort<F> | null) => void;
    buttonClassName?: string;
}

export interface SortOptionsProps<F extends string | number = string | number> extends SortOptionButtonsProps<F>, Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
    label?: string;
}

export interface SortOptionsModalProps<F extends string | number = string | number> extends SortOptionButtonsProps<F> {
    title?: string;
}
