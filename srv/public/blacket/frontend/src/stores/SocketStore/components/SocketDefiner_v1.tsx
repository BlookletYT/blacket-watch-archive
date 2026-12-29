import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUserStore } from "@stores/UserStore/index";
import { useSocket } from "@stores/SocketStore/index";
import { useToast } from "@stores/ToastStore/index";
import { api } from "@api/index";
import { ASSETS } from "@constants/index";

import { SocketMessageType, SocketPaymentMethodEntity } from "@blacket/types";

export function SocketDefiner() {
    const socket = useSocket((s) => s.socket);
    const initializeSocket = useSocket((s) => s.initializeSocket);
    const { setUser } = useUserStore.getState();
    const { createToast } = useToast.getState();

    const navigate = useNavigate();

    useEffect(() => {
        initializeSocket();
    }, []);

    useEffect(() => {
        if (!socket) return;

        const onUserRefetchMe = () => {
            api.users.getMe()
                .then((me) => me && setUser(me));
        };

        const onPaymentMethod = (data: SocketPaymentMethodEntity) => {
            const user = useUserStore.getState().user;
            if (!user) return;

            let newPaymentMethods = [...user.paymentMethods];
            if (data.create) {
                newPaymentMethods.push(data.create);

                createToast({
                    header: "Payment Method Added",
                    body: `A new payment method "${data.create.value}" has been added. If this was not you, please contact support immediately.`,
                    icon: ASSETS.ICONS.INFORMATION,
                    onClick: () => navigate("/settings/billing")
                });
            }
            if (data.update) {
                newPaymentMethods = newPaymentMethods.map((pm) => pm.id === data.update!.id ? data.update! : {
                    ...pm,
                    primary: data.update!.primary ? false : pm.primary
                });

                createToast({
                    header: "Payment Method Updated",
                    body: `Payment method "${data.update.value}" has been updated. If this was not you, please contact support immediately.`,
                    icon: ASSETS.ICONS.INFORMATION,
                    onClick: () => navigate("/settings/billing")
                });
            }
            if (data.delete) {
                newPaymentMethods = newPaymentMethods.filter((pm) => pm.id !== data.delete);

                createToast({
                    header: "Payment Method Removed",
                    body: "A payment method has been removed from your account. If this was not you, please contact support immediately.",
                    icon: ASSETS.ICONS.INFORMATION,
                    onClick: () => navigate("/settings/billing")
                });
            }

            const newUser = {
                ...user,
                paymentMethods: newPaymentMethods
            };

            setUser(newUser);
        };

        socket.on(SocketMessageType.USER_REFETCH_ME, onUserRefetchMe);
        socket.on(SocketMessageType.STRIPE_PAYMENT_METHOD, onPaymentMethod);

        return () => {
            socket.off(SocketMessageType.USER_REFETCH_ME, onUserRefetchMe);
            socket.off(SocketMessageType.STRIPE_PAYMENT_METHOD, onPaymentMethod);
        };
    }, [socket]);

    return null;
}
