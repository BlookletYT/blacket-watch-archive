import { lazy } from "react";

const Settings = lazy(() => import("./index"));

export default {
    path: "/settings",
    aliases: [
        "/settings/account",
        "/settings/social",
        "/settings/security",
        "/settings/cosmetics",
        "/settings/legal"
    ],
    component: <Settings />,
    requiresAuth: true,
    title: "Settings | {name}",
    description: "Change the settings of your account.",
    sidebar: true,
    topRight: [],
    pageHeader: "Settings"
} as BlacketRoute;
