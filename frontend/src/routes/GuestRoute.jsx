import {
    Navigate,
    Outlet,
    useLocation
} from "react-router-dom";

import { useAuth } from "../auth/authContext";

function getRedirectPath(from, isAdmin) {
    const defaultPath = isAdmin
        ? "/admin/events"
        : "/events";

    const allowedPaths = [
        "/events",
        "/my-bookings"
    ];

    if (isAdmin) {
        allowedPaths.push("/admin/events");
    }

    if (!from || !allowedPaths.includes(from.pathname)) {
        return defaultPath;
    }

    return {
        pathname: from.pathname,
        search: from.search || "",
        hash: from.hash || ""
    };
}

export default function GuestRoute() {
    const { isAuthenticated, isAdmin } = useAuth();

    const location = useLocation();

    if (isAuthenticated) {
        return (
            <Navigate
                to={getRedirectPath(
                    location.state?.from,
                    isAdmin
                )}
                replace
            />
        );
    }

    return <Outlet />;
}