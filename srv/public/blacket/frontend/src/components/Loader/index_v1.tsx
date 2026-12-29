import { LoaderProps } from "./loader.d";
import combineClasses from "@functions/core/combineClasses";
import styles from "./loader.module.scss";

export default function Loader({ motionless = false, noModal = false, message, className = "", ...props }: LoaderProps) {
    if (!noModal) return (
        <div className={styles.loadingModal}>
            <div className={combineClasses([styles.loader, className])} style={message ? { marginBottom: 100 } : {}} {...props}>
                <div className={styles.loaderSpinner} data-motionless={motionless} />
            </div>

            {message && <div className={styles.loaderMessage}>{message}</div>}
        </div>
    );

    else return (
        <div className={combineClasses([styles.loader, className])} {...props}>
            <div className={styles.loaderSpinner} data-motionless={motionless} />

            {message && <div className={styles.loaderMessage}>{message}</div>}
        </div>
    );
}
