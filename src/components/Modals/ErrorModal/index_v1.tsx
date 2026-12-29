import { useModal } from "@stores/ModalStore";
import { Modal } from "@components/index";
import { GenericButton } from "@components/Buttons";

import { ErrorModalProps } from "./errorModal.d";
import { InternalServerError } from "@blacket/types";

export default function ErrorModal({ onClick, children }: ErrorModalProps) {
    const closeModal = useModal((s) => s.closeModal);

    return (
        <>
            <Modal.ModalHeader>Error</Modal.ModalHeader>
            <Modal.ModalBody>{children ? children : InternalServerError.DEFAULT}</Modal.ModalBody>

            <Modal.ModalButtonContainer>
                <GenericButton onClick={() => {
                    if (onClick) onClick();

                    closeModal();
                }}>Okay</GenericButton>
            </Modal.ModalButtonContainer>
        </>
    );
}
