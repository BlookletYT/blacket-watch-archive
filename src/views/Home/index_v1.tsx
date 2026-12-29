import { ClosingBand, FeatureGrid, Footer, Hero, HowItWorks, Navigation, RarityLadder } from "./components/index";
import styles from "./home.module.scss";

export default function Home() {
    return (
        <>
            <div className={styles.heroSection}>
                <Navigation />
                <Hero />
            </div>

            <HowItWorks />
            <FeatureGrid />
            <ClosingBand />
            <RarityLadder />
            <Footer />
        </>
    );
}
