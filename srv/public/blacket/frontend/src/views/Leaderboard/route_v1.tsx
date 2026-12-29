import { lazy } from "react";

const Leaderboard = lazy(() => import("./index"));

export default {
    path: "/leaderboard",
    component: <Leaderboard />,
    requiresAuth: true,
    title: "Leaderboard | {name}",
    description: "View the top 10 players.",
    sidebar: true,
    topRight: []
} as BlacketRoute;
