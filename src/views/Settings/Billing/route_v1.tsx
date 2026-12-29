import { lazy } from "react";

const SettingsBilling = lazy(() => import("./index"));

export default {
    path: "/settings/billing",
    component: <SettingsBilling />,
    requiresAuth: true,
    title: "Billing | {name}",
    description: "Manage your billing information and payment methods.",
    sidebar: true,
    topRight: [],
    pageHeader: "Billing"
} as BlacketRoute;
