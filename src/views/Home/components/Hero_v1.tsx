import { useEffect, useRef } from "react";
import { TypeAnimation } from "react-type-animation";
import { useLoadedConfig } from "@stores/ConfigStore/index";
import { lerp } from "@functions/core/mathematics";
import combineClasses from "@functions/core/combineClasses";
import { ASSETS } from "@constants/index";
import { Button, Textfit } from "@components/index";
import styles from "../home.module.scss";
import podiumStyles from "../../Leaderboard/leaderboard.module.scss";

const EYE_MOVEMENT_SPEED = 0.04;
const EYE_MOVEMENT_INTENSITY = 5;

export default function Hero() {
    const config = useLoadedConfig();

    const eyesRef = useRef<HTMLImageElement>(null);

    useEffect(() => {
        const eyePos = { x: 0, y: 0 };
        let targetEyePos = { x: 0, y: 0 };
        let animationFrameId: number;

        const handleMouseMove = (e: MouseEvent) => {
            const eyeRect = eyesRef.current?.getBoundingClientRect();

            if (eyeRect) {
                const eyeCenterX = eyeRect.left + eyeRect.width / 2;
                const eyeCenterY = eyeRect.top + eyeRect.height / 2;
                const angle = Math.atan2(
                    e.clientY - eyeCenterY,
                    e.clientX - eyeCenterX
                );

                targetEyePos = {
                    x: Math.cos(angle) * EYE_MOVEMENT_INTENSITY,
                    y: Math.sin(angle) * EYE_MOVEMENT_INTENSITY
                };
            }
        };

        const animate = () => {
            eyePos.x = lerp(eyePos.x, targetEyePos.x, EYE_MOVEMENT_SPEED);
            eyePos.y = lerp(eyePos.y, targetEyePos.y, EYE_MOVEMENT_SPEED);

            if (eyesRef.current) {
                eyesRef.current.style.transform = `translate(${eyePos.x}px, ${eyePos.y}px)`;
            }

            animationFrameId = requestAnimationFrame(animate);
        };

        document.addEventListener("mousemove", handleMouseMove);
        animationFrameId = requestAnimationFrame(animate);

        return () => {
            document.removeEventListener("mousemove", handleMouseMove);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <div className={styles.heroContainer}>
            <div className={styles.heroLeft}>
                <div className={styles.mobileZoeyImage}>
                    <img
                        className={styles.mobileHead}
                        src={ASSETS.HOME.ZOEY_MOBILE_HEAD}
                        draggable={false}
                    />
                    <img
                        className={styles.mobilePaws}
                        src={ASSETS.HOME.ZOEY_MOBILE_PAWS}
                        draggable={false}
                    />
                </div>

                <Textfit className={styles.heroTitle} mode="single" min={0} max={1000}>
                    {config.name.toUpperCase()}
                </Textfit>

                <div className={styles.heroTextContainer}>
                    <p className={styles.heroText}>
                        The #1 community driven{" "}
                        <TypeAnimation
                            className={styles.heroTyped}
                            sequence={[
                                "trading",
                                2000,
                                "collecting",
                                2000,
                                "multiplayer",
                                2000,
                                "RNG",
                                2000
                            ]}
                            wrapper="span"
                            speed={50}
                            repeat={Infinity}
                        />
                        <br />
                        web-game for everyone!
                    </p>
                </div>

                <div className={styles.heroButtons}>
                    <Button.GenericButton
                        to="/register"
                        backgroundColor="var(--accent-color)"
                        useVhStyles
                        className={combineClasses([styles.heroButton, styles.buttonPrimary])}
                    >
                        Register
                    </Button.GenericButton>

                    <Button.GenericButton
                        icon="fa-brands fa-discord"
                        useVhStyles
                        className={styles.heroButton}
                        onClick={() => window.open(`https://discord.gg/${config.discordInvite}`, "_blank", "noopener,noreferrer")}
                    >
                        Discord
                    </Button.GenericButton>
                </div>
            </div>

            <div className={styles.heroRight}>
                <div className={styles.zoeyPlatform}>
                    <div className={combineClasses([podiumStyles.podiumPlacement, styles.platform])}>
                        <div className={combineClasses([podiumStyles.podiumTop, styles.platformTop])}>
                            <div className={styles.zoeyImage}>
                                <img
                                    src={ASSETS.HOME.ZOEY_BODY}
                                    className={styles.body}
                                    draggable={false}
                                />

                                <img
                                    ref={eyesRef}
                                    src={ASSETS.HOME.ZOEY_EYES}
                                    className={styles.eyes}
                                    draggable={false}
                                />

                                <img
                                    src={ASSETS.HOME.ZOEY_SCLERA}
                                    className={styles.sclera}
                                    draggable={false}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className={styles.heroArrowContainer}>
                <i className="fa-solid fa-arrow-down" />
            </div>
        </div>
    );
}
