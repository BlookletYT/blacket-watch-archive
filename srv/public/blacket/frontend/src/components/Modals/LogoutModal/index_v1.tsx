import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useModal } from "@stores/ModalStore";
import { api, ApiError } from "@api/index";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import { Modal, ErrorContainer } from "@components/index";
import { GenericButton } from "@components/Buttons";

export default function LogoutModal() {
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    const navigate = useNavigate();

    const closeModal = useModal((s) => s.closeModal);

    return (
        <>
            <Modal.ModalHeader>Question</Modal.ModalHeader>
            <Modal.ModalBody>Are you sure you want to logout?</Modal.ModalBody>

            {error !== "" && <ErrorContainer>{error}</ErrorContainer>}

            <Modal.ModalButtonContainer loading={loading}>
                <GenericButton onClick={() => {
                    setLoading(true);
                    api.auth.logout()
                        .then(() => {
                            navigate("/login");

                            closeModal();
                        })
                        .catch((err: ApiError) => setError(getErrorMessage(err)))
                        .finally(() => setLoading(false));
                }}>Yes</GenericButton>

                <GenericButton onClick={() => closeModal()}>No</GenericButton>
            </Modal.ModalButtonContainer>
        </>
    );
}
