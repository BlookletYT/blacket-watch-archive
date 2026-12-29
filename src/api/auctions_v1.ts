import { endpoints } from "./endpoints";
import { patchUser, updateUser, withEffects } from "./effects";

import { getAuctionTax } from "@blacket/common";
import { AuctionsAuctionEntity, AuctionsBuyAuctionDto } from "@blacket/types";

export const auctions = {
    ...withEffects(endpoints.auctions, {
        createAuction: patchUser((user, dto) => {
            const { auctionTax, durationTax } = getAuctionTax(dto, user.permissions);

            return {
                blooks: dto.blookId ? user.blooks.filter((blook) => blook.id !== dto.blookId) : user.blooks,
                items: dto.itemId ? user.items.filter((item) => item.id !== dto.itemId) : user.items,
                diamonds: user.diamonds - auctionTax - durationTax
            };
        })
    }),

    buyItNow: async (auction: AuctionsAuctionEntity, dto: AuctionsBuyAuctionDto) => {
        await endpoints.auctions.buyItNow(auction.id, dto);

        updateUser((user) => ({
            blooks: auction.blook ? [...user.blooks, auction.blook] : user.blooks,
            items: !auction.blook && auction.item ? [...user.items, auction.item] : user.items,
            diamonds: user.diamonds - auction.price
        }));
    }
};
