import { lazy } from "react";

const AuctionHouse = lazy(() => import("./index"));

export default {
    path: "/auction-house",
    component: <AuctionHouse />,
    requiresAuth: true,
    title: "Auction House | {name}",
    description: "Buy and sell Blooks and items on the Auction House.",
    sidebar: true,
    topRight: ["diamonds"],
    topRightDesktopOnly: true,
    pageHeader: "Auction House"
} as BlacketRoute;
