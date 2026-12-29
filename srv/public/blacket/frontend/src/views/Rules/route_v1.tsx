import { lazy } from "react";

const Rules = lazy(() => import("./index"));

export default {
    path: "/rules",
    component: <Rules />,
    header: {}
} as BlacketRoute;
