
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./Sidebar.css";

const Sidebar = () => {
    const { user, logout } = useAuth();

    const ownerMenu = [
        {
            label: "Dashboard",
            path: "/owner/dashboard",
        },
        {
            label: "Properties",
            path: "/properties",
        },
        {
            label: "Tenants",
            path: "/tenants",
        },
        {
            label: "Leases",
            path: "/leases",
        },
        {
            label: "Payments",
            path: "/payments",
        },
        {
            label: "Maintenance",
            path: "/maintenance",
        },
        {
            label: "Notifications",
            path: "/notifications",
        },
        {
            label: "Organization",
            path: "/organization",
        },
        {
            label: "Subscription",
            path: "/subscription",
        },
        {
            label: "Settings",
            path: "/settings/profile",
        },
    ];

    const managerMenu = [
        {
            label: "Dashboard",
            path: "/owner/dashboard",
        },
        {
            label: "Properties",
            path: "/properties",
        },
        {
            label: "Tenants",
            path: "/tenants",
        },
        {
            label: "Leases",
            path: "/leases",
        },
        {
            label: "Payments",
            path: "/payments",
        },
        {
            label: "Maintenance",
            path: "/maintenance",
        },
        {
            label: "Notifications",
            path: "/notifications",
        },
        {
            label: "Settings",
            path: "/settings/profile",
        },
    ];

    const tenantMenu = [
        {
            label: "Dashboard",
            path: "/tenant/dashboard",
        },
        {
            label: "My Property",
            path: "/tenant/property",
        },
        {
            label: "My Lease",
            path: "/tenant/lease",
        },
        {
            label: "My Payments",
            path: "/tenant/payments",
        },
        {
            label: "My Requests",
            path: "/tenant/maintenance",
        },
        {
            label: "Notifications",
            path: "/tenant/notifications",
        },
        {
            label: "Settings",
            path: "/settings/tenant/profile",
        },
    ];

   const superAdminMenu = [
    {
        label: "Dashboard",
        path: "/admin/dashboard",
    },
    {
        label: "Organizations",
        path: "/admin/organizations",
    },
    {
        label: "Owners",
        path: "/admin/owners",
    },
    {
        label: "Users",
        path: "/admin/users",
    },
    {
        label: "Notifications",
        path: "/admin/notifications",
    },
    {
        label: "Settings",
        path: "/settings/profile",
    },
];

    const getMenuItems = () => {
        switch (user?.role) {
            case "SUPER_ADMIN":
                return superAdminMenu;

            case "TENANT":
                return tenantMenu;

            case "MANAGER":
                return managerMenu;

            case "OWNER":
            default:
                return ownerMenu;
        }
    };

    const menuItems = getMenuItems();

    const getRoleLabel = () => {
        switch (user?.role) {
            case "SUPER_ADMIN":
                return "Platform Admin";

            case "OWNER":
                return "Property Owner";

            case "MANAGER":
                return "Property Manager";

            case "TENANT":
                return "Tenant";

            default:
                return "RentFlow";
        }
    };

    return (
        <aside className="sidebar">

            {/* Logo */}
            <div className="sidebar-logo">
                <div className="logo-mark">
                    R
                </div>

                <div className="sidebar-brand">
                    <span className="sidebar-brand-name">
                        RentFlow
                    </span>

                    <span className="sidebar-brand-role">
                        {getRoleLabel()}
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
                        className={({ isActive }) =>
                            isActive
                                ? "sidebar-link active"
                                : "sidebar-link"
                        }
                    >
                        <span>
                            {item.label}
                        </span>
                    </NavLink>
                ))}
            </nav>

            {/* Bottom */}
            <div className="sidebar-bottom">

                <div className="sidebar-user">
                    <div className="sidebar-user-avatar">
                        {user?.email
                            ? user.email
                                .charAt(0)
                                .toUpperCase()
                            : "U"}
                    </div>

                    <div className="sidebar-user-info">
                        <span className="sidebar-user-role">
                            {getRoleLabel()}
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

