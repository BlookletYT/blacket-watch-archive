import { useState } from "react";
import Turnstile from "react-turnstile";
import { useModal } from "@stores/ModalStore/index";
import { useUser } from "@stores/UserStore";
import { api } from "@api/index";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import { getAuctionName } from "@functions/blacket/getAuctionName";
import { ASSETS } from "@constants/index";
import { useAuctionEntity } from "../useAuctionEntity";
import { Modal, Button, ErrorContainer } from "@components/index";
import styles from "../auctionHouse.module.scss";

import { ModalProps } from "../auctionHouse.d";
import { AuctionTypeEnum } from "@blacket/types";

export default function BuyItNowModal({ auction }: ModalProps) {
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");
    const [captchaToken, setCaptchaToken] = useState<string>("");

    const closeModal = useModal((s) => s.closeModal);
    const { user } = useUser();
    const { blook, item } = useAuctionEntity(auction);

    if (!user) return null;

    const submit = () => {
        if (captchaToken === "") return setError("Please complete the captcha.");

        setLoading(true);
        api.auctions.buyItNow(auction, { captchaToken })
            .then(() => closeModal())
            .catch((err) => setError(getErrorMessage(err)))
            .finally(() => setLoading(false));
    };

    const headerText = getAuctionName(auction, blook, item, true);

    return (
        <>
            <Modal.ModalHeader>
                {headerText}
            </Modal.ModalHeader>

            <Modal.ModalBody>Would you like to purchase this {
                auction.type === AuctionTypeEnum.BLOOK
                    ? "blook"
                    : "item"
            } for <img className={styles.diamondPrice} src={ASSETS.ICONS.DIAMOND} /> {auction.price.toLocaleString()} diamonds?</Modal.ModalBody>

            <Turnstile
                sitekey={import.meta.env.VITE_TURNSTILE_SITE_KEY}
                onVerify={setCaptchaToken}
                theme="dark"
            />

            {error !== "" && <ErrorContainer>{error}</ErrorContainer>}

            <Modal.ModalButtonContainer loading={loading}>
                <Button.GenericButton onClick={submit} type="submit">Yes</Button.GenericButton>
                <Button.GenericButton onClick={closeModal}>No</Button.GenericButton>
            </Modal.ModalButtonContainer>
        </>
    );
}
