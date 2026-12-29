import { useEffect } from "react";
import { useToast } from "@stores/ToastStore/index";
import { useModal } from "@stores/ModalStore/index";
import { NotificationAccessModal } from "./components";

import { Toast } from "./toast.d";

export function useToastLoop() {
    useEffect(() => {
        const notified = new WeakSet<Toast>();

        const notify = (toast: Toast | undefined) => {
            if (!toast || toast.closing || notified.has(toast)) return;
            notified.add(toast);

            try {
                if (
                    !window.constants.APPLE_DEVICE &&
                    document.visibilityState === "hidden" &&
                    Notification.permission === "granted"
                ) {
                    const notification = new Notification(toast.header, {
                        body: toast.body,
                        icon: toast.icon,
                        silent: true
                    });

                    notification.addEventListener("click", () => {
                        toast.onClick?.();
                        useToast.getState().closeToast(toast.id!);
                    });
                }
            } catch {
                console.warn("browser most likely doesn't support notifications");
            }
        };

        const unsubscribe = useToast.subscribe((state, prev) => {
            if (state.toasts[0] !== prev.toasts[0]) notify(state.toasts[0]);
        });

        try {
            if (
                !window.constants.APPLE_DEVICE &&
                Notification.permission !== "granted" &&
                Notification.permission !== "denied"
            ) {
                useModal.getState().createModal(<NotificationAccessModal />);
            }
        } catch {
            console.warn("browser most likely doesn't support notifications");
        }

        return unsubscribe;
    }, []);
}
