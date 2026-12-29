import { PrivateUser, UserBlook, UserItem } from "@blacket/types";

export interface InventoryIndex {
    userId: string;
    blookAmount: (blookId: number, shiny: boolean) => number;
    firstUserBlook: (blookId: number, shiny: boolean) => UserBlook | null;
    userItems: (itemId: number) => UserItem[];
}

const blookKey = (blookId: number, shiny: boolean) => `${blookId}:${shiny ? 1 : 0}`;

export function buildInventoryIndex(userId: string, blooks: PrivateUser["blooks"], items: PrivateUser["items"]): InventoryIndex {
    const counts = new Map<string, number>();
    const firsts = new Map<string, UserBlook>();
    const itemsById = new Map<number, UserItem[]>();

    for (const blook of blooks) {
        const key = blookKey(blook.blookId, blook.shiny);

        counts.set(key, (counts.get(key) ?? 0) + 1);
        if (!firsts.has(key)) firsts.set(key, blook);
    }

    for (const item of items) {
        const list = itemsById.get(item.itemId);

        if (list) list.push(item);
        else itemsById.set(item.itemId, [item]);
    }

    return {
        userId,
        blookAmount: (blookId, shiny) => counts.get(blookKey(blookId, shiny)) ?? 0,
        firstUserBlook: (blookId, shiny) => firsts.get(blookKey(blookId, shiny)) ?? null,
        userItems: (itemId) => itemsById.get(itemId) ?? []
    };
}
