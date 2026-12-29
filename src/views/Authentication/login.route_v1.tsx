import { lazy } from "react";
import { AuthenticationType } from "./authentication.d";

const Authentication = lazy(() => import("./index"));

export default {
    path: "/login",
    component: <Authentication type={AuthenticationType.LOGIN} />,
    requiresGuest: true,
    header: { right: { text: "Register", link: "/register" }, glass: true }
} as BlacketRoute;
