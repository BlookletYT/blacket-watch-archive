import { lazy } from "react";

const Experiments = lazy(() => import("./index"));

export default {
    path: "/staff/experiments",
    component: <Experiments />,
    requiresAuth: true,
    title: "Experiments | {name}",
    pageHeader: "Experiments",
    sidebar: true,
    topRight: []
} as BlacketRoute;
