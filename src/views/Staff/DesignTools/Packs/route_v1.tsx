import { lazy } from "react";

import { PermissionTypeEnum } from "@blacket/types";

const DesignToolsPacks = lazy(() => import("./index"));

export default {
    path: "/staff/design-tools/packs",
    component: <DesignToolsPacks />,
    requiresPermission: PermissionTypeEnum.VIEW_AUDIT,
    title: "3D Packs | {name}",
    sidebar: true,
    dontUseBody: true,
    topRight: []
} as BlacketRoute;
