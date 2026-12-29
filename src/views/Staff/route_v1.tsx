import { lazy } from "react";

import { PermissionTypeEnum } from "@blacket/types";

const StaffPanel = lazy(() => import("./index"));

export default {
    path: "/staff",
    component: <StaffPanel />,
    requiresPermission: PermissionTypeEnum.VIEW_AUDIT,
    title: "Staff Panel | {name}",
    pageHeader: "Staff Panel",
    sidebar: true,
    topRight: []
} as BlacketRoute;
