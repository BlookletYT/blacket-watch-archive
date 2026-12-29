import { useLoadedConfig } from "@stores/ConfigStore/index";
import { SectionProps } from "../legal.d";

export default function Section({ title, children }: SectionProps) {
    const config = useLoadedConfig();

    const content = children
        .replace(/{name}/gi, config.name)
        .split("\n");

    return (
        <>
            <div style={{ fontSize: "25px", marginBottom: "-15px", fontWeight: 700 }}>{title}</div>
            <br />
            <div>{content.map((line, index) => <div key={index}>{line}</div>)}</div>
            <br />
        </>
    );
}
