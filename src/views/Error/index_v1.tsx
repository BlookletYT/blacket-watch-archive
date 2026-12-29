import { useEffect } from "react";
import { useRouteError } from "react-router-dom";
import * as Tone from "tone";
import { useConfig } from "@stores/ConfigStore/index";
import { api } from "@api/index";
import { Background, Button } from "@components/index";
import { ASSETS } from "@constants/index";
import { Image } from "./components/index";
import styles from "./error.module.scss";

import { ErrorCode, ErrorProps } from "./error.d";

const ERROR_IMAGES: Record<ErrorCode, string> = {
    [ErrorCode.UNKNOWN]: ASSETS.ERROR,
    [ErrorCode.NOT_FOUND]: ASSETS.ERROR404,
    [ErrorCode.BLACKLISTED]: ASSETS.ERROR403,
    [ErrorCode.MAINTENANCE]: ASSETS.ERROR502
};

export default function Error({ code, reason }: ErrorProps) {
    const error: any = useRouteError();
    // can be null here, this view is also shown when the config itself failed to load
    const config = useConfig((s) => s.config);

    let reasonText = "breaking rules";
    let reasonEndTime = `at ${new Date()}`;

    if (reason) {
        const reasonArray = reason?.split("|");

        reasonText = reasonArray?.[0] ?? "breaking rules";
        reasonEndTime = `at ${new Date(reasonArray?.[1]).toLocaleDateString() ?? "never"}`;
    }

    useEffect(() => {
        Tone.start().then(() => {
            const player = new Tone.Player(ASSETS.AUDIO.ERROR).toDestination();

            player.autostart = true;
        });

        if (code === ErrorCode.MAINTENANCE) {
            let active = true;

            const pollServer = () => {
                if (!active) return;

                api.default.get()
                    .then(() => window.location.reload())
                    .catch(() => setTimeout(pollServer, 1000));
            };

            pollServer();

            return () => {
                active = false;
            };
        }
    }, [code]);

    useEffect(() => {
        const title = {
            [ErrorCode.UNKNOWN]: "Error",
            [ErrorCode.NOT_FOUND]: "Not Found",
            [ErrorCode.BLACKLISTED]: "Blacklisted",
            [ErrorCode.MAINTENANCE]: "Maintenance"
        }[code];

        if (title) document.title = config ? `${title} | ${config.name}` : title;
    }, [code, config]);

    return (
        <>
            {code !== ErrorCode.NOT_FOUND && <Background />}

            <div className={styles.body}>
                <div className={styles.container}>
                    <div className={styles.top}>
                        {code === ErrorCode.MAINTENANCE ? "Oops!" : code === ErrorCode.BLACKLISTED ? "Uh Oh..." : code === ErrorCode.UNKNOWN ? "Something went wrong" : ""}
                    </div>

                    <Image src={ERROR_IMAGES[code]} alt="Error Image" />

                    <div className={styles.bottom}>
                        {code === ErrorCode.MAINTENANCE ? <>
                            It looks like our servers are having some troubles at the moment. <br /> Please come back at a later time while we fix this.
                        </> : code === ErrorCode.BLACKLISTED ? <>
                            It looks like you have been blacklisted for {reasonText}. <br /> Your blacklist will expire {reasonEndTime}.
                        </> : code === ErrorCode.UNKNOWN ? <>
                            Sorry, an unexpected error has occurred. Please report this to the developers.

                            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 20 }}>
                                <Button.GenericButton onClick={() => {
                                    navigator.clipboard.writeText(JSON.stringify({
                                        message: error.message,
                                        stack: error.stack
                                    }, null, 4));
                                }}>
                                    Copy Callstack
                                </Button.GenericButton>
                            </div>
                        </> : <>
                            We tried our best looking for what you requested <br /> but we couldn't find anything!
                        </>}
                    </div>
                </div>
            </div>
        </>
    );
}
