import { create } from "zustand";
import { AuctionsSearchAuctionDto } from "@blacket/types";

import { api } from "@api/index";
import { localStorage } from "@functions/core/localStorage";

import { AuctionHouseStore } from "./auctionHouse.d";

export const useAuctionHouseStore = create<AuctionHouseStore>((set, get) => ({
    loading: false,
    auctions: [],
    search: localStorage.get<AuctionsSearchAuctionDto>("auctionHouse:search", {}) || {},
    setLoading: (loading) => set({ loading }),
    setAuctions: (auctions) => {
        if (typeof auctions === "function") {
            set((state) => ({ auctions: auctions(state.auctions) }));
        } else {
            set({ auctions });
        }
    },
    setSearch: (search) => {
        localStorage.set<AuctionsSearchAuctionDto>("auctionHouse:search", search);

        set({ search });
    },
    getAuctions: () => {
        const { search } = get();

        set({ loading: true });

        api.auctions.getAuctions(search)
            .then((auctions) => {
                localStorage.set<AuctionsSearchAuctionDto>("auctionHouse:search", search);

                set({ auctions, loading: false });
            })
            .catch(() => set({ auctions: [], loading: false }));
    }
}));
