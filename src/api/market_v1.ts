import { useData } from "@stores/DataStore/index";
import { endpoints } from "./endpoints";
import { updateUser, withEffects } from "./effects";

export const market = withEffects(endpoints.market, {
    openPack: {
        success: (blook, dto) => updateUser((user) => ({
            blooks: [...user.blooks, blook],
            tokens: user.tokens - (useData.getState().getPackById(dto.packId)?.price ?? 0),
            statistics: { ...user.statistics, packsOpened: user.statistics.packsOpened + 1 }
        }))
    }
});
