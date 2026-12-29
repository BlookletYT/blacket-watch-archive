import { lazy } from "react";

const Inventory = lazy(() => import("./index"));

export default {
    path: "/inventory",
    component: <Inventory />,
    requiresAuth: true,
    title: "Inventory | {name}",
    description: "Manage all of your blooks and items.",
    sidebar: true,
    topRight: ["tokens", "diamonds"],
    topRightDesktopOnly: true
} as BlacketRoute;
