import { useLoadedConfig } from "@stores/ConfigStore/index";
import { TitleProps } from "../legal.d";

export default function Title({ children }: TitleProps) {
    const config = useLoadedConfig();

    return (
        <div style={{ fontSize: "50px", fontFamily: "var(--heading-font)" }}>
            {config.name.toUpperCase()} {children}
        </div>
    );
}
