import { lazy } from "react";

const Legal = lazy(() => import("./index"));

export default {
    path: "/legal",
    aliases: [
        "/eula",
        "/terms",
        "/privacy"
    ],
    component: <Legal />,
    header: {}
} as BlacketRoute;
