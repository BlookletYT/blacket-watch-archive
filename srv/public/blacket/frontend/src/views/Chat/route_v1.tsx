import { lazy } from "react";

const Chat = lazy(() => import("./index"));

export default {
    path: "/chat",
    component: <Chat />,
    requiresAuth: true,
    title: "Chat | {name}",
    description: "Chat with other players.",
    sidebar: true,
    topRight: []
} as BlacketRoute;
