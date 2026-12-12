import {
    Outlet,
    Link
} from "react-router-dom";

import { useAuth } from "../auth/authContext";

export default function AdminRoute() {
    const { isAdmin } = useAuth();

    if (!isAdmin) {
        return (
            <section className="mx-auto max-w-lg py-16 text-center">
                <div className="rounded-2xl border border-slate-200 bg-white p-8">
                    <p className="mb-3 text-sm font-semibold text-brand-600">
                        403 — Forbidden
                    </p>

                    <h1 className="text-2xl font-bold text-slate-900">
                        Access denied
                    </h1>

                    <p className="mt-3 text-sm leading-6 text-slate-600">
                        You do not have permission to access
                        this page.
                    </p>

                    <Link
                        to="/events"
                        className="mt-6 inline-flex rounded-lg bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700"
                    >
                        Back to events
                    </Link>
                </div>
            </section>
        );
    }

    return <Outlet />;
}