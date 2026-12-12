import { Routes, Route, Navigate, Link } from "react-router-dom";

import AppLayout from "./components/layout/AppLayout";

import ProtectedRoute from "./routes/ProtectedRoute";
import AdminRoute from "./routes/AdminRoute";

import PlaceholderPage from "./pages/PlaceholderPage";

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/events" replace />} />

        <Route
          path="login"
          element={
            <PlaceholderPage
              title="Sign in"
              description="Access your account to discover events and manage your bookings."
              feature="Welcome to Evently"
              message="The sign-in form will be implemented in the authentication phase."
            />
          }
        />

        <Route
          path="register"
          element={
            <PlaceholderPage
              title="Create an account"
              description="Join Evently and discover your next experience."
              feature="Registration"
              message="The registration form will be implemented in the authentication phase."
            />
          }
        />

        <Route element={<ProtectedRoute />}>
          <Route
            path="events"
            element={
              <PlaceholderPage
                title="Explore events"
                description="Discover upcoming experiences and book your next event."
                feature="Events catalogue"
                message="The event catalogue will be implemented in the upcoming events phase."
              />
            }
          />

          <Route
            path="my-bookings"
            element={
              <PlaceholderPage
                title="My bookings"
                description="View and manage your event reservations."
                feature="Your tickets"
                message="Booking history and cancellation will be implemented in the booking phase."
              />
            }
          />

          <Route element={<AdminRoute />}>
            <Route
              path="admin/events"
              element={
                <PlaceholderPage
                  title="Manage events"
                  description="Create events, update event details and manage seat availability."
                  feature="Event management"
                  message="Administrative features will be implemented in the admin phase."
                />
              }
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
                The page you are looking for does not exist.
              </p>

              <Link
                to="/"
                className="
                                    mt-6 inline-flex rounded-lg
                                    bg-brand-600 px-5 py-3
                                    text-sm font-semibold text-white
                                    hover:bg-brand-700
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
