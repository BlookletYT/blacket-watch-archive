import { HTMLAttributes, ReactNode } from "react";
import { DataBoostersEntity, ItemShop, MarketOpenPackDto, Pack } from "@blacket/types";

export enum BigButtonClickType {
    OPEN = 1,
    OPENING = 2,
    CLOSE = 3,
    NONE = 4
}

export interface SearchOptions {
    query: string;
    onlyPurchasable: boolean;
}

export interface LittleButton {
    children: ReactNode;
    onClick: () => void;
}

export interface CategoryProps extends HTMLAttributes<HTMLDivElement> {
    header: string;
}

export interface PackProps extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> {
    pack: Pack;
    ambienceEnabled?: boolean;
    paused?: boolean;
    hidden?: boolean;
    onSelect?: (pack: Pack) => void;
}

export interface ItemProps extends HTMLAttributes<HTMLDivElement> {
    itemShop: ItemShop;
}

export interface OpenPackModalProps {
    pack: Pack;
    userTokens: number;
    onYesButton: (dto: MarketOpenPackDto) => Promise;
}

export interface BoosterContainerProps {
    boosters?: DataBoostersEntity | null;
}

export interface TimeRemainingStrings {
    global: {
        chance?: string;
        shiny?: string;
    };
    personal: {
        chance?: string;
        shiny?: string;
    };
}
