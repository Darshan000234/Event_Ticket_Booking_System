import {
    Link,
    NavLink,
    useNavigate
} from "react-router-dom";

import { useAuth } from "../../auth/authContext";
import Button from "../ui/Button";

function navLinkClass({ isActive }) {
    return `
        whitespace-nowrap rounded-lg px-3 py-2
        text-sm font-medium transition-colors
        ${
            isActive
                ? "bg-indigo-50 text-brand-700"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        }
    `;
}

export default function Navbar() {
    const {
        user,
        isAuthenticated,
        isAdmin,
        logout
    } = useAuth();

    const navigate = useNavigate();

    function handleLogout() {
        logout();

        navigate("/login", {
            replace: true
        });
    }

    return (
        <header className="border-b border-slate-200 bg-white">
            <div
                className="
                    mx-auto flex max-w-7xl flex-wrap
                    items-center justify-between
                    gap-x-6 gap-y-3 px-4 py-4
                    sm:px-6 lg:px-8
                "
            >
                <Link
                    to={isAuthenticated ? "/events" : "/login"}
                    className="inline-flex items-center gap-2.5"
                    aria-label="Evently home"
                >
                    <span
                        className="
                            flex h-9 w-9 items-center
                            justify-center rounded-lg
                            bg-brand-600 text-white
                        "
                    >
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-5 w-5"
                        >
                            <path
                                d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4V7Z"
                            />

                            <path d="M12 7v2m0 2v2m0 2v2" />
                        </svg>
                    </span>

                    <span className="text-xl font-bold tracking-tight text-slate-900">
                        Evently
                    </span>
                </Link>

                {isAuthenticated ? (
                    <>
                        <nav
                            aria-label="Main navigation"
                            className="
                                order-last flex w-full flex-wrap
                                items-center gap-1
                                border-t border-slate-100 pt-3
                                md:order-none md:w-auto
                                md:border-0 md:pt-0
                            "
                        >
                            <NavLink
                                to="/events"
                                className={navLinkClass}
                            >
                                Events
                            </NavLink>

                            <NavLink
                                to="/my-bookings"
                                className={navLinkClass}
                            >
                                My bookings
                            </NavLink>

                            {isAdmin && (
                                <NavLink
                                    to="/admin/events"
                                    className={navLinkClass}
                                >
                                    Manage events
                                </NavLink>
                            )}
                        </nav>

                        <div className="flex items-center gap-3">
                            <div className="hidden text-right lg:block">
                                <p className="max-w-40 truncate text-sm font-semibold text-slate-900">
                                    {user.name}
                                </p>

                                <p className="text-xs text-slate-500">
                                    {isAdmin
                                        ? "Administrator"
                                        : "Member"}
                                </p>
                            </div>

                            <Button
                                variant="secondary"
                                onClick={handleLogout}
                            >
                                Sign out
                            </Button>
                        </div>
                    </>
                ) : (
                    <nav
                        aria-label="Account navigation"
                        className="flex flex-wrap items-center gap-2"
                    >
                        <NavLink
                            to="/login"
                            className={navLinkClass}
                        >
                            Sign in
                        </NavLink>

                        <NavLink
                            to="/register"
                            className="
                                inline-flex min-h-10 items-center
                                rounded-lg bg-brand-600 px-4 py-2
                                text-sm font-semibold text-white
                                hover:bg-brand-700
                            "
                        >
                            Register
                        </NavLink>
                    </nav>
                )}
            </div>
        </header>
    );
}