import React, { useEffect, useState } from "react";
import {
    ArrowLeft,
    Building2,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Edit,
    Loader2,
    RefreshCw,
    ShieldCheck,
    XCircle,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import {
     getOrganizationById,
    updateOrganization,
    deactivateOrganization,
    activateOrganization,
} from "../../../services/adminOrganizationService";

import "./OrganizationDetails.css";

const OrganizationDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [organization, setOrganization] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [showDeactivateModal, setShowDeactivateModal] = useState(false);
    const [deactivating, setDeactivating] = useState(false);
const [updatingStatus, setUpdatingStatus] =
    useState(false);

const [showStatusModal, setShowStatusModal] =
    useState(false);
    const fetchOrganization = async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await getOrganizationById(id);

            if (!response?.success || !response?.data) {
                throw new Error(
                    response?.message || "Failed to fetch organization."
                );
            }

            setOrganization(response.data);
        } catch (err) {
            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You do not have permission to view organizations."
                );
            } else if (err.response?.status === 404) {
                setError("Organization not found.");
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load organization details."
                );
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchOrganization();
    }, [id]);

    const handleStatusChange = async () => {
    if (!organization) {
        return;
    }

    try {
        setUpdatingStatus(true);
        setError("");

        const isActivating =
            organization.active === false;

        const response = isActivating
            ? await activateOrganization(
                  organization.id
              )
            : await deactivateOrganization(
                  organization.id
              );

        if (response?.success === false) {
            throw new Error(
                response.message ||
                    "Failed to update organization status"
            );
        }

        setOrganization((current) => ({
            ...current,
            active: isActivating,
        }));

        setShowStatusModal(false);
    } catch (err) {
        setError(
            err.response?.data?.message ||
                err.message ||
                "Failed to update organization status."
        );
    } finally {
        setUpdatingStatus(false);
    }
};

    const formatDate = (date) => {
        if (!date) {
            return "—";
        }

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "—";
        }

        return parsedDate.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const handleDeactivate = async () => {
        try {
            setDeactivating(true);
            setError("");

            const response = await deactivateOrganization(id);

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    "Failed to deactivate organization."
                );
            }

            setShowDeactivateModal(false);

            await fetchOrganization(true);
        } catch (err) {
            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You do not have permission to deactivate this organization."
                );
            } else if (err.response?.status === 404) {
                setError("Organization not found.");
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to deactivate organization."
                );
            }
        } finally {
            setDeactivating(false);
        }
    };

    if (loading) {
        return (
            <div className="organization-details-page">
                <div className="organization-details-header">
                    <div>
                        <div className="details-skeleton details-skeleton-small" />
                        <div className="details-skeleton details-skeleton-title" />
                    </div>
                </div>

                <div className="organization-details-grid">
                    <div className="details-card">
                        <div className="details-skeleton details-skeleton-large" />

                        <div className="details-skeleton details-skeleton-line" />
                        <div className="details-skeleton details-skeleton-line" />
                        <div className="details-skeleton details-skeleton-line" />
                    </div>

                    <div className="details-card">
                        <div className="details-skeleton details-skeleton-medium" />

                        <div className="details-skeleton details-skeleton-line" />
                        <div className="details-skeleton details-skeleton-line" />
                        <div className="details-skeleton details-skeleton-line" />
                    </div>
                </div>
            </div>
        );
    }

    if (error && !organization) {
        return (
            <div className="organization-details-page">
                <div className="organization-details-header">
                    <button
                        className="details-back-button"
                        onClick={() => navigate("/admin/organizations")}
                    >
                        <ArrowLeft size={18} />
                        Back to Organizations
                    </button>
                </div>

                <div className="details-error-card">
                    <XCircle size={48} />
                    <h2>Unable to Load Organization</h2>
                    <p>{error}</p>

                    <div className="details-error-actions">
                        <button
                            className="details-secondary-button"
                            onClick={() => fetchOrganization()}
                        >
                            <RefreshCw size={17} />
                            Retry
                        </button>

                        <button
                            className="details-primary-button"
                            onClick={() =>
                                navigate("/admin/organizations")
                            }
                        >
                            Back to Organizations
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (!organization) {
        return null;
    }

    return (
        <div className="organization-details-page">

            {/* Header */}
            <div className="organization-details-header">
                <div className="details-header-left">
                    <button
                        className="details-back-button"
                        onClick={() =>
                            navigate("/admin/organizations")
                        }
                    >
                        <ArrowLeft size={18} />
                        Back to Organizations
                    </button>

                    <div className="details-title-row">
                        <div className="details-title-icon">
                            <Building2 size={26} />
                        </div>

                        <div>
                            <h1>{organization.name}</h1>
                            <p>Organization Details</p>
                        </div>
                    </div>
                </div>

                <div className="details-header-actions">
                    <button
                        className="details-secondary-button"
                        onClick={() => fetchOrganization(true)}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={17}
                            className={
                                refreshing
                                    ? "details-spin"
                                    : ""
                            }
                        />
                        Refresh
                    </button>

                    <button
                        className="details-primary-button"
                        onClick={() =>
                            navigate(
                                `/admin/organizations/${id}/edit`
                            )
                        }
                    >
                        <Edit size={17} />
                        Edit Organization
                    </button>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="details-inline-error">
                    <XCircle size={18} />
                    <span>{error}</span>
                </div>
            )}

            {/* Main */}
            <div className="organization-details-grid">

                {/* Overview */}
                <div className="details-card details-overview-card">
                    <div className="details-card-header">
                        <div>
                            <span className="details-section-label">
                                ORGANIZATION
                            </span>
                            <h2>Overview</h2>
                        </div>

                        <div
                            className={
                                organization.active
                                    ? "details-status active"
                                    : "details-status inactive"
                            }
                        >
                            {organization.active ? (
                                <CheckCircle2 size={16} />
                            ) : (
                                <XCircle size={16} />
                            )}

                            {organization.active
                                ? "Active"
                                : "Inactive"}
                        </div>
                    </div>

                    <div className="details-identity">
                        <div className="details-large-icon">
                            <Building2 size={34} />
                        </div>

                        <div>
                            <h3>{organization.name}</h3>
                            <p>{organization.slug}</p>
                        </div>
                    </div>

                    <div className="details-description">
                        <span>Description</span>
                        <p>
                            {organization.description ||
                                "No description provided."}
                        </p>
                    </div>
                </div>

                {/* Information */}
                <div className="details-card">
                    <div className="details-card-header">
                        <div>
                            <span className="details-section-label">
                                INFORMATION
                            </span>
                            <h2>Organization Information</h2>
                        </div>

                        <ShieldCheck size={22} />
                    </div>

                    <div className="details-info-list">

                        <div className="details-info-item">
                            <span>Organization ID</span>
                            <strong>#{organization.id}</strong>
                        </div>

                        <div className="details-info-item">
                            <span>Organization Name</span>
                            <strong>{organization.name}</strong>
                        </div>

                        <div className="details-info-item">
                            <span>Slug</span>
                            <strong>{organization.slug}</strong>
                        </div>

                        <div className="details-info-item">
                            <span>Status</span>
                            <strong>
                                {organization.active
                                    ? "Active"
                                    : "Inactive"}
                            </strong>
                        </div>

                    </div>
                </div>

                {/* Dates */}
                <div className="details-card details-full-card">
                    <div className="details-card-header">
                        <div>
                            <span className="details-section-label">
                                ACTIVITY
                            </span>
                            <h2>Organization Timeline</h2>
                        </div>

                        <Clock3 size={22} />
                    </div>

                    <div className="details-timeline">

                        <div className="details-timeline-item">
                            <div className="timeline-icon">
                                <CalendarDays size={18} />
                            </div>

                            <div>
                                <span>Created At</span>
                                <strong>
                                    {formatDate(
                                        organization.createdAt
                                    )}
                                </strong>
                            </div>
                        </div>

                        <div className="details-timeline-item">
                            <div className="timeline-icon">
                                <RefreshCw size={18} />
                            </div>

                            <div>
                                <span>Last Updated</span>
                                <strong>
                                    {formatDate(
                                        organization.updatedAt
                                    )}
                                </strong>
                            </div>
                        </div>

                    </div>
                </div>

                {/* Actions */}
                <div className="details-card details-actions-card">
                    <div>
                        <span className="details-section-label">
                            MANAGEMENT
                        </span>

                        <h2>Organization Actions</h2>

                        <p>
                            Manage the organization's information
                            or deactivate it when it is no longer
                            active.
                        </p>
                    </div>
<button
    className={
        organization.active
            ? "deactivate-organization-button"
            : "activate-organization-button"
    }
    onClick={() =>
        setShowStatusModal(true)
    }
    disabled={updatingStatus}
>
    {organization.active
        ? "Deactivate Organization"
        : "Activate Organization"}
</button>
                </div>
            </div>

            {/* Deactivate Modal */}
            {showDeactivateModal && (
                <div className="details-modal-overlay">
                    <div className="details-modal">

                        <div className="details-modal-icon">
                            <XCircle size={28} />
                        </div>

                        <h2>Deactivate Organization?</h2>

                        <p>
                            Are you sure you want to deactivate{" "}
                            <strong>
                                {organization.name}
                            </strong>
                            ?
                        </p>

                        <p className="details-modal-warning">
                            This organization will no longer be
                            active on the platform.
                        </p>

                        <div className="details-modal-actions">
                            <button
                                className="details-secondary-button"
                                onClick={() =>
                                    setShowDeactivateModal(false)
                                }
                                disabled={deactivating}
                            >
                                Cancel
                            </button>

                            <button
                                className="details-danger-button"
                                onClick={handleDeactivate}
                                disabled={deactivating}
                            >
                                {deactivating ? (
                                    <>
                                        <Loader2
                                            size={17}
                                            className="details-spin"
                                        />
                                        Deactivating...
                                    </>
                                ) : (
                                    <>
                                        <XCircle size={17} />
                                        Deactivate
                                    </>
                                )}
                            </button>
                        </div>

                    </div>
                </div>
            )}

            {showStatusModal && organization && (
    <div className="organization-details-modal-overlay">

        <div className="organization-details-modal">

            <div className="modal-icon">
                {organization.active
                    ? "⚠️"
                    : "✓"}
            </div>

            <h2>
                {organization.active
                    ? "Deactivate Organization?"
                    : "Activate Organization?"}
            </h2>

            <p>
                Are you sure you want to{" "}
                {organization.active
                    ? "deactivate"
                    : "activate"}{" "}
                <strong>
                    {organization.name}
                </strong>
                ?
            </p>

            {organization.active && (
                <p className="modal-warning">
                    This organization will become
                    inactive.
                </p>
            )}

            <div className="modal-actions">

                <button
                    className="cancel-button"
                    onClick={() =>
                        setShowStatusModal(false)
                    }
                    disabled={updatingStatus}
                >
                    Cancel
                </button>

                <button
                    className={
                        organization.active
                            ? "confirm-disable-button"
                            : "confirm-enable-button"
                    }
                    onClick={handleStatusChange}
                    disabled={updatingStatus}
                >
                    {updatingStatus
                        ? "Updating..."
                        : organization.active
                        ? "Deactivate"
                        : "Activate"}
                </button>

            </div>

        </div>

    </div>
)}
        </div>
    );
};

export default OrganizationDetails;