
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    CheckCircle2,
    Eye,
    Loader2,
    RefreshCw,
    Search,
    ShieldCheck,
    UserCheck,
    UserX,
    Users as UsersIcon,
    X,
    XCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
    getAdminUsers,
    updateAdminUserStatus,
} from "../../../services/adminUserService";
import "./Users.css";

const PAGE_SIZES = [10, 20, 50];

const formatRole = (role) => {
    if (!role) return "—";

    return role
        .toLowerCase()
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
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

const getInitials = (user) => {
    const initials = `${user?.firstName?.charAt(0) || ""}${user?.lastName?.charAt(0) || ""}`.toUpperCase();
    return initials || "U";
};

const getUserName = (user) => {
    const name = `${user?.firstName || ""} ${user?.lastName || ""}`.trim();
    return name || "Unnamed user";
};

const Users = () => {
    const navigate = useNavigate();

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("ALL");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [selectedUser, setSelectedUser] = useState(null);
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const requestIdRef = useRef(0);
    const mountedRef = useRef(false);
    const statusLockRef = useRef(false);

    const fetchUsers = useCallback(async (isRefresh = false) => {
        const requestId = ++requestIdRef.current;

        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await getAdminUsers();

            if (requestId !== requestIdRef.current || !mountedRef.current) {
                return;
            }

            if (!response?.success) {
                throw new Error(response?.message || "Failed to fetch users.");
            }

            setUsers(Array.isArray(response.data) ? response.data : []);
        } catch (err) {
            if (requestId !== requestIdRef.current || !mountedRef.current) {
                return;
            }

            const status = err.response?.status;

            if (status === 401) {
                setError("Your session has expired. Please login again.");
            } else if (status === 403) {
                setError("You do not have permission to access platform users.");
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load users. Please try again."
                );
            }
        } finally {
            if (requestId === requestIdRef.current && mountedRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        fetchUsers();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [fetchUsers]);

    const filteredUsers = useMemo(() => {
        const term = search.trim().toLowerCase();

        return users.filter((user) => {
            const fullName = getUserName(user).toLowerCase();
            const email = (user.email || "").toLowerCase();
            const phone = (user.phone || "").toLowerCase();
            const organization = (user.organizationName || "").toLowerCase();

            const matchesSearch =
                !term ||
                fullName.includes(term) ||
                email.includes(term) ||
                phone.includes(term) ||
                organization.includes(term);

            const matchesRole =
                roleFilter === "ALL" || user.role === roleFilter;

            const matchesStatus =
                statusFilter === "ALL" ||
                (statusFilter === "ACTIVE" && user.enabled === true) ||
                (statusFilter === "INACTIVE" && user.enabled === false);

            return matchesSearch && matchesRole && matchesStatus;
        });
    }, [users, search, roleFilter, statusFilter]);

    useEffect(() => {
        setCurrentPage(1);
    }, [search, roleFilter, statusFilter, pageSize]);

    const summary = useMemo(() => ({
        total: users.length,
        active: users.filter((user) => user.enabled === true).length,
        inactive: users.filter((user) => user.enabled === false).length,
        superAdmins: users.filter((user) => user.role === "SUPER_ADMIN").length,
    }), [users]);

    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
    const safePage = Math.min(currentPage, totalPages);

    const paginatedUsers = useMemo(() => {
        const start = (safePage - 1) * pageSize;
        return filteredUsers.slice(start, start + pageSize);
    }, [filteredUsers, safePage, pageSize]);

    const startItem = filteredUsers.length === 0
        ? 0
        : (safePage - 1) * pageSize + 1;

    const endItem = Math.min(safePage * pageSize, filteredUsers.length);

    const pageNumbers = useMemo(() => {
        const pages = [];
        const start = Math.max(1, safePage - 2);
        const end = Math.min(totalPages, safePage + 2);

        for (let page = start; page <= end; page += 1) {
            pages.push(page);
        }

        return pages;
    }, [safePage, totalPages]);

    const clearFilters = () => {
        setSearch("");
        setRoleFilter("ALL");
        setStatusFilter("ALL");
    };

    const handleStatusUpdate = async () => {
        if (!selectedUser || statusLockRef.current) return;

        statusLockRef.current = true;
        setUpdatingStatus(true);
        setError("");

        const userId = selectedUser.id;
        const newStatus = !selectedUser.enabled;

        try {
            const response = await updateAdminUserStatus(userId, newStatus);

            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to update user status."
                );
            }

            if (!mountedRef.current) return;

            setUsers((previousUsers) =>
                previousUsers.map((user) =>
                    user.id === userId
                        ? { ...user, enabled: newStatus }
                        : user
                )
            );

            setSelectedUser(null);
        } catch (err) {
            if (!mountedRef.current) return;

            const status = err.response?.status;

            if (status === 401) {
                setError("Your session has expired. Please login again.");
            } else if (status === 403) {
                setError("You do not have permission to change this user's status.");
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to update user status."
                );
            }
        } finally {
            statusLockRef.current = false;

            if (mountedRef.current) {
                setUpdatingStatus(false);
            }
        }
    };

    const openUserDetails = (userId) => {
        navigate(`/admin/users/${userId}`);
    };

    const renderStatus = (enabled) => (
        <span className={`admin-user-status ${enabled ? "active" : "inactive"}`}>
            {enabled ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
            {enabled ? "Active" : "Inactive"}
        </span>
    );

    const renderRole = (role) => (
        <span className={`admin-user-role role-${role?.toLowerCase() || "unknown"}`}>
            {formatRole(role)}
        </span>
    );

    if (loading) {
        return (
            <main className="admin-users-page">
                <header className="admin-users-header">
                    <div>
                        <span className="admin-users-eyebrow">PLATFORM MANAGEMENT</span>
                        <h1>User Management</h1>
                        <p>Manage user accounts and access across RentFlow.</p>
                    </div>
                </header>

                <section className="admin-users-summary" aria-label="Loading user summary">
                    {[1, 2, 3, 4].map((item) => (
                        <div className="admin-users-summary-card" key={item}>
                            <div className="admin-users-skeleton" />
                        </div>
                    ))}
                </section>

                <div className="admin-users-loading">
                    <Loader2 className="admin-users-spin" size={25} />
                    <span>Loading platform users…</span>
                </div>
            </main>
        );
    }

    return (
        <main className="admin-users-page">
            <header className="admin-users-header">
                <div className="admin-users-heading">
                    <span className="admin-users-eyebrow">PLATFORM MANAGEMENT</span>
                    <h1>User Management</h1>
                    <p>Manage user accounts, roles and access across the RentFlow platform.</p>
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
                            className={refreshing ? "admin-users-spin" : ""}
                        />
                        {refreshing ? "Refreshing…" : "Refresh"}
                    </button>

                    <button
                        type="button"
                        className="admin-users-create-button"
                        onClick={() => navigate("/admin/users/new")}
                    >
                        <UsersIcon size={17} />
                        Create Owner
                    </button>
                </div>
            </header>

            {error && (
                <div className="admin-users-error" role="alert">
                    <XCircle size={19} />
                    <span>{error}</span>
                    <button type="button" onClick={() => fetchUsers()}>
                        Retry
                    </button>
                    <button
                        type="button"
                        className="admin-users-error-dismiss"
                        aria-label="Dismiss error"
                        onClick={() => setError("")}
                    >
                        <X size={17} />
                    </button>
                </div>
            )}

            <section className="admin-users-summary" aria-label="User summary">
                <article className="admin-users-summary-card">
                    <div className="admin-users-summary-icon blue">
                        <UsersIcon size={21} />
                    </div>
                    <div>
                        <strong>{summary.total}</strong>
                        <span>Total users</span>
                    </div>
                </article>

                <article className="admin-users-summary-card">
                    <div className="admin-users-summary-icon green">
                        <UserCheck size={21} />
                    </div>
                    <div>
                        <strong>{summary.active}</strong>
                        <span>Active users</span>
                    </div>
                </article>

                <article className="admin-users-summary-card">
                    <div className="admin-users-summary-icon gray">
                        <UserX size={21} />
                    </div>
                    <div>
                        <strong>{summary.inactive}</strong>
                        <span>Inactive users</span>
                    </div>
                </article>

                <article className="admin-users-summary-card">
                    <div className="admin-users-summary-icon purple">
                        <ShieldCheck size={21} />
                    </div>
                    <div>
                        <strong>{summary.superAdmins}</strong>
                        <span>Super admins</span>
                    </div>
                </article>
            </section>

            <section className="admin-users-content">
                <div className="admin-users-section-heading">
                    <div>
                        <h2>Platform users</h2>
                        <p>Search, filter and manage registered accounts.</p>
                    </div>
                    <span className="admin-users-total-pill">
                        {filteredUsers.length} {filteredUsers.length === 1 ? "result" : "results"}
                    </span>
                </div>

                <section className="admin-users-toolbar" aria-label="Search and filters">
                    <label className="admin-users-search">
                        <Search size={18} />
                        <input
                            type="search"
                            aria-label="Search users"
                            placeholder="Search name, email, phone or organization"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                        {search && (
                            <button
                                type="button"
                                aria-label="Clear search"
                                onClick={() => setSearch("")}
                            >
                                <X size={16} />
                            </button>
                        )}
                    </label>

                    <select
                        aria-label="Filter by role"
                        value={roleFilter}
                        onChange={(event) => setRoleFilter(event.target.value)}
                    >
                        <option value="ALL">All roles</option>
                        <option value="SUPER_ADMIN">Super Admin</option>
                        <option value="OWNER">Owner</option>
                        <option value="MANAGER">Manager</option>
                        <option value="TENANT">Tenant</option>
                    </select>

                    <select
                        aria-label="Filter by status"
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                    >
                        <option value="ALL">All statuses</option>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                    </select>

                    {(search || roleFilter !== "ALL" || statusFilter !== "ALL") && (
                        <button
                            type="button"
                            className="admin-users-clear-button"
                            onClick={clearFilters}
                        >
                            Clear filters
                        </button>
                    )}
                </section>

                <div className="admin-users-result-info">
                    Showing <strong>{startItem}–{endItem}</strong> of{" "}
                    <strong>{filteredUsers.length}</strong> matching users
                    <span> · {summary.total} total accounts</span>
                </div>

                {filteredUsers.length === 0 ? (
                    <div className="admin-users-empty">
                        <div className="admin-users-empty-icon">
                            <UsersIcon size={29} />
                        </div>
                        <h3>{users.length === 0 ? "No users found" : "No matching users"}</h3>
                        <p>
                            {users.length === 0
                                ? "There are currently no user accounts available."
                                : "Try adjusting your search or filters to find the account."}
                        </p>
                        {(search || roleFilter !== "ALL" || statusFilter !== "ALL") && (
                            <button type="button" onClick={clearFilters}>
                                Clear filters
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="admin-users-table-card">
                            <div className="admin-users-table-wrapper">
                                <table className="admin-users-table">
                                    <thead>
                                        <tr>
                                            <th>User</th>
                                            <th>Role</th>
                                            <th>Organization</th>
                                            <th>Status</th>
                                            <th>Joined</th>
                                            <th className="admin-users-actions-heading">Actions</th>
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
                                                        <div className="admin-user-identity">
                                                            <strong>{getUserName(user)}</strong>
                                                            <span>{user.email || "—"}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>{renderRole(user.role)}</td>
                                                <td>
                                                    <div className="admin-user-organization">
                                                        <strong>{user.organizationName || "Platform"}</strong>
                                                        {user.organizationId && (
                                                            <span>Organization ID #{user.organizationId}</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td>{renderStatus(user.enabled)}</td>
                                                <td>
                                                    <span className="admin-user-date">
                                                        {formatDate(user.createdAt)}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div className="admin-user-actions">
                                                        <button
                                                            type="button"
                                                            title="View user details"
                                                            aria-label={`View ${getUserName(user)}`}
                                                            onClick={() => openUserDetails(user.id)}
                                                        >
                                                            <Eye size={17} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            title={user.enabled ? "Disable user" : "Enable user"}
                                                            aria-label={user.enabled ? "Disable user" : "Enable user"}
                                                            className={user.enabled ? "danger" : "success"}
                                                            onClick={() => setSelectedUser(user)}
                                                        >
                                                            {user.enabled
                                                                ? <UserX size={17} />
                                                                : <UserCheck size={17} />}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="admin-users-mobile-list">
                            {paginatedUsers.map((user) => (
                                <article className="admin-user-mobile-card" key={user.id}>
                                    <div className="admin-user-mobile-top">
                                        <div className="admin-user-cell">
                                            <div className="admin-user-avatar">
                                                {getInitials(user)}
                                            </div>
                                            <div className="admin-user-identity">
                                                <strong>{getUserName(user)}</strong>
                                                <span>{user.email || "—"}</span>
                                            </div>
                                        </div>
                                        {renderStatus(user.enabled)}
                                    </div>

                                    <div className="admin-user-mobile-details">
                                        <div>
                                            <span>Role</span>
                                            {renderRole(user.role)}
                                        </div>
                                        <div>
                                            <span>Organization</span>
                                            <strong>{user.organizationName || "Platform"}</strong>
                                        </div>
                                        <div>
                                            <span>Phone</span>
                                            <strong>{user.phone || "—"}</strong>
                                        </div>
                                        <div>
                                            <span>Joined</span>
                                            <strong>{formatDate(user.createdAt)}</strong>
                                        </div>
                                    </div>

                                    <div className="admin-user-mobile-actions">
                                        <button
                                            type="button"
                                            onClick={() => openUserDetails(user.id)}
                                        >
                                            <Eye size={16} />
                                            View details
                                        </button>
                                        <button
                                            type="button"
                                            className={user.enabled ? "danger" : "success"}
                                            onClick={() => setSelectedUser(user)}
                                        >
                                            {user.enabled
                                                ? <><UserX size={16} /> Disable</>
                                                : <><UserCheck size={16} /> Enable</>}
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>

                        <nav className="admin-users-pagination" aria-label="User pagination">
                            <div className="admin-users-pagination-info">
                                <label htmlFor="admin-users-page-size">Rows per page</label>
                                <select
                                    id="admin-users-page-size"
                                    value={pageSize}
                                    onChange={(event) => setPageSize(Number(event.target.value))}
                                >
                                    {PAGE_SIZES.map((size) => (
                                        <option value={size} key={size}>{size}</option>
                                    ))}
                                </select>
                                <span>{startItem}–{endItem} of {filteredUsers.length}</span>
                            </div>

                            <div className="admin-users-page-navigation">
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage(1)}
                                    disabled={safePage === 1}
                                    aria-label="First page"
                                >
                                    «
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                                    disabled={safePage === 1}
                                >
                                    Previous
                                </button>

                                {pageNumbers[0] > 1 && <span className="admin-users-page-ellipsis">…</span>}
                                {pageNumbers.map((page) => (
                                    <button
                                        type="button"
                                        key={page}
                                        className={safePage === page ? "current" : ""}
                                        aria-current={safePage === page ? "page" : undefined}
                                        onClick={() => setCurrentPage(page)}
                                    >
                                        {page}
                                    </button>
                                ))}
                                {pageNumbers[pageNumbers.length - 1] < totalPages && (
                                    <span className="admin-users-page-ellipsis">…</span>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                                    disabled={safePage === totalPages}
                                >
                                    Next
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage(totalPages)}
                                    disabled={safePage === totalPages}
                                    aria-label="Last page"
                                >
                                    »
                                </button>
                            </div>
                        </nav>
                    </>
                )}
            </section>

            {selectedUser && (
                <div
                    className="admin-users-modal-overlay"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !updatingStatus) {
                            setSelectedUser(null);
                        }
                    }}
                >
                    <section
                        className="admin-users-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="admin-users-modal-title"
                    >
                        <button
                            type="button"
                            className="admin-users-modal-close"
                            aria-label="Close confirmation"
                            onClick={() => !updatingStatus && setSelectedUser(null)}
                            disabled={updatingStatus}
                        >
                            <X size={18} />
                        </button>

                        <div className={`admin-users-modal-icon ${selectedUser.enabled ? "danger" : "success"}`}>
                            {selectedUser.enabled
                                ? <UserX size={26} />
                                : <UserCheck size={26} />}
                        </div>

                        <span className="admin-users-modal-eyebrow">ACCOUNT ACCESS</span>
                        <h2 id="admin-users-modal-title">
                            {selectedUser.enabled ? "Disable this account?" : "Enable this account?"}
                        </h2>
                        <p>
                            You are about to {selectedUser.enabled ? "disable" : "enable"} access for:
                        </p>
                        <div className="admin-users-modal-user">
                            <strong>{getUserName(selectedUser)}</strong>
                            <span>{selectedUser.email || "Email not available"}</span>
                        </div>
                        <p className="admin-users-modal-note">
                            {selectedUser.enabled
                                ? "The user may no longer be able to access their RentFlow account."
                                : "The user will be able to access RentFlow again."}
                        </p>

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
                                className={`admin-users-confirm ${selectedUser.enabled ? "danger" : "success"}`}
                                onClick={handleStatusUpdate}
                                disabled={updatingStatus}
                            >
                                {updatingStatus ? (
                                    <>
                                        <Loader2 size={17} className="admin-users-spin" />
                                        Updating…
                                    </>
                                ) : selectedUser.enabled ? (
                                    <><UserX size={17} /> Disable account</>
                                ) : (
                                    <><UserCheck size={17} /> Enable account</>
                                )}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
};

export default Users;
