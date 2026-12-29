import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { useLoading } from "@stores/LoadingStore";
import { useUserStore } from "@stores/UserStore/index";
import { useModal } from "@stores/ModalStore/index";
import { api } from "@api/index";
import { Button } from "@components/index";
import { TooFastModal } from "./components/index";
import styles from "./rules.module.scss";

import { RuleObject } from "./rules.d";
import { InternalServerError } from "@blacket/types";

export default function Rules() {
    const setLoading = useLoading((s) => s.setLoading);
    const user = useUserStore((s) => s.user);
    const createModal = useModal((s) => s.createModal);

    const [error, setError] = useState<string | null>(null);
    const [loadingRules, setLoadingRules] = useState<boolean>(true);

    const [startedReading] = useState<Date>(new Date());
    const [rules, setRules] = useState<RuleObject | null>(null);

    const navigate = useNavigate();

    useEffect(() => {
        fetch(window.constructCDNUrl("/rules.json"))
            .then((res) => res.json())
            .then((data) => setRules(data))
            .catch(() => setError(InternalServerError.DEFAULT))
            .finally(() => setLoadingRules(false));
    }, []);

    const agree = () => {
        setLoading(true);

        api.users.readRules()
            .then(() => navigate("/dashboard"))
            .finally(() => setLoading(false));
    };

    if (loadingRules) return "Loading...";
    else if (error) return error;
    else if (rules) return (
        <div className={styles.container}>
            <div className={styles.rulesContainer}>
                <h2>{rules.header}</h2>

                {rules.rules.map((rule, index) => <div key={index}>
                    <h1>{rule.name}</h1>
                    <ReactMarkdown>{rule.content}</ReactMarkdown>
                </div>)}

                {user && <>
                    <h2>{rules.footer}</h2>

                    <Button.ClearButton
                        className={styles.button}
                        onClick={() => {
                            const timeTaken = new Date().getTime() - startedReading.getTime();
                            if (timeTaken < (300 * 1000)) return createModal(<TooFastModal startedReading={startedReading} submitCallback={agree} />);

                            agree();
                        }}
                    >
                        I Agree
                    </Button.ClearButton>
                </>}
            </div>
        </div>
    );
}
