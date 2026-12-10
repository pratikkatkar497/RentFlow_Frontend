
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./Sidebar.css";

const OWNER_MENU = [
    { label: "Dashboard", path: "/owner/dashboard" },
    { label: "Reports", path: "/owner/reports" },
    { label: "Properties", path: "/properties" },
    { label: "Tenants", path: "/tenants" },
    { label: "Leases", path: "/leases" },
    { label: "Payments", path: "/payments" },
    { label: "Maintenance", path: "/maintenance" },
    { label: "Notifications", path: "/notifications" },
    { label: "Organization", path: "/organization" },
    { label: "Subscription", path: "/subscription" },
    { label: "Settings", path: "/settings/profile" },
];

const MANAGER_MENU = [
    { label: "Dashboard", path: "/owner/dashboard" },
    { label: "Properties", path: "/properties" },
    { label: "Tenants", path: "/tenants" },
    { label: "Leases", path: "/leases" },
    { label: "Payments", path: "/payments" },
    { label: "Maintenance", path: "/maintenance" },
    { label: "Notifications", path: "/notifications" },
    { label: "Settings", path: "/settings/profile" },
];

const TENANT_MENU = [
    { label: "Dashboard", path: "/tenant/dashboard" },
    { label: "My Property", path: "/tenant/property" },
    { label: "My Lease", path: "/tenant/lease" },
    { label: "My Payments", path: "/tenant/payments" },
    { label: "My Requests", path: "/tenant/maintenance" },
    { label: "Notifications", path: "/tenant/notifications" },
    { label: "Settings", path: "/settings/tenant/profile" },
];

const SUPER_ADMIN_MENU = [
    { label: "Dashboard", path: "/admin/dashboard" },
    { label: "Reports", path: "/admin/reports" },
    { label: "Admin Management", path: "/admin/admins" },
    { label: "Organizations", path: "/admin/organizations" },
    {
        label: "Property Access Requests",
        path: "/admin/property-access-requests",
    },
    { label: "Owners", path: "/admin/owners" },
    { label: "Users", path: "/admin/users" },
    { label: "Create Plans", path: "/admin/subscription-plans/new" },
    { label: "Subscription Plans", path: "/admin/subscription-plans" },
    { label: "Notifications", path: "/admin/notifications" },
    { label: "Settings", path: "/admin/settings" },
    { label: "Audit Logs", path: "/admin/audit-logs" },
    {
        label: "Subscription Purchases",
        path: "/admin/subscription-purchases",
    },
];

const ADMIN_MENU = [
    { label: "Dashboard", path: "/admin/dashboard" },
    { label: "Reports", path: "/admin/reports" },
];

const ROLE_CONFIG = {
    SUPER_ADMIN: {
        label: "Super Admin",
        menu: SUPER_ADMIN_MENU,
    },
    ADMIN: {
        label: "Admin",
        menu: ADMIN_MENU,
    },
    OWNER: {
        label: "Property Owner",
        menu: OWNER_MENU,
    },
    MANAGER: {
        label: "Property Manager",
        menu: MANAGER_MENU,
    },
    TENANT: {
        label: "Tenant",
        menu: TENANT_MENU,
    },
};

const DEFAULT_ROLE = {
    label: "User",
    menu: OWNER_MENU,
};

const Sidebar = ({
    mobileMenuOpen = false,
    onNavigate = () => {},
}) => {
    const { user, logout } = useAuth();

    const roleConfig = ROLE_CONFIG[user?.role] || DEFAULT_ROLE;
    const { label: roleLabel, menu: menuItems } = roleConfig;

    const userInitial = user?.email
        ? user.email.charAt(0).toUpperCase()
        : "U";

    return (
        <aside
            className={`sidebar${mobileMenuOpen ? " sidebar-open" : ""}`}
            aria-label="Main navigation"
            aria-hidden={!mobileMenuOpen && window.innerWidth <= 768}
        >
            {/* Logo */}
            <div className="sidebar-logo">
                <div className="logo-mark">R</div>

                <div className="sidebar-brand">
                    <span className="sidebar-brand-name">
                        RentFlow
                    </span>

                    <span className="sidebar-brand-role">
                        {roleLabel}
                    </span>
                </div>
            </div>

            {/* Navigation */}
            <nav className="sidebar-nav">
                {menuItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === "/admin/dashboard"}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                            isActive
                                ? "sidebar-link active"
                                : "sidebar-link"
                        }
                    >
                        <span>{item.label}</span>
                    </NavLink>
                ))}
            </nav>

            {/* Bottom Section */}
            <div className="sidebar-bottom">
                <div className="sidebar-user">
                    <div className="sidebar-user-avatar">
                        {userInitial}
                    </div>

                    <div className="sidebar-user-info">
                        <span className="sidebar-user-role">
                            {roleLabel}
                        </span>

                        <span className="sidebar-user-email">
                            {user?.email || "User"}
                        </span>
                    </div>
                </div>

                <button
                    type="button"
                    className="sidebar-logout"
                    onClick={logout}
                >
                    Logout
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
