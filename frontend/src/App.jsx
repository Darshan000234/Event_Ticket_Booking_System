import {
    Routes,
    Route,
    Navigate,
    Link
} from "react-router-dom";

import AppLayout from "./components/layout/AppLayout";

import ProtectedRoute from "./routes/ProtectedRoute";
import AdminRoute from "./routes/AdminRoute";
import GuestRoute from "./routes/GuestRoute";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import EventsPage from "./pages/EventsPage";
import MyBookingsPage from "./pages/MyBookingsPage";
import AdminEventsPage from "./pages/AdminEventsPage";

function App() {
    return (
        <Routes>
            <Route element={<AppLayout />}>
                <Route
                    index
                    element={<Navigate to="/events" replace />}
                />

                <Route element={<GuestRoute />}>
                    <Route
                        path="login"
                        element={<LoginPage />}
                    />

                    <Route
                        path="register"
                        element={<RegisterPage />}
                    />
                </Route>

                <Route element={<ProtectedRoute />}>
                    <Route
                        path="events"
                        element={<EventsPage />}
                    />

                    <Route
                        path="my-bookings"
                        element={<MyBookingsPage />}
                    />

                    <Route element={<AdminRoute />}>
                        <Route
                            path="admin/events"
                            element={<AdminEventsPage />}
                        />
                    </Route>
                </Route>

                <Route
                    path="*"
                    element={
                        <section className="mx-auto max-w-lg py-20 text-center">
                            <p className="text-sm font-semibold text-brand-600">
                                404 — Not found
                            </p>

                            <h1 className="mt-3 text-3xl font-bold text-slate-900">
                                Page not found
                            </h1>

                            <p className="mt-3 text-slate-600">
                                The page you are looking for
                                does not exist.
                            </p>

                            <Link
                                to="/"
                                className="
                                    mt-6 inline-flex rounded-lg
                                    bg-brand-600 px-5 py-3
                                    text-sm font-semibold
                                    text-white hover:bg-brand-700
                                "
                            >
                                Back to home
                            </Link>
                        </section>
                    }
                />
            </Route>
        </Routes>
    );
}

export default App;