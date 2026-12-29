import { Button, Container } from "@components/index";
import { STAFF_CATEGORIES } from "./categories";
import styles from "./staff.module.scss";

export default function StaffPanel() {
    return (
        <div className={styles.panelContainer}>
            {STAFF_CATEGORIES.map((category) => (
                <Container.LabeledContainer key={category.label} icon={category.icon} label={category.label}>
                    <div className={styles.tools}>
                        {category.tools.map((tool) => (
                            <Button.GenericButton key={tool.link} to={tool.link} icon={tool.icon}>
                                {tool.text}
                            </Button.GenericButton>
                        ))}
                    </div>
                </Container.LabeledContainer>
            ))}
        </div>
    );
}
