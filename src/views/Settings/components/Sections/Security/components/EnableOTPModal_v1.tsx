import { useEffect, useRef, useState } from "react";
import { useModal } from "@stores/ModalStore/index";
import { useUser } from "@stores/UserStore/index";
import { useLoadedConfig } from "@stores/ConfigStore/index";
import { api, ApiError } from "@api/index";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import { Modal, Button, Form, Input, ErrorContainer } from "@components/index";
import { toDataURL } from "qrcode";

export default function EnableOTPModal() {
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    const [qrCodeImage, setQRCodeImage] = useState<string>("");
    const [otpCode, setOTPCode] = useState<string>("");

    const inputRef = useRef<HTMLInputElement>(null);

    const closeModal = useModal((s) => s.closeModal);
    const { user } = useUser();
    const config = useLoadedConfig();

    const submit = () => {
        if (otpCode.length !== 6) return;

        setLoading(true);

        api.settings.enableOtp({ otpCode })
            .then(() => closeModal())
            .catch((err: ApiError) => setError(getErrorMessage(err)))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        if (!user) return;

        inputRef.current?.focus();

        api.auth.generateOtpSecret()
            .then((otp) => {
                toDataURL(`otpauth://totp/${user.username}?secret=${otp.otpSecret}&issuer=${encodeURIComponent(config.name)}`)
                    .then((url: string) => setQRCodeImage(url))
                    .catch(() => setError("Unable to generate QR code."));
            })
            .catch(() => setError("Unable to generate QR code."));
    }, []);

    if (!user) return null;

    return (
        <>
            <Modal.ModalHeader>Enable OTP</Modal.ModalHeader>
            <Modal.ModalBody>Please scan the QR code below with your authenticator app.</Modal.ModalBody>

            {qrCodeImage !== "" ? <img src={qrCodeImage} style={{ marginBottom: "10px", borderRadius: "10px" }} /> : <Modal.ModalBody>Loading QR code...</Modal.ModalBody>}

            <Form onSubmit={submit}>
                <Input ref={inputRef} icon="fas fa-key" placeholder="OTP / 2FA Code" value={otpCode} onChange={(e) => {
                    const value = e.target.value;

                    if (value.match(/[^0-9]/)) return;
                    if (value.length > 6) return;

                    setOTPCode(e.target.value);
                    setError("");
                }} autoComplete="off" />
            </Form>

            {error !== "" && <ErrorContainer>{error}</ErrorContainer>}

            <Modal.ModalButtonContainer loading={loading}>
                <Button.GenericButton onClick={submit} type="submit">Enable</Button.GenericButton>
                <Button.GenericButton onClick={closeModal}>Cancel</Button.GenericButton>
            </Modal.ModalButtonContainer>

            <Modal.ModalBody>After scanning the QR code, please enter the OTP / 2FA code you get from it below.<br />If the code doesn't work, try rescanning the QR code.</Modal.ModalBody>
        </>
    );
}
