import { create } from "zustand";

import { DataStore } from "./dataStore.d";

import { Banner, Blook, Font, Item, Pack, Rarity, StripeProductEntity, StripeSubscriptionEntity, Title } from "@blacket/types";

const createLookup = <T extends { id: number; }>(list: T[]) => {
    const byId = new Map(list.map((entry) => [entry.id, entry]));

    return (id: number | null | undefined) => (id === null || id === undefined ? undefined : byId.get(id));
};

const createTitleHelpers = (titles: Title[]) => {
    const getTitleById = createLookup(titles);

    return {
        getTitleById,
        titleIdToText: (id: number) => getTitleById(id)?.name ?? "Unknown"
    };
};

const createFontHelpers = (fonts: Font[]) => {
    const getFontById = createLookup(fonts);

    return {
        getFontById,
        fontIdToName: (id: number) => getFontById(id)?.name ?? "sans-serif"
    };
};

export const useData = create<DataStore>((set) => ({
    badges: [],
    setBadges: (badges) => set({ badges }),

    banners: [],
    setBanners: (banners) => set({ banners, getBannerById: createLookup(banners) }),
    getBannerById: createLookup<Banner>([]),

    blooks: [],
    setBlooks: (blooks) => set({ blooks, getBlookById: createLookup(blooks) }),
    getBlookById: createLookup<Blook>([]),

    emojis: [],
    setEmojis: (emojis) => set({ emojis }),

    fonts: [],
    setFonts: (fonts) => set({ fonts, ...createFontHelpers(fonts) }),

    items: [],
    setItems: (items) => set({ items, getItemById: createLookup(items) }),
    getItemById: createLookup<Item>([]),

    itemShop: [],
    setItemShop: (itemShop) => set({ itemShop }),

    packs: [],
    setPacks: (packs) => set({ packs, getPackById: createLookup(packs) }),
    getPackById: createLookup<Pack>([]),

    rarities: [],
    setRarities: (rarities) => set({ rarities, getRarityById: createLookup(rarities) }),
    getRarityById: createLookup<Rarity>([]),

    titles: [],
    setTitles: (titles) => set({ titles, ...createTitleHelpers(titles) }),

    products: [],
    setProducts: (products) => set({ products, getProductById: createLookup(products) }),
    getProductById: createLookup<StripeProductEntity>([]),

    subscriptions: [],
    setSubscriptions: (subscriptions) => set({ subscriptions, getSubscriptionById: createLookup(subscriptions) }),
    getSubscriptionById: createLookup<StripeSubscriptionEntity>([]),

    stores: undefined,
    setStores: (stores) => set({ stores }),

    spinnyWheels: [],
    setSpinnyWheels: (spinnyWheels) => set({ spinnyWheels }),

    ...createTitleHelpers([]),
    ...createFontHelpers([])
}));
