import { lazy } from "react";

const Market = lazy(() => import("./index"));

export default {
    path: "/market",
    component: <Market />,
    requiresAuth: true,
    title: "Market | {name}",
    description: "Purchase packs and items and unlock blooks.",
    sidebar: true,
    topRight: ["tokens", "diamonds"],
    dontUseBody: true
} as BlacketRoute;
