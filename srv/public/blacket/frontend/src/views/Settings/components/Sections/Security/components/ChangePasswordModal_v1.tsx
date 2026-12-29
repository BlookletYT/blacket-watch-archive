import { useState } from "react";
import { useModal } from "@stores/ModalStore/index";
import { api, ApiError } from "@api/index";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import { Modal, Button, Form, Input, ErrorContainer } from "@components/index";

export default function ChangePasswordModal() {
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    const [oldPassword, setOldPassword] = useState<string>("");
    const [newPassword, setNewPassword] = useState<string>("");

    const closeModal = useModal((s) => s.closeModal);

    return (
        <>
            <Modal.ModalHeader>Change Password</Modal.ModalHeader>
            <Modal.ModalBody>Please fill out the form below to change your password.</Modal.ModalBody>

            <Form>
                <Input icon="fas fa-lock" placeholder="Old Password" type="password" value={oldPassword} onChange={(e) => {
                    setOldPassword(e.target.value);
                    setError("");
                }} autoComplete="password" />

                <Input icon="fas fa-lock" placeholder="New Password" type="password" value={newPassword} onChange={(e) => {
                    setNewPassword(e.target.value);
                    setError("");
                }} autoComplete="off" />
            </Form>

            {error !== "" && <ErrorContainer>{error}</ErrorContainer>}

            <Modal.ModalButtonContainer loading={loading}>
                <Button.GenericButton onClick={() => {
                    setLoading(true);
                    api.settings.changePassword({ oldPassword, newPassword })
                        .then(() => closeModal())
                        .catch((err: ApiError) => setError(getErrorMessage(err)))
                        .finally(() => setLoading(false));
                }}>Change</Button.GenericButton>
                <Button.GenericButton onClick={() => closeModal()}>Cancel</Button.GenericButton>
            </Modal.ModalButtonContainer>
        </>
    );
}
