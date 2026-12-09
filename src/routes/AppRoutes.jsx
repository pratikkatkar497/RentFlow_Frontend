import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
import AppShell from "../components/layout/AppShell";
import OwnerDashboard from "../pages/owner/dashboard/OwnerDashboard";
import Properties from "../pages/owner/properties/Properties";
import EditProperty from "../pages/owner/properties/EditProperty";
import Units from "../pages/owner/properties/Units";
import CreateUnit from "../pages/owner/properties/CreateUnit";
import UnitDetails from "../pages/owner/properties/UnitDetails";
import EditUnit from "../pages/owner/properties/EditUnit";
import PropertyDetails from "../pages/owner/properties/PropertyDetails";
import Leases from "../pages/owner/leases/Leases";
import CreateLease from "../pages/owner/leases/CreateLease";
import LeaseDetails from "../pages/owner/leases/LeaseDetails";
import EditLease from "../pages/owner/leases/EditLease";
import Tenants from "../pages/owner/tenants/Tenants";
import TenantDetails from "../pages/owner/tenants/TenantDetails";
import CreateTenant from "../pages/owner/tenants/CreateTenant";
import EditTenant from "../pages/owner/tenants/EditTenant";
import Payments from "../pages/owner/payments/Payments";
import PaymentDetails from "../pages/owner/payments/PaymentDetails";
import EditPayment from "../pages/owner/payments/EditPayment";
import CreatePayment from "../pages/owner/payments/CreatePayment";
import Maintenance from "../pages/owner/maintenance/Maintenance";
import MaintenanceDetails from "../pages/owner/maintenance/MaintenanceDetails";
import EditMaintenance from "../pages/owner/maintenance/EditMaintenance";
import CreateMaintenance from "../pages/tenant/maintenance/CreateMaintenance";
import TenantMaintenance from "../pages/tenant/maintenance/Maintenance";
import Notifications from "../pages/notifications/Notifications";
import TenantNotifications from "../pages/tenant/notifications/Notifications";
import Subscription from "../pages/owner/subscription/Subscription";
import TenantMaintenanceDetails from "../pages/tenant/maintenance/MaintenanceDetails";
import TenantDashboard from "../pages/tenant/dashboard/TenantDashboard";
import MyProperty from "../pages/tenant/property/MyProperty";
import MyLease from "../pages/tenant/lease/MyLease";
import TenantPayments from "../pages/tenant/payments/Payments";
import TenantPaymentDetails from "../pages/tenant/payments/PaymentDetails";
import Profile from "../pages/profile/Profile";
import EditProfile from "../pages/profile/EditProfile";
import ChangePassword from "../pages/profile/ChangePassword";
import AdminDashboard from "../pages/admin/AdminDashboard";
import Organizations from "../pages/admin/organizations/Organizations";
import CreateOrganization from "../pages/admin/organizations/CreateOrganization";
import OrganizationDetails from "../pages/admin/organizations/OrganizationDetails";
import EditOrganization from "../pages/admin/organizations/EditOrganization";
import AdminUsers from "../pages/admin/users/Users";
import CreateOwner from "../pages/admin/users/CreateOwner";
import AdminUserDetails from "../pages/admin/users/UserDetails";
import Owners from "../pages/admin/owners/Owners";
import EditOwner from "../pages/admin/owners/EditOwner";
import OwnerDetails from "../pages/admin/owners/OwnerDetails";
import CreateProperty from "../pages/owner/properties/CreateProperty";
import Organization from "../pages/owner/organization/Organization";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import CreateSubscriptionPlan from "../pages/admin/subscription-plans/CreateSubscriptionPlan";
import SubscriptionPlans from "../pages/admin/subscription-plans/SubscriptionPlans";
import AdminNotifications from "../pages/admin/notifications/AdminNotifications";
import AdminSettings from "../pages/admin/settings/AdminSettings";
import AdminAuditLogs from "../pages/admin/audit-logs/AdminAuditLogs";
import Reports from "../pages/admin/reports/Reports";
import AdminManagement from "../pages/admin/admins/AdminManagement";
import PropertyAccessRequests from "../pages/admin/PropertyAccessRequests";
import OwnerReports from "../pages/owner/reports/OwnerReports";
import SubscriptionPurchases from "../pages/admin/subscription-purchases/SubscriptionPurchases";

