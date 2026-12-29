import combineClasses from "@functions/core/combineClasses";
import { ASSETS } from "@constants/index";
import styles from "../home.module.scss";
import Wave from "@components/Wave";

const STEPS = [
    {
        title: "Open packs",
        text: "Spend your tokens on any pack in the market and tear it open."
    },
    {
        title: "Collect blooks",
        text: "Every pack has a Blook. Keep ripping to expand your collection."
    },
    {
        title: "Trade and sell",
        text: "Trade with other players or raw sell them."
    }
];

export default function HowItWorks() {
    return <>
        <section className={combineClasses([styles.section, styles.sectionBand])}>
            <div className={styles.sectionHeader}>
                <h2 className={styles.sectionTitle}>How it works</h2>
            </div>

            <div className={combineClasses([styles.sectionContent, styles.steps])}>
                {STEPS.map((step, index) => (
                    <div key={step.title} className={styles.step}>
                        <img className={styles.stepArt} src={ASSETS.ERROR404} alt="" draggable={false} />

                        <div className={styles.stepBody}>
                            <span className={styles.stepNumber}>{index + 1}</span>

                            <div>
                                <h3 className={styles.stepTitle}>{step.title}</h3>
                                <p className={styles.stepText}>{step.text}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </section>

        <Wave
            minHeight={0}
            maxHeight={100}
        />
    </>;
}
