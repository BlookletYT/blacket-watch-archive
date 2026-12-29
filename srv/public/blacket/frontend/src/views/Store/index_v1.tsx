import { useEffect, useState } from "react";
import { Tooltip } from "react-tooltip";
import Textfit from "react-textfit";
import { Button, MiniNavbar, SidebarBody } from "@components/index";
import { ASSETS } from "@constants/index";
import { Category, Product, ProductModal, Subscription } from "./components/index";
import { useUser } from "@stores/UserStore/index";
import { useLoadedConfig } from "@stores/ConfigStore/index";
import { useLoading } from "@stores/LoadingStore/index";
import { useModal } from "@stores/ModalStore/index";
import { useData } from "@stores/DataStore/index";
import { api } from "@api/index";
import styles from "./store.module.scss";

import { BillingIntervalEnum } from "@blacket/types";

export default function Store() {
    const { user } = useUser();
    const config = useLoadedConfig();

    const setLoading = useLoading((s) => s.setLoading);
    const createModal = useModal((s) => s.createModal);
    const stores = useData((s) => s.stores);
    const setStores = useData((s) => s.setStores);
    const getProductById = useData((s) => s.getProductById);
    const subscriptions = useData((s) => s.subscriptions);

    useEffect(() => {
        if (stores) return;

        setLoading(true);

        api.stripe.getStores()
            .then((res) => setStores(res))
            .catch(() => setStores([]))
            .finally(() => setLoading(false));
    }, []);

    const getGreeting = () => {
        const hour = new Date().getHours();
        const username = user.username;

        switch (true) {
            case (hour < 5):
                return `Why are you still awake ${username}? Welcome to the Store!`;
            case (hour < 12):
                return `Good morning ${username}, Welcome to the Store!`;
            case (hour < 18):
                return `Good afternoon ${username}, Welcome to the Store!`;
            case (hour < 22):
                return `Good evening ${username}, Welcome to the Store!`;
            default:
                return `Enjoy your night ${username}, Welcome to the Store!`;
        }
    };

    const [subscriptionInterval, setSubscriptionInterval] = useState<BillingIntervalEnum>(BillingIntervalEnum.MONTHLY);

    return (
        <>
            <SidebarBody pushOnMobile={false}>
                <div className={styles.container}>
                    <div className={styles.headerContainer}>
                        <Textfit className={styles.headerBigText} mode="single" min={20} max={50}>{getGreeting()}</Textfit>
                        <div className={styles.headerSmallText}>
                            Purchase plans, items, and more to stand out from the crowd to enhance your {config.name} experience!
                        </div>
                    </div>

                    {subscriptions && <Category
                        title="Plans"
                        subTitle={`The best way to enhance your ${config.name} experience with exclusive perks and benefits!`}
                        spaceEvenly={true}
                        rightChildren={<MiniNavbar items={[
                            {
                                text: "Monthly",
                                active: subscriptionInterval === BillingIntervalEnum.MONTHLY,
                                onClick: () => setSubscriptionInterval(BillingIntervalEnum.MONTHLY)
                            },
                            {
                                text: "Yearly",
                                active: subscriptionInterval === BillingIntervalEnum.YEARLY,
                                onClick: () => setSubscriptionInterval(BillingIntervalEnum.YEARLY)
                            }
                        ]} mobileIconOnly={false} />}
                    >
                        {subscriptions
                            .sort((a, b) => a.priority - b.priority)
                            .map((subscription, i) => <Subscription key={i} subscription={subscription} interval={subscriptionInterval} />)}
                    </Category>}

                    {stores && stores
                        .sort((a, b) => a.priority - b.priority)
                        .map((store, i) => (
                            <Category key={i} title={store.name} subTitle={store.description}>
                                {store.products && store.products
                                    .map((productId, i) => {
                                        const product = getProductById(productId);
                                        if (!product) return null;

                                        return (
                                            <Product
                                                key={i}
                                                product={product}
                                                onClick={() => createModal(<ProductModal product={product} />)}
                                            />
                                        );
                                    })}
                            </Category>
                        ))}
                </div>
            </SidebarBody>

            <Tooltip id="store" place="bottom">What are you looking to purchase today?</Tooltip>
            <div className={styles.rightSide}>
                <img className={styles.rightSideStore} src={ASSETS.ZOEY.SHOP} alt="Shopkeeper" data-tooltip-id="store" />
            </div>
        </>
    );
}
