import { Outlet } from "react-router-dom";

import Navbar from "./Navbar";

export default function AppLayout() {
    return (
        <div className="flex min-h-dvh flex-col">
            <a
                href="#main-content"
                className="
                    sr-only focus:not-sr-only
                    focus:fixed focus:left-4 focus:top-4
                    focus:z-50 focus:rounded-lg
                    focus:bg-white focus:px-4 focus:py-3
                    focus:text-brand-700
                "
            >
                Skip to main content
            </a>

            <Navbar />

            <main
                id="main-content"
                tabIndex={-1}
                className="
                    mx-auto w-full max-w-7xl flex-1
                    px-4 py-8
                    sm:px-6 sm:py-10
                    lg:px-8
                "
            >
                <Outlet />
            </main>

            <footer className="border-t border-slate-200 bg-white">
                <div
                    className="
                        mx-auto flex max-w-7xl flex-wrap
                        items-center justify-between
                        gap-2 px-4 py-5
                        text-sm text-slate-500
                        sm:px-6 lg:px-8
                    "
                >
                    <span className="font-medium text-slate-700">
                        Evently
                    </span>

                    <span>
                        Event Ticket Booking System
                    </span>
                </div>
            </footer>
        </div>
    );
}