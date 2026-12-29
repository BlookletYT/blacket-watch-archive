import { useData } from "@stores/DataStore/index";
import { endpoints } from "./endpoints";
import { patchUser, withEffects } from "./effects";

import { SHINY_SELL_MULTIPLIER } from "@blacket/common";

export const blooks = withEffects(endpoints.blooks, {
    sellBlooks: patchUser((user, dto) => {
        const data = useData.getState();
        let diamondsEarned = 0;

        for (const blookId of dto.blooks) {
            const userBlook = user.blooks.find((b) => b.id === blookId);
            if (!userBlook) continue;

            const blook = data.getBlookById(userBlook.blookId);
            if (!blook) continue;

            diamondsEarned += blook.price * (userBlook.shiny ? SHINY_SELL_MULTIPLIER : 1);
        }

        return {
            blooks: user.blooks.filter((blook) => !dto.blooks.includes(blook.id)),
            diamonds: user.diamonds + diamondsEarned
        };
    })
});
