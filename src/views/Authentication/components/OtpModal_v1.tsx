import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Turnstile from "react-turnstile";
import { useModal } from "@stores/ModalStore";
import { api } from "@api/index";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import { Modal, Button, Form, Input, ErrorContainer } from "@components/index";

export default function OtpModal({ username, password }: { username: string, password: string }) {
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");
    const [otpCode, setOTPCode] = useState("");
    const [captchaToken, setCaptchaToken] = useState<string>("");
    const [tries, setTries] = useState<number>(0);

    const navigate = useNavigate();

    const closeModal = useModal((s) => s.closeModal);

    return (
        <>
            <Modal.ModalHeader>OTP Required</Modal.ModalHeader>
            <Modal.ModalBody>Please fill out your OTP code below to login.</Modal.ModalBody>

            <Form>
                <Input icon="fas fa-key" placeholder="OTP / 2FA Code" value={otpCode} onChange={(e) => {
                    setError("");
                    setOTPCode(e.target.value);
                }} autoComplete="off" />
            </Form>

            <Turnstile
                key={tries}
                sitekey={import.meta.env.VITE_TURNSTILE_SITE_KEY}
                onVerify={setCaptchaToken}
                theme="dark"
            />

            {error !== "" && <ErrorContainer>{error}</ErrorContainer>}

            <Modal.ModalButtonContainer loading={loading}>
                <Button.GenericButton onClick={() => {
                    if (otpCode === "") return setError("Please enter your OTP code.");

                    setLoading(true);
                    api.auth.login({ username, password, otpCode, captchaToken })
                        .then(() => {
                            closeModal();
                            navigate("/dashboard");
                        })
                        .catch((err) => {
                            setTries(tries + 1);

                            setError(getErrorMessage(err));
                        })
                        .finally(() => setLoading(false));
                }}>Login</Button.GenericButton>
                <Button.GenericButton onClick={() => closeModal()}>Cancel</Button.GenericButton>
            </Modal.ModalButtonContainer>
        </>
    );
}
