import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getAdminUserById,
    updateAdminUserStatus,
} from "../../../services/adminUserService";
import "./UserDetails.css";

const UserDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updating, setUpdating] = useState(false);
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
        loadUser();
    }, [id]);


    const savedUser = localStorage.getItem("rentflow_user");

const currentUser = savedUser
    ? JSON.parse(savedUser)
    : null;

    const isOwnAccount =
    currentUser &&
    Number(currentUser.id) === Number(user?.id);

const isSuperAdmin =
    user?.role === "SUPER_ADMIN";

    const loadUser = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getAdminUserById(id);

            setUser(response.data);
        } catch (error) {
            const status = error.response?.status;

            if (status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (status === 403) {
                setError(
                    "You are not authorized to view this user."
                );
            } else if (status === 404) {
                setError("User not found.");
            } else {
                setError(
                    error.response?.data?.message ||
                    "Failed to load user details."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (date) => {
        if (!date) {
            return "—";
        }

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const formatRole = (role) => {
        if (!role) {
            return "—";
        }

        return role
            .replaceAll("_", " ")
            .toLowerCase()
            .replace(/\b\w/g, (letter) =>
                letter.toUpperCase()
            );
    };

    const getInitials = () => {
        if (!user) {
            return "U";
        }

        const first =
            user.firstName?.charAt(0) || "";

        const last =
            user.lastName?.charAt(0) || "";

        return `${first}${last}`.toUpperCase();
    };

   const handleStatusChange = async () => {

    if (!user) {
        return;
    }

    if (
        user.role === "SUPER_ADMIN" &&
        user.enabled &&
        isOwnAccount
    ) {
        setError(
            "You cannot disable your own SUPER_ADMIN account."
        );

        setShowModal(false);

        return;
    }

    try {
        setUpdating(true);
        setError("");

        const response =
            await updateAdminUserStatus(
                user.id,
                !user.enabled
            );

        setUser(response.data);
        setShowModal(false);

    } catch (error) {

        setError(
            error.response?.data?.message ||
            "Failed to update user status."
        );

    } finally {
        setUpdating(false);
    }
};

    if (loading) {
        return (
            <div className="user-details-page">
                <div className="details-loading">
                    <div className="details-skeleton title"></div>

                    <div className="details-skeleton card"></div>

                    <div className="details-skeleton card"></div>
                </div>
            </div>
        );
    }

    if (error && !user) {
        return (
            <div className="user-details-page">

                <button
                    className="details-back-button"
                    onClick={() =>
                        navigate("/admin/users")
                    }
                >
                    ← Back to Users
                </button>

                <div className="details-error">
                    <h2>Unable to load user</h2>

                    <p>{error}</p>

                    <button
                        onClick={loadUser}
                        className="retry-button"
                    >
                        Retry
                    </button>
                </div>

            </div>
        );
    }

    return (
        <div className="user-details-page">

            <div className="details-header">

                <div>
                    <button
                        className="details-back-button"
                        onClick={() =>
                            navigate("/admin/users")
                        }
                    >
                        ← Back to Users
                    </button>

                    <h1>User Details</h1>

                    <p>
                        View platform user information and
                        account status.
                    </p>
                </div>

               {!(isOwnAccount && isSuperAdmin) && (
    <button
        className={
            user.enabled
                ? "disable-user-button"
                : "enable-user-button"
        }
        onClick={() => setShowModal(true)}
    >
        {user.enabled
            ? "Disable User"
            : "Enable User"}
    </button>
)}

            </div>

            {error && (
                <div className="details-inline-error">
                    {error}
                </div>
            )}

            <div className="details-grid">

                {/* Profile Card */}
                <div className="details-card profile-card">

                    <div className="profile-top">

                        <div className="user-avatar-large">
                            {getInitials()}
                        </div>

                        <div>
                            <h2>
                                {user.firstName}{" "}
                                {user.lastName}
                            </h2>

                            <p>{user.email}</p>
                        </div>

                    </div>

                    <div className="status-row">

                        <span
                            className={
                                user.enabled
                                    ? "status-badge active"
                                    : "status-badge inactive"
                            }
                        >
                            {user.enabled
                                ? "Active"
                                : "Inactive"}
                        </span>

                        <span className="role-badge">
                            {formatRole(user.role)}
                        </span>

                    </div>

                </div>

                {/* Personal Information */}
                <div className="details-card">

                    <div className="card-heading">
                        <h2>Personal Information</h2>
                    </div>

                    <div className="info-grid">

                        <div className="info-item">
                            <span>First Name</span>
                            <strong>
                                {user.firstName || "—"}
                            </strong>
                        </div>

                        <div className="info-item">
                            <span>Last Name</span>
                            <strong>
                                {user.lastName || "—"}
                            </strong>
                        </div>

                        <div className="info-item">
                            <span>Email</span>
                            <strong>
                                {user.email || "—"}
                            </strong>
                        </div>

                        <div className="info-item">
                            <span>Phone</span>
                            <strong>
                                {user.phone || "—"}
                            </strong>
                        </div>

                    </div>

                </div>

                {/* Organization */}
                <div className="details-card">

                    <div className="card-heading">
                        <h2>Organization</h2>
                    </div>

                    <div className="info-grid">

                        <div className="info-item">
                            <span>Organization Name</span>

                            <strong>
                                {user.organizationName ||
                                    "Not assigned"}
                            </strong>
                        </div>

                        <div className="info-item">
                            <span>Organization ID</span>

                            <strong>
                                {user.organizationId ||
                                    "—"}
                            </strong>
                        </div>

                    </div>

                </div>

                {/* Account Information */}
                <div className="details-card">

                    <div className="card-heading">
                        <h2>Account Information</h2>
                    </div>

                    <div className="info-grid">

                        <div className="info-item">
                            <span>User ID</span>

                            <strong>
                                #{user.id}
                            </strong>
                        </div>

                        <div className="info-item">
                            <span>Role</span>

                            <strong>
                                {formatRole(user.role)}
                            </strong>
                        </div>

                        <div className="info-item">
                            <span>Account Status</span>

                            <strong>
                                {user.enabled
                                    ? "Active"
                                    : "Inactive"}
                            </strong>
                        </div>

                    </div>

                </div>

                {/* Timestamps */}
                <div className="details-card">

                    <div className="card-heading">
                        <h2>Activity</h2>
                    </div>

                    <div className="info-grid">

                        <div className="info-item">
                            <span>Created At</span>

                            <strong>
                                {formatDate(
                                    user.createdAt
                                )}
                            </strong>
                        </div>

                        <div className="info-item">
                            <span>Last Updated</span>

                            <strong>
                                {formatDate(
                                    user.updatedAt
                                )}
                            </strong>
                        </div>

                    </div>

                </div>

            </div>

            {/* Status Confirmation Modal */}
            {showModal && (
                <div className="details-modal-overlay">

                    <div className="details-modal">

                        <h2>
                            {user.enabled
                                ? "Disable User?"
                                : "Enable User?"}
                        </h2>

                        <p>
                            {user.enabled
                                ? `Are you sure you want to disable ${user.firstName} ${user.lastName}? They will no longer be able to access RentFlow.`
                                : `Are you sure you want to enable ${user.firstName} ${user.lastName}?`}
                        </p>

                        <div className="modal-actions">

                            <button
                                className="modal-cancel"
                                onClick={() =>
                                    setShowModal(false)
                                }
                                disabled={updating}
                            >
                                Cancel
                            </button>

                            <button
                                className={
                                    user.enabled
                                        ? "modal-disable"
                                        : "modal-enable"
                                }
                                onClick={
                                    handleStatusChange
                                }
                                disabled={updating}
                            >
                                {updating
                                    ? "Updating..."
                                    : user.enabled
                                    ? "Disable User"
                                    : "Enable User"}
                            </button>

                        </div>

                    </div>

                </div>
            )}

        </div>
    );
};

export default UserDetails;