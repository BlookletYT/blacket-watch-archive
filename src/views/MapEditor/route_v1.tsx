import { lazy } from "react";

const MapEditor = lazy(() => import("./index"));

export default {
    path: "/map-editor",
    component: <MapEditor />,
    requiresAuth: true,
    title: "Map Editor | {name}",
    sidebar: true
} as BlacketRoute;
