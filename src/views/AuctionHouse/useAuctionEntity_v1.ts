import { useData } from "@stores/DataStore/index";

import { AuctionsAuctionEntity } from "@blacket/types";

export function useAuctionEntity(auction: AuctionsAuctionEntity | null) {
    const getBlookById = useData((s) => s.getBlookById);
    const getItemById = useData((s) => s.getItemById);

    return {
        blook: getBlookById(auction?.blook?.blookId),
        item: getItemById(auction?.item?.itemId)
    };
}
