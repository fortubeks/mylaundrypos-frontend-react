import {
  createBrowserRouter,
  Navigate,
  Outlet,
  RouterProvider,
} from "react-router-dom";
import { useEffect } from "react";
import "./index.css";
import Construction from "./Construction";
import NotFound from "./NotFound";
import RegisterIndex from "./onboarding/join";
import Verify from "./onboarding/join/Verify";
import LoginIndex from "./onboarding/signin";
import Login from "./onboarding/signin/Login";
import FPEmail from "./onboarding/signin/FPEmail";
import FPNewPassword from "./onboarding/signin/FPNewPassword";
import PublicRoute from "./PublicRoute";
import PrivateRoute from "./PrivateRoute";
import SubscribedRoute from "./SubscribedRoute";
import GrowthRoute from "./GrowthRoute";
import Dashboard from "./dashboard/Dashboard";
import DashboardHome from "./dashboard/home";
import Customers from "./dashboard/customers";
import ServiceItems from "./dashboard/serviceItems";
import LaundryItems from "./dashboard/laundryItems";
import Orders from "./dashboard/orders";
import Inventory from "./dashboard/inventory";
import PointOfSale from "./dashboard/pos";
import CreateOrder from "./dashboard/orders/CreateOrder";
import Settings from "./dashboard/settings";
import Marketing from "./dashboard/marketing";
import ViewOrder from "./dashboard/orders/ViewOrder";
import Pricing from "./dashboard/pricing";
import Reports from "./dashboard/reports";
import Bookings from "./dashboard/bookings";
import LandingPageEditor from "./dashboard/landingPage";
import Support from "./dashboard/support";
import LaundryLandingPage from "./public/LaundryLandingPage";
import BookingPage from "./public/BookingPage";
import { trackPageView } from "./analytics";

let lastTrackedPath = "";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/login" />,
  },
  {
    path: "/:slug",
    element: <LaundryLandingPage />,
  },
  {
    path: "/:slug/booking",
    element: <BookingPage />,
  },
  {
    path: "/under-construction",
    element: <Construction />,
  },
  {
    path: "*",
    element: <Construction />,
  },
  {
    path: "/login",
    element: (
      <PublicRoute logStatus={false}>
        <LoginIndex />
      </PublicRoute>
    ),
    children: [
      {
        path: "",
        index: true,
        element: <Login />,
      },
      { path: "forgot-password", element: <FPEmail /> },
      { path: "forgot-password-sent", element: <FPNewPassword /> },
    ],
  },
  {
    path: "/register",
    element: (
      <PublicRoute logStatus={false}>
        <RegisterIndex />
      </PublicRoute>
    ),
  },
  {
    path: "verify",
    element: (
      <PublicRoute logStatus={false}>
        <Verify />,
      </PublicRoute>
    ),
  },
  {
    path: "/dashboard",
    element: (
      <PrivateRoute>
        <Dashboard />
      </PrivateRoute>
    ),
    children: [
      {
        path: "unauthorized",
        element: (
          <div className="flex grow h-full w-full justify-center items-center">
            Unauthorized
          </div>
        ),
      },
      {
        path: "*",
        element: <NotFound />,
      },
      {
        path: "dashboard",
        element: <DashboardHome />,
      },
      {
        path: "orders",
        element: <Orders />,
      },
      {
        path: "inventory",
        element: <Navigate to="/dashboard/laundry-supplies" replace />,
      },
      {
        path: "laundry-supplies",
        element: <Inventory key="supplies" itemType="supply" />,
      },
      {
        path: "product-inventory",
        element: <Inventory key="products" itemType="product" />,
      },
      {
        path: "pos",
        element: <PointOfSale />,
      },
      {
        path: "orders/create-order",
        element: <CreateOrder />,
      },
      {
        path: "orders/update-order/:id",
        element: <ViewOrder />,
      },
      {
        path: "customers",
        element: <Customers />,
      },
      {
        path: "service-items",
        element: <ServiceItems />,
      },
      {
        path: "laundry-items",
        element: <LaundryItems />,
      },
      {
        path: "settings",
        element: <Settings />,
      },
      {
        path: "pricing",
        element: <Pricing />,
      },
      {
        path: "billing",
        element: <Pricing />,
      },
      {
        path: "support",
        element: <Support />,
      },
      {
        path: "reports",
        element: (
          <SubscribedRoute
            featureName="Reports & Insights"
            description="Upgrade to Starter to unlock revenue tracking, analytics, and historical performance reports."
          >
            <Reports />
          </SubscribedRoute>
        ),
      },
      {
        path: "marketing",
        element: (
          <GrowthRoute
            featureName="Marketing"
            description="Upgrade to Growth to create campaigns, manage audiences, and send marketing messages from the app."
          >
            <Marketing />
          </GrowthRoute>
        ),
      },
      {
        path: "bookings",
        element: (
          <GrowthRoute
            featureName="Bookings"
            description="Upgrade to Growth to accept online bookings and manage them from your dashboard."
          >
            <Bookings />
          </GrowthRoute>
        ),
      },
      {
        path: "landing-page",
        element: (
          <GrowthRoute
            featureName="Landing Page"
            description="Upgrade to Growth to publish and manage your public landing page and booking links."
          >
            <LandingPageEditor />
          </GrowthRoute>
        ),
      },
    ],
  },
]);

function App() {
  useEffect(() => {
    const initialPath = `${router.state.location.pathname}${router.state.location.search}${router.state.location.hash}`;
    lastTrackedPath = initialPath;

    const trackLocation = (location) => {
      const nextPath = `${location.pathname}${location.search}${location.hash}`;

      if (nextPath === lastTrackedPath) {
        return;
      }

      lastTrackedPath = nextPath;
      trackPageView(nextPath);
    };

    const unsubscribe = router.subscribe((state) => {
      trackLocation(state.location);
    });

    return unsubscribe;
  }, []);

  return (
    <div className="App">
      <RouterProvider router={router}></RouterProvider>
      <Outlet />
    </div>
  );
}

export default App;
