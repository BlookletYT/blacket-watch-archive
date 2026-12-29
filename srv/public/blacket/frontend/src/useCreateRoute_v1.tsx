import { ReactNode, Suspense } from "react";
import { Navigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useLoadedConfig } from "@stores/ConfigStore/index";
import { useUserStore } from "@stores/UserStore/index";
import { Background, Header, HeaderBody, Loader, Sidebar, TopRight, SidebarBody, PageHeader } from "@components/index";

import { PrivateUser } from "@blacket/types";

function RouteHead({ title, description }: Pick<BlacketRoute, "title" | "description">) {
    const config = useLoadedConfig();

    const format = (text: string) => text.replace(/{name}/gi, config.name);

    return (
        <Helmet>
            {title && <title>{format(title)}</title>}
            {description && <meta name="description" content={format(description)} />}
        </Helmet>
    );
}

type RouteRequirements = Pick<BlacketRoute, "requiresAuth" | "requiresGuest" | "requiresPermission">;

function getRedirect({ requiresAuth, requiresGuest, requiresPermission }: RouteRequirements, user: PrivateUser | null) {
    if ((requiresAuth || requiresPermission) && !user) return "/login";
    if (requiresGuest && user) return "/dashboard";
    if (requiresPermission && !user?.permissions.includes(requiresPermission)) return "/dashboard";

    return null;
}

function RouteGuard({ route, children }: { route: RouteRequirements; children: ReactNode; }) {
    const redirectTo = useUserStore((s) => getRedirect(route, s.user));

    if (redirectTo) return <Navigate to={redirectTo} replace />;

    return children;
}

export default function useCreateRoute(route: BlacketRoute) {
    if (!route.background) route.background = true;

    // every page is its own chunk
    const component = <Suspense fallback={<Loader />}>{route.component}</Suspense>;

    const routeElement = <RouteGuard route={route}>
        <RouteHead title={route.title} description={route.description} />

        {route.background && <Background />}

        {route.header && <Header {...route.header} />}
        {route.sidebar && <Sidebar />}

        {route.topRight && <TopRight content={route.topRight} desktopOnly={route.topRightDesktopOnly} />}

        {route.header ? !route.dontUseBody ? <HeaderBody>
            {component}
        </HeaderBody> : component : route.sidebar ? !route.dontUseBody ? <SidebarBody pushOnMobile={!route.topRightDesktopOnly && (route.topRight && route.topRight.length > 0)}>
            {route.pageHeader && <PageHeader>{route.pageHeader}</PageHeader>}

            {component}
        </SidebarBody> : component : component}
    </RouteGuard>;

    const routes = [
        {
            id: route.path,
            path: route.path,
            element: routeElement
        }
    ];

    if (route.aliases && route.aliases.length > 0) {
        for (let index = 0; index < route.aliases.length; index++) {
            const alias = route.aliases[index];

            routes.push({
                id: `${route.path}-alias-${index}`,
                path: alias,
                element: routeElement
            });
        }
    }

    return routes;
}
