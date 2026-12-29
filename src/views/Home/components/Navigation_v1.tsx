import { Link } from "react-router-dom";
import { Button } from "@components/index";
import styles from "../home.module.scss";

export default function Navigation() {
    return (
        <nav className={styles.navigation}>
            <Link to="/rules" className={styles.navigationLink}>Rules</Link>

            <Button.ClearButton to="/login" className={styles.navigationButton}>
                Log in
            </Button.ClearButton>
        </nav>
    );
}
