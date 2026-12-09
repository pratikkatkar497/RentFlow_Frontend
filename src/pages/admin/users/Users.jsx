
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    CheckCircle2, Eye, Loader2, RefreshCw, Search, ShieldCheck,
    UserCheck, UserX, Users as UsersIcon, XCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
    getAdminUsers,
    updateAdminUserStatus,
} from "../../../services/adminUserService";
import "./Users.css";

const PAGE_SIZES = [10, 20, 50];

const Users = () => {
    const navigate = useNavigate();

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("ALL");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [error, setError] = useState("");
    const [selectedUser, setSelectedUser] = useState(null);
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const fetchUsers = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await getAdminUsers();

            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to fetch users."
                );
            }

            setUsers(
                Array.isArray(response.data) ? response.data : []
            );
        } catch (err) {
            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You do not have permission to access admin users."
                );
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load users."
                );
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const filteredUsers = useMemo(() => {
        const term = search.trim().toLowerCase();

        return users.filter((user) => {
            const fullName =
                `${user.firstName || ""} ${user.lastName || ""}`
                    .trim()
                    .toLowerCase();

            const matchesSearch =
                !term ||
                fullName.includes(term) ||
                (user.email || "").toLowerCase().includes(term) ||
                (user.phone || "").toLowerCase().includes(term) ||
                (user.organizationName || "")
                    .toLowerCase()
                    .includes(term);

            const matchesRole =
                roleFilter === "ALL" || user.role === roleFilter;

            const matchesStatus =
                statusFilter === "ALL" ||
                (statusFilter === "ACTIVE" && user.enabled === true) ||
                (statusFilter === "INACTIVE" && user.enabled === false);

            return matchesSearch && matchesRole && matchesStatus;
        });
    }, [users, search, roleFilter, statusFilter]);

    // Reset pagination when search, filters, or page size change.
    useEffect(() => {
        setCurrentPage(1);
    }, [search, roleFilter, statusFilter, pageSize]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredUsers.length / pageSize)
    );

    const safePage = Math.min(currentPage, totalPages);

    const paginatedUsers = useMemo(() => {
        const startIndex = (safePage - 1) * pageSize;

        return filteredUsers.slice(
            startIndex,
            startIndex + pageSize
        );
    }, [filteredUsers, safePage, pageSize]);

    const startItem =
        filteredUsers.length === 0
            ? 0
            : (safePage - 1) * pageSize + 1;

    const endItem = Math.min(
        safePage * pageSize,
        filteredUsers.length
    );

    const totalUsers = users.length;

    const activeUsers = users.filter(
        (user) => user.enabled === true
    ).length;

    const inactiveUsers = users.filter(
        (user) => user.enabled === false
    ).length;

    const superAdmins = users.filter(
        (user) => user.role === "SUPER_ADMIN"
    ).length;

    const formatRole = (role) => {
        if (!role) return "—";

        return role
            .toLowerCase()
            .split("_")
            .map(
                (word) =>
                    word.charAt(0).toUpperCase() + word.slice(1)
            )
            .join(" ");
    };

    const getInitials = (user) => {
        const initials =
            `${user.firstName?.charAt(0) || ""}${user.lastName?.charAt(0) || ""}`
                .toUpperCase();

        return initials || "U";
    };

    const formatDate = (value) => {
        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const handleStatusUpdate = async () => {
        if (!selectedUser || updatingStatus) return;

        try {
            setUpdatingStatus(true);
            setError("");

            const newStatus = !selectedUser.enabled;

            const response = await updateAdminUserStatus(
                selectedUser.id,
                newStatus
            );

            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to update user status."
                );
            }

            setUsers((previousUsers) =>
                previousUsers.map((user) =>
                    user.id === selectedUser.id
                        ? { ...user, enabled: newStatus }
                        : user
                )
            );

            setSelectedUser(null);
        } catch (err) {
            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You do not have permission to change user status."
                );
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to update user status."
                );
            }
        } finally {
            setUpdatingStatus(false);
        }
    };

    const clearFilters = () => {
        setSearch("");
        setRoleFilter("ALL");
        setStatusFilter("ALL");
    };

    if (loading) {
        return (
            <div className="admin-users-page">
                <div className="admin-users-header">
                    <div>
                        <span className="admin-users-eyebrow">
                            PLATFORM
                        </span>
                        <h1>User Management</h1>
                        <p>Loading users…</p>
                    </div>
                </div>

                <div className="admin-users-summary">
                    {[1, 2, 3, 4].map((item) => (
                        <div
                            className="admin-users-summary-card"
                            key={item}
                        >
                            <div className="admin-users-skeleton" />
                        </div>
                    ))}
                </div>

                <div className="admin-users-loading">
                    <Loader2
                        className="admin-users-spin"
                        size={28}
                    />
                    Loading users…
                </div>
            </div>
        );
    }

    return (
        <div className="admin-users-page">
            {/* Header */}
            <header className="admin-users-header">
                <div>
                    <span className="admin-users-eyebrow">
                        PLATFORM
                    </span>
                    <h1>User Management</h1>
                    <p>
                        Manage users and account access across
                        the RentFlow platform.
                    </p>
                </div>

                <div className="admin-users-header-actions">
                    <button
                        type="button"
                        className="admin-users-refresh-button"
                        onClick={() => fetchUsers(true)}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={17}
                            className={
                                refreshing ? "admin-users-spin" : ""
                            }
                        />
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="primary-button"
                        onClick={() => navigate("/admin/users/new")}
                    >
                        + Create Owner
                    </button>
                </div>
            </header>

            {/* Error message */}
            {error && (
                <div className="admin-users-error" role="alert">
                    <XCircle size={18} />
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => fetchUsers()}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Summary */}
            <section
                className="admin-users-summary"
                aria-label="User summary"
            >
                <div className="admin-users-summary-card">
                    <div className="admin-users-summary-icon blue">
                        <UsersIcon size={21} />
                    </div>
                    <div>
                        <strong>{totalUsers}</strong>
                        <span>Total Users</span>
                    </div>
                </div>

                <div className="admin-users-summary-card">
                    <div className="admin-users-summary-icon green">
                        <UserCheck size={21} />
                    </div>
                    <div>
                        <strong>{activeUsers}</strong>
                        <span>Active Users</span>
                    </div>
                </div>

                <div className="admin-users-summary-card">
                    <div className="admin-users-summary-icon gray">
                        <UserX size={21} />
                    </div>
                    <div>
                        <strong>{inactiveUsers}</strong>
                        <span>Inactive Users</span>
                    </div>
                </div>

                <div className="admin-users-summary-card">
                    <div className="admin-users-summary-icon purple">
                        <ShieldCheck size={21} />
                    </div>
                    <div>
                        <strong>{superAdmins}</strong>
                        <span>Super Admins</span>
                    </div>
                </div>
            </section>

            {/* Search and filters */}
            <section
                className="admin-users-toolbar"
                aria-label="Search and filters"
            >
                <div className="admin-users-search">
                    <Search size={18} />
                    <input
                        type="search"
                        aria-label="Search users"
                        placeholder="Search by name, email, phone or organization…"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>

                <select
                    aria-label="Filter by role"
                    value={roleFilter}
                    onChange={(event) =>
                        setRoleFilter(event.target.value)
                    }
                >
                    <option value="ALL">All Roles</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                    <option value="OWNER">Owner</option>
                    <option value="MANAGER">Manager</option>
                    <option value="TENANT">Tenant</option>
                </select>

                <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={(event) =>
                        setStatusFilter(event.target.value)
                    }
                >
                    <option value="ALL">All Status</option>
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                </select>
            </section>

            {/* Result count */}
            <div className="admin-users-result-info">
                Showing <strong>{startItem}–{endItem}</strong> of{" "}
                <strong>{filteredUsers.length}</strong> matching users
                {" "}({totalUsers} total)
            </div>

            {/* Empty state */}
            {filteredUsers.length === 0 ? (
                <div className="admin-users-empty">
                    <UsersIcon size={46} />

                    <h2>
                        {users.length === 0
                            ? "No Users Found"
                            : "No Matching Users"}
                    </h2>

                    <p>
                        {users.length === 0
                            ? "There are currently no users available."
                            : "Try changing your search or filters."}
                    </p>

                    {(search ||
                        roleFilter !== "ALL" ||
                        statusFilter !== "ALL") && (
                        <button
                            type="button"
                            onClick={clearFilters}
                        >
                            Clear Filters
                        </button>
                    )}
                </div>
            ) : (
                <>
                    {/* Desktop table */}
                    <div className="admin-users-table-card">
                        <div className="admin-users-table-wrapper">
                            <table className="admin-users-table">
                                <thead>
                                    <tr>
                                        <th>User</th>
                                        <th>Role</th>
                                        <th>Organization</th>
                                        <th>Status</th>
                                        <th>Created</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {paginatedUsers.map((user) => (
                                        <tr key={user.id}>
                                            <td>
                                                <div className="admin-user-cell">
                                                    <div className="admin-user-avatar">
                                                        {getInitials(user)}
                                                    </div>
                                                    <div>
                                                        <strong>
                                                            {user.firstName}{" "}
                                                            {user.lastName}
                                                        </strong>
                                                        <span>
                                                            {user.email || "—"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <span
                                                    className={`admin-user-role role-${user.role?.toLowerCase() || "unknown"}`}
                                                >
                                                    {formatRole(user.role)}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="admin-user-organization">
                                                    <strong>
                                                        {user.organizationName ||
                                                            "Platform"}
                                                    </strong>
                                                    {user.organizationId && (
                                                        <span>
                                                            ID #{user.organizationId}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            <td>
                                                <span
                                                    className={
                                                        user.enabled
                                                            ? "admin-user-status active"
                                                            : "admin-user-status inactive"
                                                    }
                                                >
                                                    {user.enabled ? (
                                                        <CheckCircle2 size={14} />
                                                    ) : (
                                                        <XCircle size={14} />
                                                    )}
                                                    {user.enabled
                                                        ? "Active"
                                                        : "Inactive"}
                                                </span>
                                            </td>

                                            <td>
                                                <span className="admin-user-date">
                                                    {formatDate(user.createdAt)}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="admin-user-actions">
                                                    <button
                                                        type="button"
                                                        title="View User"
                                                        aria-label={`View ${user.firstName || "user"}`}
                                                        onClick={() =>
                                                            navigate(
                                                                `/admin/users/${user.id}`
                                                            )
                                                        }
                                                    >
                                                        <Eye size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        title={
                                                            user.enabled
                                                                ? "Disable User"
                                                                : "Enable User"
                                                        }
                                                        aria-label={
                                                            user.enabled
                                                                ? "Disable user"
                                                                : "Enable user"
                                                        }
                                                        className={
                                                            user.enabled
                                                                ? "danger"
                                                                : "success"
                                                        }
                                                        onClick={() =>
                                                            setSelectedUser(user)
                                                        }
                                                    >
                                                        {user.enabled ? (
                                                            <UserX size={17} />
                                                        ) : (
                                                            <UserCheck size={17} />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Mobile cards */}
                    <div className="admin-users-mobile-list">
                        {paginatedUsers.map((user) => (
                            <article
                                key={user.id}
                                className="admin-user-mobile-card"
                            >
                                <div className="admin-user-mobile-top">
                                    <div className="admin-user-cell">
                                        <div className="admin-user-avatar">
                                            {getInitials(user)}
                                        </div>
                                        <div>
                                            <strong>
                                                {user.firstName}{" "}
                                                {user.lastName}
                                            </strong>
                                            <span>{user.email || "—"}</span>
                                        </div>
                                    </div>

                                    <span
                                        className={
                                            user.enabled
                                                ? "admin-user-status active"
                                                : "admin-user-status inactive"
                                        }
                                    >
                                        {user.enabled ? "Active" : "Inactive"}
                                    </span>
                                </div>

                                <div className="admin-user-mobile-details">
                                    <div>
                                        <span>Role</span>
                                        <strong>{formatRole(user.role)}</strong>
                                    </div>
                                    <div>
                                        <span>Organization</span>
                                        <strong>
                                            {user.organizationName || "Platform"}
                                        </strong>
                                    </div>
                                    <div>
                                        <span>Phone</span>
                                        <strong>{user.phone || "—"}</strong>
                                    </div>
                                    <div>
                                        <span>Created</span>
                                        <strong>
                                            {formatDate(user.createdAt)}
                                        </strong>
                                    </div>
                                </div>

                                <div className="admin-user-mobile-actions">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            navigate(`/admin/users/${user.id}`)
                                        }
                                    >
                                        <Eye size={16} />
                                        View Details
                                    </button>

                                    <button
                                        type="button"
                                        className={
                                            user.enabled ? "danger" : "success"
                                        }
                                        onClick={() => setSelectedUser(user)}
                                    >
                                        {user.enabled ? (
                                            <>
                                                <UserX size={16} />
                                                Disable
                                            </>
                                        ) : (
                                            <>
                                                <UserCheck size={16} />
                                                Enable
                                            </>
                                        )}
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>

                    {/* Pagination */}
                    <nav
                        className="admin-users-pagination"
                        aria-label="User table pagination"
                    >
                        <div className="admin-users-page-size">
                            <label htmlFor="admin-users-page-size">
                                Rows per page
                            </label>

                            <select
                                id="admin-users-page-size"
                                value={pageSize}
                                onChange={(event) =>
                                    setPageSize(Number(event.target.value))
                                }
                            >
                                {PAGE_SIZES.map((size) => (
                                    <option value={size} key={size}>
                                        {size}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="admin-users-page-navigation">
                            <span>
                                Page {safePage} of {totalPages}
                            </span>

                            <button
                                type="button"
                                onClick={() =>
                                    setCurrentPage((page) =>
                                        Math.max(1, page - 1)
                                    )
                                }
                                disabled={safePage <= 1}
                            >
                                Previous
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    setCurrentPage((page) =>
                                        Math.min(totalPages, page + 1)
                                    )
                                }
                                disabled={safePage >= totalPages}
                            >
                                Next
                            </button>
                        </div>
                    </nav>
                </>
            )}

            {/* Enable/disable confirmation modal */}
            {selectedUser && (
                <div
                    className="admin-users-modal-overlay"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !updatingStatus
                        ) {
                            setSelectedUser(null);
                        }
                    }}
                >
                    <div
                        className="admin-users-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="admin-users-modal-title"
                    >
                        <div
                            className={
                                selectedUser.enabled
                                    ? "admin-users-modal-icon danger"
                                    : "admin-users-modal-icon success"
                            }
                        >
                            {selectedUser.enabled ? (
                                <UserX size={27} />
                            ) : (
                                <UserCheck size={27} />
                            )}
                        </div>

                        <h2 id="admin-users-modal-title">
                            {selectedUser.enabled
                                ? "Disable User?"
                                : "Enable User?"}
                        </h2>

                        <p>
                            Are you sure you want to{" "}
                            {selectedUser.enabled ? "disable" : "enable"}{" "}
                            <strong>
                                {selectedUser.firstName}{" "}
                                {selectedUser.lastName}
                            </strong>
                            ?
                        </p>

                        <span className="admin-users-modal-email">
                            {selectedUser.email}
                        </span>

                        <div className="admin-users-modal-actions">
                            <button
                                type="button"
                                className="admin-users-cancel"
                                onClick={() => setSelectedUser(null)}
                                disabled={updatingStatus}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className={
                                    selectedUser.enabled
                                        ? "admin-users-confirm danger"
                                        : "admin-users-confirm success"
                                }
                                onClick={handleStatusUpdate}
                                disabled={updatingStatus}
                            >
                                {updatingStatus ? (
                                    <>
                                        <Loader2
                                            size={17}
                                            className="admin-users-spin"
                                        />
                                        Updating…
                                    </>
                                ) : selectedUser.enabled ? (
                                    <>
                                        <UserX size={17} />
                                        Disable User
                                    </>
                                ) : (
                                    <>
                                        <UserCheck size={17} />
                                        Enable User
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Users;
