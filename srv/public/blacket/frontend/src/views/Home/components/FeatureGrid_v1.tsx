import combineClasses from "@functions/core/combineClasses";
import { ASSETS } from "@constants/index";
import styles from "../home.module.scss";

const FEATURES = [
    {
        title: "Trading Plaza",
        text: "Walk around a shared plaza and trade blooks and tokens with other players."
    },
    {
        title: "Auction House",
        text: "Put blooks and items up for auction, bid on what others are selling, or buy it now."
    },
    {
        title: "Chat",
        text: "Talk with the whole community, your friends, or your clan."
    },
    {
        title: "Leaderboard",
        text: "Climb the leaderboard and show off your true skills."
    }
];

export default function FeatureGrid() {
    return (
        <section className={styles.section}>
            <div className={styles.sectionHeader}>
                <div>
                    <h2 className={styles.sectionTitle}>More than packs</h2>
                    <p className={styles.sectionText}>What you can do with your blooks once you have them</p>
                </div>
            </div>

            <div className={combineClasses([styles.sectionContent, styles.features])}>
                {FEATURES.map((feature) => (
                    <div key={feature.title} className={styles.feature}>
                        <div>
                            <h3 className={styles.featureTitle}>{feature.title}</h3>
                            <p className={styles.featureText}>{feature.text}</p>
                        </div>

                        <img className={styles.featureArt} src={ASSETS.ERROR404} alt="" draggable={false} />
                    </div>
                ))}
            </div>
        </section>
    );
}
