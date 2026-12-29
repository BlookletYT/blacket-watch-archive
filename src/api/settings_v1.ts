import { localStorage } from "@functions/core/localStorage";
import { endpoints } from "./endpoints";
import { patchUser, withEffects } from "./effects";

export const settings = withEffects(endpoints.settings, {
    changeSetting: patchUser((user, dto) => ({ settings: { ...user.settings, [dto.key]: dto.value } })),
    changeUsername: patchUser((_user, dto) => ({ username: dto.newUsername })),
    changePassword: { success: (auth) => localStorage.set("token", auth.token) },
    changeChatColor: patchUser((user, dto) => ({ settings: { ...user.settings, chatColor: dto.color } })),
    enableOtp: patchUser((user) => ({ settings: { ...user.settings, otpEnabled: true } })),
    disableOtp: patchUser((user) => ({ settings: { ...user.settings, otpEnabled: false } }))
});
