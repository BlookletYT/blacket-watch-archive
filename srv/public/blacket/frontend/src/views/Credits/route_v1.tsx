import { lazy } from "react";

const Credits = lazy(() => import("./index"));

export default {
    path: "/credits",
    component: <Credits />,
    title: "Credits | {name}",
    description: "Who made this game?",
    sidebar: true,
    topRight: [],
    pageHeader: "Credits"
} as BlacketRoute;
