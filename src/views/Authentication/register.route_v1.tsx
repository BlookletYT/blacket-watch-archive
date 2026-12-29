import { lazy } from "react";
import { AuthenticationType } from "./authentication.d";

const Authentication = lazy(() => import("./index"));

export default {
    path: "/register",
    component: <Authentication type={AuthenticationType.REGISTER} />,
    requiresGuest: true,
    header: { right: { text: "Login", link: "/login" }, glass: true }
} as BlacketRoute;
