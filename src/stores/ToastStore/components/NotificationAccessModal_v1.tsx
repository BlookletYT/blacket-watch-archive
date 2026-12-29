import { useModal } from "@stores/ModalStore";
import { useLoadedConfig } from "@stores/ConfigStore/index";
import { Modal, Button } from "@components/index";

export default function NotificationAccessModal() {
    const closeModal = useModal((s) => s.closeModal);
    const config = useLoadedConfig();

    return (
        <>
            <Modal.ModalHeader>Notification Access</Modal.ModalHeader>

            <Modal.ModalBody>
                {config.name} requires access to notifications to function properly.
                <br />
                Please allow notifications to continue.
            </Modal.ModalBody>

            <Modal.ModalButtonContainer>
                <Button.GenericButton onClick={() => {
                    Notification.requestPermission()
                        .then(() => closeModal());
                }}>Allow</Button.GenericButton>
            </Modal.ModalButtonContainer>
        </>
    );
}
