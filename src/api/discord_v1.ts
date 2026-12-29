import { endpoints } from "./endpoints";
import { updateUser, withEffects } from "./effects";

import { DiscordLinkDto } from "@blacket/types";

// postMessage type the /settings/link-discord popup sends back to the window that opened it
export const DISCORD_OAUTH_MESSAGE_TYPE = "blacket:discord-oauth";

const POPUP_WIDTH = 600;
const POPUP_HEIGHT = 800;
const POPUP_CLOSED_POLL_MS = 500;

export const discord = {
    ...withEffects(endpoints.discord, {
        linkAccount: {
            success: (discordUser) => updateUser((user) => {
                const now = new Date();

                return {
                    discord: {
                        discordId: discordUser.id,
                        username: discordUser.username,
                        avatar: discordUser.avatar ?? null,
                        createdAt: now,
                        updatedAt: now,
                        userId: user.id
                    }
                };
            })
        }
    }),

    openOAuthPopup: () => new Promise<DiscordLinkDto | null>((resolve, reject) => {
        const left = window.screenX + (window.outerWidth - POPUP_WIDTH) / 2;
        const top = window.screenY + (window.outerHeight - POPUP_HEIGHT) / 2;
        const popup = window.open(
            "about:blank",
            "discord-oauth",
            `width=${POPUP_WIDTH},height=${POPUP_HEIGHT},left=${left},top=${top},popup=yes,scrollbars=yes`
        );

        let pollTimeout: ReturnType<typeof setTimeout>;

        const cleanup = () => {
            clearTimeout(pollTimeout);
            window.removeEventListener("message", onMessage);
        };

        const onMessage = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== popup) return;
            if (event.data?.type !== DISCORD_OAUTH_MESSAGE_TYPE) return;

            cleanup();
            popup?.close();

            const { code, state } = event.data;
            resolve(code && state ? { code, state } : null);
        };

        window.addEventListener("message", onMessage);

        endpoints.discord.createOAuthUrl()
            .then(({ url }) => {
                if (!popup) {
                    cleanup();
                    window.location.assign(url);
                    return;
                }

                popup.location.href = url;
                popup.focus();

                pollTimeout = setTimeout(function check() {
                    if (!popup.closed) return pollTimeout = setTimeout(check, POPUP_CLOSED_POLL_MS);

                    cleanup();
                    resolve(null);
                }, POPUP_CLOSED_POLL_MS);
            })
            .catch((err) => {
                cleanup();
                popup?.close();
                reject(err);
            });
    })
};
