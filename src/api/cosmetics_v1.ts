import { useData } from "@stores/DataStore/index";
import { endpoints } from "./endpoints";
import { patchUser, updateUser, withEffects } from "./effects";

export const cosmetics = withEffects(endpoints.cosmetics, {
    changeAvatar: patchUser((user, dto) => ({
        avatar: user.blooks.find((blook) => blook.id === dto.id),
        customAvatar: undefined
    })),
    uploadAvatar: { success: (upload) => updateUser(() => ({ customAvatar: upload })) },

    changeBanner: patchUser((user, dto) => ({
        bannerId: useData.getState().getBannerById(dto.bannerId)?.imageId ?? user.bannerId,
        customBanner: undefined
    })),
    uploadBanner: { success: (upload) => updateUser(() => ({ customBanner: upload })) },

    changeTitle: patchUser((_user, dto) => ({ titleId: dto.titleId })),
    changeColorTier1: patchUser((_user, dto) => ({ color: dto.color })),
    changeColorTier2: patchUser((_user, dto) => ({ color: dto.color })),
    changeFont: patchUser((_user, dto) => ({ fontId: dto.fontId }))
});
