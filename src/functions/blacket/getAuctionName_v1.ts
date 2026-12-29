import { AuctionTypeEnum } from "@blacket/types";

interface NamedAuction {
    type: string;
    blook?: { shiny?: boolean; } | null;
}

interface Named {
    name: string;
}

export const getAuctionName = (auction: NamedAuction, blook: Named | null | undefined, item: Named | null | undefined, withShiny: boolean = false) =>
    `${withShiny && auction.type === AuctionTypeEnum.BLOOK && auction.blook && auction.blook.shiny ? "Shiny " : ""}${auction.type === AuctionTypeEnum.BLOOK ? blook!.name : item!.name}`;
