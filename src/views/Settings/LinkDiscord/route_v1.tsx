import { lazy } from "react";

const SettingsLinkDiscord = lazy(() => import("./index"));

export default {
    path: "/settings/link-discord",
    component: <SettingsLinkDiscord />,
    title: "Link Discord | {name}",
    sidebar: true,
    topRight: []
} as BlacketRoute;
