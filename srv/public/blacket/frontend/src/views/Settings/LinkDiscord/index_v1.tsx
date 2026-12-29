import { useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useLoading } from "@stores/LoadingStore/index";
import { useModal } from "@stores/ModalStore/index";
import { api, ApiError } from "@api/index";
import { DISCORD_OAUTH_MESSAGE_TYPE } from "@api/discord";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import { Modal } from "@components/index";

export default function SettingsLinkDiscord() {
    const setLoading = useLoading((s) => s.setLoading);
    const createModal = useModal((s) => s.createModal);

    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const code = searchParams.get("code");
    const state = searchParams.get("state");

    useEffect(() => {
        if (window.opener && window.opener !== window) {
            window.opener.postMessage({ type: DISCORD_OAUTH_MESSAGE_TYPE, code, state }, window.location.origin);

            const closeTimeout = setTimeout(() => window.close(), 1000);

            return () => clearTimeout(closeTimeout);
        }

        if (!code || !state) return navigate("/settings");

        setLoading("Linking Discord");

        api.discord.linkAccount({ code, state })
            .then(() => {
                navigate("/settings");
            })
            .catch((err: ApiError) => {
                createModal(<Modal.ErrorModal onClick={() => navigate("/settings")}>{getErrorMessage(err)}</Modal.ErrorModal>);
            })
            .finally(() => {
                setLoading(false);
            });
    }, [code, state]);

    return null;
}

