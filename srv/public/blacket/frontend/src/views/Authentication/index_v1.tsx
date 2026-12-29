import { useState } from "react";
import Turnstile from "react-turnstile";
import { useLoading } from "@stores/LoadingStore";
import { api } from "@api/index";
import { Button, ErrorContainer, Input, Toggle } from "@components/index";
import { AuthWater } from "./components";
import combineClasses from "@functions/core/combineClasses";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import styles from "./authentication.module.scss";

import { USERNAME_REGEX } from "@blacket/types";
import { AuthenticationType, AuthenticationProps } from "./authentication.d";

export default function Authentication({ type }: AuthenticationProps) {
    const [username, setUsername] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [checked, setChecked] = useState<boolean>(false);
    const [otpRequired, setOtpRequired] = useState<boolean>(false);
    const [otpCode, setOtpCode] = useState<string>("");
    const [captchaToken, setCaptchaToken] = useState<string>("");
    const [error, setError] = useState<string>("");
    const [tries, setTries] = useState<number>(0);

    const setLoading = useLoading((s) => s.setLoading);

    const submitForm = async () => {
        if (username === "") return setError("Where's the username?");
        if (password === "") return setError("Where's the password?");

        if (!USERNAME_REGEX.test(username)) return setError("Username can only contain letters, numbers, underscores, and dashes.");

        if (type === AuthenticationType.LOGIN) {
            setLoading("Logging in");
            api.auth.login({ username, password, otpCode: (otpRequired ? otpCode : undefined), captchaToken })
                .then(() => setLoading(false))
                .catch((err) => {
                    setTries((prev) => prev + 1);

                    if (err.status === 401) return setOtpRequired(true), setLoading(false);

                    setError(getErrorMessage(err));

                    setLoading(false);
                });
        } else if (type === AuthenticationType.REGISTER) {
            if (!checked) return setError("You must agree to our Privacy Policy and Terms of Service.");

            setLoading("Registering");
            api.auth.register({ username, password, captchaToken })
                .then(() => setLoading(false))
                .catch((err) => {
                    setTries((prev) => prev + 1);

                    setError(getErrorMessage(err));

                    setLoading(false);
                });
        }
    };

    return (
        <>
            <div className={styles.background} style={{
                backgroundImage: `url('${window.constructCDNUrl("/content/auth-background.png")}')`
            }} />

            <AuthWater />

            <div className={styles.container}>
                <div className={styles.leftSide}>
                    <form className={combineClasses([styles.inside, styles.glass])}>
                        <div className={combineClasses([styles.header, styles.glassZ])}>
                            {type === AuthenticationType.LOGIN ? "Login" : "Register"}
                        </div>

                        <Input
                            icon="fas fa-user"
                            placeholder="Username"
                            type="text"
                            autoComplete="username"
                            maxLength={16}
                            onChange={(e) => {
                                setUsername(e.target.value);
                                setOtpRequired(false);
                                setOtpCode("");
                                setError("");
                            }}
                            className={combineClasses([styles.input, styles.glassZ])}
                        />

                        <Input
                            icon="fas fa-lock"
                            placeholder="Password"
                            type="password"
                            autoComplete="password"
                            onChange={(e) => {
                                setPassword(e.target.value);
                                setError("");
                            }}
                            className={combineClasses([styles.input, styles.glassZ])}
                        />

                        {otpRequired && (
                            <Input
                                icon="fas fa-key"
                                placeholder="OTP / 2FA Code"
                                type="text"
                                autoComplete="off"
                                onChange={(e) => {
                                    setOtpCode(e.target.value);
                                    setError("");
                                }}
                                className={combineClasses([styles.input, styles.glassZ])}
                            />
                        )}

                        {type === AuthenticationType.REGISTER && <>
                            <div className={combineClasses([styles.agreeHolder, styles.glassZ])}>
                                <Toggle
                                    checked={checked}
                                    onClick={() => {
                                        setChecked(!checked);
                                        setError("");
                                    }}>
                                    <div className={styles.agreeText}>
                                        I agree to the <a href="/terms" target="_blank">Terms of Service</a>, I am over the age of 13,
                                        and I hold no liability or harm to the creators of this website.
                                    </div>
                                </Toggle>
                            </div>
                        </>}

                        <Turnstile
                            key={tries}
                            sitekey={import.meta.env.VITE_TURNSTILE_SITE_KEY}
                            onVerify={setCaptchaToken}
                            theme="light"
                            className={styles.glassZ}
                        />

                        <Button.ClearButton style={{ marginTop: 10, fontSize: 25, padding: "5px 20px" }} onClick={submitForm}>
                        {type === AuthenticationType.LOGIN ? "Login" : "Register"}
                    </Button.ClearButton>

                    {error && <ErrorContainer style={{ marginTop: 15, marginBottom: 0 }}>{error}</ErrorContainer>}
                </form>
            </div>

            {/* <div className={styles.rightSide}>
                    <img src={ASSETS.YAPBOT} className={styles.rightImage} />

                    <div className={styles.rightText}>

                    </div>
                </div> */}
        </div >

            <svg style={{ display: "none", zIndex: -1 }}>
                <filter id="displacementFilter">
                    <feTurbulence
                        type="turbulence"
                        baseFrequency={0.01}
                        numOctaves={2}
                        result="turbulence"
                    />
                    <feDisplacementMap
                        in="SourceGraphic"
                        in2="turbulence"
                        scale={50}
                        xChannelSelector="R"
                        yChannelSelector="G"
                    />
                </filter>
            </svg>
        </>
    );
}