const AppRoutes = () => {
  return (
    <Routes>
      {/* ================= PUBLIC ROUTES ================= */}

      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />

      {/* ================= OWNER / MANAGER ROUTES ================= */}

      <Route
        element={
          <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/owner/dashboard" element={<OwnerDashboard />} />

        <Route
          path="/properties/new"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <CreateProperty />
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner/reports"
          element={
            <ProtectedRoute allowedRoles={["OWNER"]}>
              <OwnerReports />
            </ProtectedRoute>
          }
        />

        <Route path="/organization" element={<Organization />} />
        <Route path="/properties" element={<Properties />} />
        <Route path="/properties/:id" element={<PropertyDetails />} />
        <Route path="/properties/:id/edit" element={<EditProperty />} />

        <Route
          path="/tenants"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <Tenants />
            </ProtectedRoute>
          }
        />

        <Route
          path="/properties/:id/units"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <Units />
            </ProtectedRoute>
          }
        />

        <Route
          path="/properties/:id/units/new"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <CreateUnit />
            </ProtectedRoute>
          }
        />

        <Route
          path="/units/:unitId"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <UnitDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/units/:unitId/edit"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <EditUnit />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tenants/:id"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <TenantDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tenants/new"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <CreateTenant />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tenants/:id/edit"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <EditTenant />
            </ProtectedRoute>
          }
        />

        <Route
          path="/leases"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <Leases />
            </ProtectedRoute>
          }
        />

        <Route
          path="/leases/new"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <CreateLease />
            </ProtectedRoute>
          }
        />

        <Route
          path="/leases/:id"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <LeaseDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/leases/:id/edit"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <EditLease />
            </ProtectedRoute>
          }
        />

        <Route
          path="/payments"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <Payments />
            </ProtectedRoute>
          }
        />

        <Route
          path="/payments/:id"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <PaymentDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/payments/new"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <CreatePayment />
            </ProtectedRoute>
          }
        />

        <Route
          path="/payments/:id/edit"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <EditPayment />
            </ProtectedRoute>
          }
        />

        <Route
          path="/maintenance"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <Maintenance />
            </ProtectedRoute>
          }
        />

        <Route
          path="/maintenance/:id"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <MaintenanceDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/maintenance/:id/edit"
          element={
            <ProtectedRoute allowedRoles={["OWNER", "MANAGER"]}>
              <EditMaintenance />
            </ProtectedRoute>
          }
        />

        <Route path="/notifications" element={<Notifications />} />

        <Route
          path="/subscription"
          element={
            <ProtectedRoute allowedRoles={["OWNER"]}>
              <Subscription />
            </ProtectedRoute>
          }
        />

        <Route path="/settings/profile" element={<Profile />} />

        <Route path="/settings/profile/edit" element={<EditProfile />} />

        <Route
          path="/settings/profile/change-password"
          element={<ChangePassword />}
        />

        <Route path="/settings/security" element={<h1>Security Settings</h1>} />
      </Route>

      {/* ================= TENANT ROUTES ================= */}

      <Route
        element={
          <ProtectedRoute allowedRoles={["TENANT"]}>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/tenant/dashboard" element={<TenantDashboard />} />

        <Route path="/tenant/property" element={<MyProperty />} />

        <Route path="/tenant/lease" element={<MyLease />} />

        <Route path="/tenant/payments" element={<TenantPayments />} />

        <Route path="/tenant/payments/:id" element={<TenantPaymentDetails />} />

        <Route path="/tenant/maintenance" element={<TenantMaintenance />} />

        <Route path="/tenant/maintenance/new" element={<CreateMaintenance />} />

        <Route
          path="/tenant/maintenance/:id"
          element={<TenantMaintenanceDetails />}
        />

        <Route path="/tenant/notifications" element={<TenantNotifications />} />

        <Route path="/settings/tenant/profile" element={<Profile />} />

        <Route path="/settings/tenant/profile/edit" element={<EditProfile />} />

        <Route
          path="/settings/tenant/profile/change-password"
          element={<ChangePassword />}
        />
      </Route>

      {/* ================= ADMIN DASHBOARD ROUTES ================= */}

      <Route
        element={
          <ProtectedRoute allowedRoles={["SUPER_ADMIN", "ADMIN"]}>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/admin/dashboard" element={<AdminDashboard />} />

        <Route path="/admin/reports" element={<Reports />} />
      </Route>

      {/* ================= SUPER ADMIN ONLY ROUTES ================= */}

      <Route
        element={
          <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
            <AppShell />
          </ProtectedRoute>
        }
      >
                <Route
    path="/admin/subscription-purchases"
    element={<SubscriptionPurchases />}
/>
        <Route
  path="/admin/property-access-requests"
  element={<PropertyAccessRequests />}
/>
        <Route path="/admin/admins" element={<AdminManagement />} />
        <Route path="/admin/organizations" element={<Organizations />} />

        <Route
          path="/admin/organizations/new"
          element={<CreateOrganization />}
        />

        <Route
          path="/admin/organizations/:id"
          element={<OrganizationDetails />}
        />

        <Route
          path="/admin/organizations/:id/edit"
          element={<EditOrganization />}
        />

        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/users/new" element={<CreateOwner />} />
        <Route path="/admin/users/:id" element={<AdminUserDetails />} />

        <Route path="/admin/owners" element={<Owners />} />
        <Route path="/admin/owners/new" element={<CreateOwner />} />
        <Route path="/admin/owners/:id" element={<OwnerDetails />} />
        <Route path="/admin/owners/:id/edit" element={<EditOwner />} />

        <Route
          path="/admin/subscription-plans/new"
          element={<CreateSubscriptionPlan />}
        />

        <Route
          path="/admin/subscription-plans"
          element={<SubscriptionPlans />}
        />

        <Route path="/admin/notifications" element={<AdminNotifications />} />
        <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
        <Route path="/admin/settings" element={<AdminSettings />} />
      </Route>

      {/* ================= UNAUTHORIZED ================= */}

      <Route
        path="/unauthorized"
        element={
          <div style={{ padding: "40px" }}>
            <h1>403 - Unauthorized</h1>
            <p>You don't have permission to access this page.</p>
          </div>
        }
      />

      {/* ================= DEFAULT ================= */}

      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* ================= INVALID URL ================= */}

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

export default AppRoutes;
