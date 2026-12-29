import { Link } from "react-router-dom";
import { useLoadedConfig } from "@stores/ConfigStore/index";
import { BlookShelf, DividerContainer } from "./index";
import combineClasses from "@functions/core/combineClasses";
import { ASSETS } from "@constants/index";
import styles from "../home.module.scss";

const FOOTER_COLUMNS = [
    {
        title: "Play",
        links: [
            { name: "Register", to: "/register" },
            { name: "Log in", to: "/login" }
        ]
    },
    {
        title: "Community",
        links: [
            { name: "Rules", to: "/rules" }
        ],
        discord: true
    },
    {
        title: "Legal",
        links: [
            { name: "Terms", to: "/terms" },
            { name: "Privacy", to: "/privacy" },
            { name: "EULA", to: "/eula" }
        ]
    }
];

export default function Footer() {
    const config = useLoadedConfig();

    return (
        <footer className={styles.footer}>
            <BlookShelf />

            <div className={combineClasses([styles.sectionContent, styles.footerContent])}>
                <div>
                    <div className={styles.footerLogo}>
                        <img className={styles.footerLogoImage} src={ASSETS.LOGO} alt="" draggable={false} />
                        <div className={styles.footerName}>{config.name.toUpperCase()}</div>
                    </div>

                    <p className={styles.footerText}>The #1 community driven web-game for everyone!</p>
                </div>

                <nav className={styles.footerColumns}>
                    {FOOTER_COLUMNS.map((column) => (
                        <div key={column.title} className={styles.footerColumn}>
                            <div className={styles.footerColumnTitle}>{column.title}</div>

                            {column.links.map((link) => (
                                <Link key={link.to} to={link.to} className={styles.footerLink}>{link.name}</Link>
                            ))}

                            {column.discord && <a
                                href={`https://discord.gg/${config.discordInvite}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.footerLink}
                            >
                                Discord
                            </a>}
                        </div>
                    ))}
                </nav>
            </div>

            <div className={styles.sectionContent}>
                <DividerContainer />

                <div className={styles.footerBottom}>
                    &copy; {new Date().getFullYear()} {config.name}
                </div>
            </div>
        </footer>
    );
}
