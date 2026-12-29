import { lazy } from "react";

const Dashboard = lazy(() => import("./index"));

export default {
    path: "/dashboard",
    component: <Dashboard />,
    requiresAuth: true,
    title: "Dashboard | {name}",
    description: "View the statistics of your account or others accounts.",
    sidebar: true
} as BlacketRoute;
