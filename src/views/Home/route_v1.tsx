import { lazy } from "react";

const Home = lazy(() => import("./index"));

export default {
    path: "/",
    component: <Home />,
    requiresGuest: true,
    title: "{name}"
} as BlacketRoute;
