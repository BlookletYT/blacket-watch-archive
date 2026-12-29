import combineClasses from "@functions/core/combineClasses";
import { Button } from "@components/index";
import styles from "../home.module.scss";

export default function ClosingBand() {
    return (
        <section className={combineClasses([styles.section, styles.closing])}>
            <h2 className={styles.closingTitle}>Start your collection</h2>
            <p className={styles.sectionText}>Make an account and start opening today</p>

            <Button.GenericButton
                to="/register"
                backgroundColor="var(--accent-color)"
                className={combineClasses([styles.closingButton, styles.buttonPrimary])}
            >
                Register
            </Button.GenericButton>
        </section>
    );
}
