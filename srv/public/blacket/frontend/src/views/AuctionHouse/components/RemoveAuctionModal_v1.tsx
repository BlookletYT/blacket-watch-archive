import { useState } from "react";
import { useModal } from "@stores/ModalStore/index";
import { useUser } from "@stores/UserStore";
import { api } from "@api/index";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import { getAuctionName } from "@functions/blacket/getAuctionName";
import { useAuctionEntity } from "../useAuctionEntity";
import { Modal, Button, ErrorContainer } from "@components/index";

import { ModalProps } from "../auctionHouse.d";

export default function RemoveAuctionModal({ auction }: ModalProps) {
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    const closeModal = useModal((s) => s.closeModal);
    const { user } = useUser();
    const { blook, item } = useAuctionEntity(auction);

    if (!user) return null;

    const submit = () => {
        setLoading(true);
        api.auctions.removeAuction(auction.id)
            .then(() => closeModal())
            .catch((err) => setError(getErrorMessage(err)))
            .finally(() => setLoading(false));
    };

    const headerText = getAuctionName(auction, blook, item, true);

    if (auction.bids.length > 0) return (
        <>
            <Modal.ModalHeader>
                {headerText}
            </Modal.ModalHeader>

            <Modal.ModalBody>You cannot remove a listing with bids on it.</Modal.ModalBody>

            <Modal.ModalButtonContainer loading={loading}>
                <Button.GenericButton onClick={closeModal}>Close</Button.GenericButton>
            </Modal.ModalButtonContainer>
        </>
    );
    else return (
        <>
            <Modal.ModalHeader>
                {headerText}
            </Modal.ModalHeader>

            <Modal.ModalBody>Are you sure you want to remove your listing?</Modal.ModalBody>

            {error !== "" && <ErrorContainer>{error}</ErrorContainer>}

            <Modal.ModalButtonContainer loading={loading}>
                <Button.GenericButton onClick={submit} type="submit">Yes</Button.GenericButton>
                <Button.GenericButton onClick={closeModal}>No</Button.GenericButton>
            </Modal.ModalButtonContainer>
        </>
    );
}
