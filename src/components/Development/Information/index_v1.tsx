import { useConfig } from "@stores/ConfigStore/index";
import { useSocket, useSocketLatency } from "@stores/SocketStore/index";
import { useUserStore } from "@stores/UserStore/index";
import { useResource } from "@stores/ResourceStore/index";
import styles from "./information.module.scss";

import { Mode } from "@blacket/types";

export default function Information() {
    const config = useConfig((s) => s.config);

    if (!config || config.mode === Mode.PROD) return null;

    return <InformationContent version={config.version} mode={config.mode} />;
}

function InformationContent({ version, mode }: { version: string; mode: string; }) {
    const socketId = useSocket((s) => s.socket?.id);
    const connected = useSocket((s) => s.connected);
    const { latency } = useSocketLatency();
    const username = useUserStore((s) => s.user?.username);
    const userId = useUserStore((s) => s.user?.id);
    const resourceCount = useResource((s) => s.resources.length);

    return (<>
        <div className={styles.main}>
            <div className={styles.wipText}>
                BLACKET v{version} {mode}
            </div>

            <div data-left={true} className={styles.container}>
                {userId ? `${username} (${userId})` : ""}
                <br />
                {connected ? "CONNECTED" : "DISCONNECTED"}
                {socketId ? ` [${socketId}]` : ""}
                <br />
                LATENCY: {latency}ms
            </div>

            <div className={styles.container}>
                RESOURCES: {resourceCount}
            </div>
        </div>
    </>);
}
