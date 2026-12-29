import { lazy } from "react";

const TradingPlaza = lazy(() => import("./index"));

export default {
    path: "/trading-plaza",
    component: <TradingPlaza />,
    requiresAuth: true,
    title: "Trading Plaza | {name}",
    description: "Trade your tokens and blooks with other users.",
    sidebar: true
} as BlacketRoute;
