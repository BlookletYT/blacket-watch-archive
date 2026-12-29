import { lazy } from "react";

const Store = lazy(() => import("./index"));

export default {
    path: "/store",
    component: <Store />,
    requiresAuth: true,
    title: "Store | {name}",
    description: "Purchase items from the store to enhance your experience.",
    sidebar: true,
    topRight: ["tokens", "diamonds", "crystals"],
    dontUseBody: true
} as BlacketRoute;
