import { lazy } from "react";

const News = lazy(() => import("./index"));

export default {
    path: "/news/:id?",
    component: <News />,
    requiresAuth: true,
    title: "News | {name}",
    description: "Get the latest updates on {name}.",
    sidebar: true,
    topRight: []
} as BlacketRoute;
