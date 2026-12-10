
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Building2,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Fingerprint,
    Loader2,
    Mail,
    Phone,
    RefreshCw,
    ShieldCheck,
    ShieldX,
    User,
    UserCheck,
    UserRound,
    UserX,
    X,
    XCircle,
} from "lucide-react";
import {
    getAdminUserById,
    updateAdminUserStatus,
} from "../../../services/adminUserService";
import "./UserDetails.css";

const getPayload = (response) => {
    const payload = response?.data ?? response;

    if (payload?.data && !Array.isArray(payload.data)) {
        return payload.data;
    }

    return payload;
};

const formatRole = (role) => {
    if (!role) return "—";

    return role
        .toLowerCase()
        .split("_")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
};

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getUserName = (user) => {
    const name = `${user?.firstName || ""} ${user?.lastName || ""}`.trim();
    return name || "Unnamed user";
};

const getInitials = (user) => {
    const initials = `${user?.firstName?.charAt(0) || ""}${user?.lastName?.charAt(0) || ""}`;
    return initials.toUpperCase() || "U";
};

const getCurrentUserId = () => {
    try {
        const savedUser = localStorage.getItem("rentflow_user");

        if (!savedUser) return null;

        const currentUser = JSON.parse(savedUser);
        return currentUser?.id == null ? null : Number(currentUser.id);
    } catch {
        return null;
    }
};

const UserDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [updating, setUpdating] = useState(false);
    const [showModal, setShowModal] = useState(false);

    const requestIdRef = useRef(0);
    const mountedRef = useRef(false);
    const updateLockRef = useRef(false);

    const currentUserId = useMemo(() => getCurrentUserId(), []);

    const isOwnAccount =
        currentUserId !== null &&
        Number(user?.id) === currentUserId;

    const isSuperAdmin = user?.role === "SUPER_ADMIN";

    const cannotDisableSelf =
        isOwnAccount && isSuperAdmin && user?.enabled === true;

    const loadUser = useCallback(async (isRefresh = false) => {
        const requestId = ++requestIdRef.current;

        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await getAdminUserById(id);

            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            const userData = getPayload(response);

            if (!userData || userData.id == null) {
                throw new Error("The user record could not be found.");
            }

            setUser(userData);
        } catch (err) {
            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            const status = err.response?.status;

            if (status === 401) {
                setError("Your session has expired. Please login again.");
            } else if (status === 403) {
                setError("You are not authorized to view this user.");
            } else if (status === 404) {
                setError("User not found.");
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Failed to load user details."
                );
            }
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [id]);

    useEffect(() => {
        mountedRef.current = true;
        loadUser();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [loadUser]);

    const handleStatusChange = async () => {
        if (!user || updateLockRef.current) return;

        if (cannotDisableSelf) {
            setError("You cannot disable your own SUPER_ADMIN account.");
            setShowModal(false);
            return;
        }

        updateLockRef.current = true;
        setUpdating(true);
        setError("");

        const nextEnabled = !user.enabled;

        try {
            const response = await updateAdminUserStatus(
                user.id,
                nextEnabled
            );

            if (!mountedRef.current) return;

            const updatedUser = getPayload(response);

            if (updatedUser && updatedUser.id != null) {
                setUser(updatedUser);
            } else {
                setUser((previous) => ({
                    ...previous,
                    enabled: nextEnabled,
                }));
            }

            setShowModal(false);
        } catch (err) {
            if (!mountedRef.current) return;

            const status = err.response?.status;

            if (status === 401) {
                setError("Your session has expired. Please login again.");
            } else if (status === 403) {
                setError("You do not have permission to change this account's status.");
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Failed to update user status."
                );
            }
        } finally {
            updateLockRef.current = false;

            if (mountedRef.current) {
                setUpdating(false);
            }
        }
    };

    const goBack = () => navigate("/admin/users");

    if (loading) {
        return (
            <main className="user-details-page">
                <div className="user-details-loading">
                    <div className="user-details-skeleton user-details-skeleton-header" />
                    <div className="user-details-skeleton user-details-skeleton-profile" />
                    <div className="user-details-skeleton-grid">
                        <div className="user-details-skeleton user-details-skeleton-card" />
                        <div className="user-details-skeleton user-details-skeleton-card" />
                        <div className="user-details-skeleton user-details-skeleton-card" />
                        <div className="user-details-skeleton user-details-skeleton-card" />
                    </div>
                </div>
            </main>
        );
    }

    if (!user) {
        return (
            <main className="user-details-page">
                <button
                    type="button"
                    className="user-details-back"
                    onClick={goBack}
                >
                    <ArrowLeft size={17} />
                    Back to Users
                </button>

                <section className="user-details-state user-details-state-error">
                    <div className="user-details-state-icon">
                        <XCircle size={28} />
                    </div>
                    <h2>Unable to load user</h2>
                    <p>{error || "The requested user could not be found."}</p>
                    <div className="user-details-state-actions">
                        <button type="button" className="user-details-secondary-button" onClick={goBack}>
                            Back to users
                        </button>
                        <button
                            type="button"
                            className="user-details-primary-button"
                            onClick={() => loadUser()}
                        >
                            <RefreshCw size={16} />
                            Try again
                        </button>
                    </div>
                </section>
            </main>
        );
    }

    return (
        <main className="user-details-page">
            <header className="user-details-header">
                <div className="user-details-header-copy">
                    <button
                        type="button"
                        className="user-details-back"
                        onClick={goBack}
                    >
                        <ArrowLeft size={17} />
                        Back to Users
                    </button>

                    <span className="user-details-eyebrow">
                        PLATFORM MANAGEMENT
                    </span>
                    <h1>User Details</h1>
                    <p>Review account information, organization and access status.</p>
                </div>

                <div className="user-details-header-actions">
                    <button
                        type="button"
                        className="user-details-refresh-button"
                        onClick={() => loadUser(true)}
                        disabled={refreshing || updating}
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "user-details-spin" : ""}
                        />
                        {refreshing ? "Refreshing…" : "Refresh"}
                    </button>

                    {!cannotDisableSelf && (
                        <button
                            type="button"
                            className={`user-details-status-action ${user.enabled ? "disable" : "enable"}`}
                            onClick={() => setShowModal(true)}
                            disabled={updating}
                        >
                            {user.enabled ? <UserX size={17} /> : <UserCheck size={17} />}
                            {user.enabled ? "Disable account" : "Enable account"}
                        </button>
                    )}
                </div>
            </header>

            {error && (
                <div className="user-details-inline-error" role="alert">
                    <XCircle size={18} />
                    <span>{error}</span>
                    <button
                        type="button"
                        aria-label="Dismiss error"
                        onClick={() => setError("")}
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            <section className="user-details-profile-card">
                <div className="user-details-profile-main">
                    <div className="user-details-avatar">
                        {getInitials(user)}
                    </div>

                    <div className="user-details-profile-copy">
                        <div className="user-details-name-row">
                            <h2>{getUserName(user)}</h2>
                            {isOwnAccount && (
                                <span className="user-details-you-badge">You</span>
                            )}
                        </div>
                        <div className="user-details-email">
                            <Mail size={15} />
                            <span>{user.email || "Email not available"}</span>
                        </div>
                        <div className="user-details-badges">
                            <span className={`user-details-status-badge ${user.enabled ? "active" : "inactive"}`}>
                                {user.enabled ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                                {user.enabled ? "Active account" : "Inactive account"}
                            </span>
                            <span className={`user-details-role-badge role-${user.role?.toLowerCase() || "unknown"}`}>
                                <ShieldCheck size={14} />
                                {formatRole(user.role)}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="user-details-profile-meta">
                    <div>
                        <span>USER ID</span>
                        <strong>#{user.id}</strong>
                    </div>
                    <div>
                        <span>ACCOUNT STATUS</span>
                        <strong className={user.enabled ? "text-success" : "text-danger"}>
                            {user.enabled ? "Enabled" : "Disabled"}
                        </strong>
                    </div>
                </div>
            </section>

            {cannotDisableSelf && (
                <div className="user-details-security-note">
                    <ShieldCheck size={18} />
                    <span>
                        This is your Super Admin account. Self-deactivation is restricted to protect platform administration access.
                    </span>
                </div>
            )}

            <section className="user-details-information-grid">
                <article className="user-details-card">
                    <div className="user-details-card-heading">
                        <div className="user-details-card-icon blue">
                            <UserRound size={19} />
                        </div>
                        <div>
                            <h3>Personal Information</h3>
                            <p>Basic details associated with this account.</p>
                        </div>
                    </div>

                    <div className="user-details-info-list">
                        <div className="user-details-info-item">
                            <span>First name</span>
                            <strong>{user.firstName || "—"}</strong>
                        </div>
                        <div className="user-details-info-item">
                            <span>Last name</span>
                            <strong>{user.lastName || "—"}</strong>
                        </div>
                        <div className="user-details-info-item">
                            <span>Email address</span>
                            <strong className="break-word">{user.email || "—"}</strong>
                        </div>
                        <div className="user-details-info-item">
                            <span>Phone number</span>
                            <strong>
                                {user.phone ? (
                                    <span className="user-details-inline-value">
                                        <Phone size={14} />
                                        {user.phone}
                                    </span>
                                ) : "—"}
                            </strong>
                        </div>
                    </div>
                </article>

                <article className="user-details-card">
                    <div className="user-details-card-heading">
                        <div className="user-details-card-icon purple">
                            <Building2 size={19} />
                        </div>
                        <div>
                            <h3>Organization</h3>
                            <p>Organization associated with this user.</p>
                        </div>
                    </div>

                    <div className="user-details-info-list">
                        <div className="user-details-info-item">
                            <span>Organization name</span>
                            <strong>{user.organizationName || "Not assigned"}</strong>
                        </div>
                        <div className="user-details-info-item">
                            <span>Organization ID</span>
                            <strong>
                                {user.organizationId != null
                                    ? `#${user.organizationId}`
                                    : "—"}
                            </strong>
                        </div>
                    </div>

                    {!user.organizationId && (
                        <div className="user-details-card-footnote">
                            This account is not currently linked to an organization.
                        </div>
                    )}
                </article>

                <article className="user-details-card">
                    <div className="user-details-card-heading">
                        <div className="user-details-card-icon indigo">
                            <Fingerprint size={19} />
                        </div>
                        <div>
                            <h3>Account Information</h3>
                            <p>Identity and permission details.</p>
                        </div>
                    </div>

                    <div className="user-details-info-list">
                        <div className="user-details-info-item">
                            <span>User ID</span>
                            <strong>#{user.id}</strong>
                        </div>
                        <div className="user-details-info-item">
                            <span>Assigned role</span>
                            <strong>{formatRole(user.role)}</strong>
                        </div>
                        <div className="user-details-info-item">
                            <span>Account access</span>
                            <strong className={user.enabled ? "text-success" : "text-danger"}>
                                {user.enabled ? "Enabled" : "Disabled"}
                            </strong>
                        </div>
                    </div>
                </article>

                <article className="user-details-card">
                    <div className="user-details-card-heading">
                        <div className="user-details-card-icon amber">
                            <CalendarDays size={19} />
                        </div>
                        <div>
                            <h3>Account Activity</h3>
                            <p>Record creation and last update information.</p>
                        </div>
                    </div>

                    <div className="user-details-info-list">
                        <div className="user-details-info-item">
                            <span>Created at</span>
                            <strong className="user-details-inline-value">
                                <Clock3 size={14} />
                                {formatDate(user.createdAt)}
                            </strong>
                        </div>
                        <div className="user-details-info-item">
                            <span>Last updated</span>
                            <strong className="user-details-inline-value">
                                <Clock3 size={14} />
                                {formatDate(user.updatedAt)}
                            </strong>
                        </div>
                    </div>
                </article>
            </section>

            {showModal && (
                <div
                    className="user-details-modal-overlay"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !updating
                        ) {
                            setShowModal(false);
                        }
                    }}
                >
                    <section
                        className="user-details-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="user-details-modal-title"
                    >
                        <button
                            type="button"
                            className="user-details-modal-close"
                            aria-label="Close dialog"
                            onClick={() => !updating && setShowModal(false)}
                            disabled={updating}
                        >
                            <X size={18} />
                        </button>

                        <div className={`user-details-modal-icon ${user.enabled ? "danger" : "success"}`}>
                            {user.enabled ? <ShieldX size={26} /> : <ShieldCheck size={26} />}
                        </div>

                        <span className="user-details-modal-eyebrow">
                            ACCOUNT ACCESS
                        </span>
                        <h2 id="user-details-modal-title">
                            {user.enabled ? "Disable this account?" : "Enable this account?"}
                        </h2>
                        <p>
                            {user.enabled
                                ? "This user may lose access to their RentFlow account after the change."
                                : "This user will regain access to their RentFlow account after the change."}
                        </p>

                        <div className="user-details-modal-user">
                            <div className="user-details-modal-avatar">
                                {getInitials(user)}
                            </div>
                            <div>
                                <strong>{getUserName(user)}</strong>
                                <span>{user.email || "Email not available"}</span>
                            </div>
                        </div>

                        <div className="user-details-modal-actions">
                            <button
                                type="button"
                                className="user-details-modal-cancel"
                                onClick={() => setShowModal(false)}
                                disabled={updating}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className={`user-details-modal-confirm ${user.enabled ? "danger" : "success"}`}
                                onClick={handleStatusChange}
                                disabled={updating}
                            >
                                {updating ? (
                                    <>
                                        <Loader2 size={16} className="user-details-spin" />
                                        Updating…
                                    </>
                                ) : user.enabled ? (
                                    <><UserX size={16} /> Disable account</>
                                ) : (
                                    <><UserCheck size={16} /> Enable account</>
                                )}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
};

export default UserDetails;
