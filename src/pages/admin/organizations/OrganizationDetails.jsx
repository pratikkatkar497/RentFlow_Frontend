
import { useCallback, useEffect, useState } from "react";
import {
    ArrowLeft,
    Building2,
    CalendarDays,
    CheckCircle2,
    Clock3,
    CreditCard,
    DoorOpen,
    Edit,
    Gauge,
    Home,
    Loader2,
    RefreshCw,
    ShieldCheck,
    Users,
    UserRound,
    XCircle,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import OrganizationPurchaseHistory from "./OrganizationPurchaseHistory";
import {
    getOrganizationById,
    getOrganizationOverview,
    deactivateOrganization,
    activateOrganization,
} from "../../../services/adminOrganizationService";

import "./OrganizationDetails.css";

const getOrganizationStatus = (organization) => {
    const status = String(organization?.status || "").toUpperCase();

    if (["ACTIVE", "SUSPENDED", "CLOSED"].includes(status)) {
        return status;
    }

    if (organization?.active === true) return "ACTIVE";
    if (organization?.active === false) return "SUSPENDED";

    return "UNKNOWN";
};

const normalizeOrganization = (organization) => {
    const status = getOrganizationStatus(organization);

    return {
        ...organization,
        status,
        active: status === "ACTIVE",
    };
};

const getErrorMessage = (error, fallback) => {
    const status = error?.response?.status;

    if (status === 401) {
        return "Your session has expired. Please log in again.";
    }

    if (status === 403) {
        return "You do not have permission to perform this action.";
    }

    if (status === 404) {
        return "Organization not found.";
    }

    return (
        error?.response?.data?.message ||
        error?.message ||
        fallback
    );
};

const OrganizationDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [organization, setOrganization] = useState(null);
    const [overview, setOverview] = useState(null);
    const [overviewError, setOverviewError] = useState("");

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [showStatusModal, setShowStatusModal] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const fetchOrganization = useCallback(
        async (isRefresh = false) => {
            if (!id) {
                setError("Organization ID is missing.");
                setLoading(false);
                setRefreshing(false);
                return;
            }

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            try {
                const [organizationResult, overviewResult] =
                    await Promise.allSettled([
                        getOrganizationById(id),
                        getOrganizationOverview(id),
                    ]);

                if (organizationResult.status === "rejected") {
                    throw organizationResult.reason;
                }

                const response = organizationResult.value;

                const overviewResponse =
                    overviewResult.status === "fulfilled"
                        ? overviewResult.value
                        : null;

                if (
                    !response ||
                    response.success === false ||
                    !response.data
                ) {
                    throw new Error(
                        response?.message ||
                            "Failed to fetch organization."
                    );
                }

                setOrganization(
                    normalizeOrganization(response.data)
                );

                if (
                    overviewResult.status === "rejected" ||
                    !overviewResponse ||
                    overviewResponse.success === false ||
                    !overviewResponse.data
                ) {
                    setOverview(null);

                    setOverviewError(
                        overviewResponse?.message ||
                            overviewResult.reason?.response?.data?.message ||
                            "Organization overview could not be loaded."
                    );
                } else {
                    setOverview(overviewResponse.data);
                    setOverviewError("");
                }
            } catch (err) {
                console.error(
                    "Error fetching organization:",
                    err
                );

                setError(
                    getErrorMessage(
                        err,
                        "Unable to load organization details."
                    )
                );
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [id]
    );

    useEffect(() => {
        fetchOrganization();
    }, [fetchOrganization]);

    const status = getOrganizationStatus(organization);

    const formatDate = (date) => {
        if (!date) return "—";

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

    const formatDateOnly = (date) => {
        if (!date) return "—";

        const parsedDate = new Date(`${date}T00:00:00`);

        if (Number.isNaN(parsedDate.getTime())) {
            return "—";
        }

        return parsedDate.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const formatCurrency = (amount) => {
        if (
            amount === null ||
            amount === undefined ||
            amount === ""
        ) {
            return "—";
        }

        const value = Number(amount);

        if (!Number.isFinite(value)) return "—";

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(value);
    };

    const getLimitLabel = (limit) => {
        if (limit === null || limit === undefined) {
            return "Not configured";
        }

        if (Number(limit) < 0) {
            return "Unlimited";
        }

        return Number(limit).toLocaleString("en-IN");
    };

    const getUsagePercent = (used, limit) => {
        if (
            limit === null ||
            limit === undefined ||
            Number(limit) <= 0
        ) {
            return null;
        }

        return Math.min(
            100,
            Math.round(
                (Number(used || 0) / Number(limit)) * 100
            )
        );
    };

    const getStatusLabel = (currentStatus) => {
        switch (currentStatus) {
            case "ACTIVE":
                return "Active";
            case "SUSPENDED":
                return "Suspended";
            case "CLOSED":
                return "Closed";
            default:
                return "Unknown";
        }
    };

    const openStatusModal = () => {
        if (!organization || updatingStatus) return;

        if (status === "CLOSED") {
            setError(
                "Closed organizations cannot be activated or suspended."
            );
            return;
        }

        if (status === "UNKNOWN") {
            setError(
                "The organization status is unavailable. Refresh and try again."
            );
            return;
        }

        setError("");
        setShowStatusModal(true);
    };

    const closeStatusModal = () => {
        if (updatingStatus) return;
        setShowStatusModal(false);
    };

    const handleStatusChange = async () => {
        if (!organization || updatingStatus) return;

        const currentStatus =
            getOrganizationStatus(organization);

        if (
            currentStatus !== "ACTIVE" &&
            currentStatus !== "SUSPENDED"
        ) {
            setError(
                "This organization's status cannot be changed."
            );
            setShowStatusModal(false);
            return;
        }

        const isActivating =
            currentStatus === "SUSPENDED";

        setUpdatingStatus(true);
        setError("");

        try {
            const response = isActivating
                ? await activateOrganization(organization.id)
                : await deactivateOrganization(organization.id);

            if (
                !response ||
                response.success === false
            ) {
                throw new Error(
                    response?.message ||
                        "Failed to update organization status."
                );
            }

            const returnedStatus = String(
                response?.data?.status || ""
            ).toUpperCase();

            const nextStatus = [
                "ACTIVE",
                "SUSPENDED",
                "CLOSED",
            ].includes(returnedStatus)
                ? returnedStatus
                : isActivating
                  ? "ACTIVE"
                  : "SUSPENDED";

            setOrganization((current) => {
                if (!current) return current;

                return normalizeOrganization({
                    ...current,
                    ...(response?.data &&
                    typeof response.data === "object"
                        ? response.data
                        : {}),
                    status: nextStatus,
                    active: nextStatus === "ACTIVE",
                });
            });

            setShowStatusModal(false);

            // Refresh overview after status change.
            await fetchOrganization(true);
        } catch (err) {
            console.error(
                "Error updating organization status:",
                err
            );

            setError(
                getErrorMessage(
                    err,
                    "Failed to update organization status."
                )
            );
        } finally {
            setUpdatingStatus(false);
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

    if (!organization) {
        return (
            <div className="organization-details-page">
                <div className="organization-details-header">
                    <button
                        type="button"
                        className="details-back-button"
                        onClick={() =>
                            navigate("/admin/organizations")
                        }
                    >
                        <ArrowLeft size={18} />
                        Back to Organizations
                    </button>
                </div>

                <div className="details-error-card">
                    <XCircle size={48} />
                    <h2>Unable to Load Organization</h2>
                    <p>
                        {error ||
                            "Organization details could not be loaded."}
                    </p>

                    <div className="details-error-actions">
                        <button
                            type="button"
                            className="details-secondary-button"
                            onClick={() => fetchOrganization()}
                        >
                            <RefreshCw size={17} />
                            Retry
                        </button>

                        <button
                            type="button"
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

    const canChangeStatus =
        status === "ACTIVE" || status === "SUSPENDED";

    const isActive = status === "ACTIVE";

    return (
        <div className="organization-details-page">
            {/* Header */}
            <div className="organization-details-header">
                <div className="details-header-left">
                    <button
                        type="button"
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
                            <h1>
                                {organization.name ||
                                    "Unnamed Organization"}
                            </h1>
                            <p>Organization Details</p>
                        </div>
                    </div>
                </div>

                <div className="details-header-actions">
                    <button
                        type="button"
                        className="details-secondary-button"
                        onClick={() => fetchOrganization(true)}
                        disabled={refreshing || updatingStatus}
                    >
                        <RefreshCw
                            size={17}
                            className={
                                refreshing ? "details-spin" : ""
                            }
                        />
                        Refresh
                    </button>

                    <button
                        type="button"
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

            {/* Inline error */}
            {error && (
                <div
                    className="details-inline-error"
                    role="alert"
                >
                    <XCircle size={18} />
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => setError("")}
                        aria-label="Dismiss error"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* Main content */}
            <div className="organization-details-grid">
                {/* Organization overview */}
                <div className="details-card details-overview-card">
                    <div className="details-card-header">
                        <div>
                            <span className="details-section-label">
                                ORGANIZATION
                            </span>
                            <h2>Overview</h2>
                        </div>

                        <div
                            className={`details-status ${status.toLowerCase()}`}
                        >
                            {status === "ACTIVE" ? (
                                <CheckCircle2 size={16} />
                            ) : (
                                <XCircle size={16} />
                            )}

                            {getStatusLabel(status)}
                        </div>
                    </div>

                    <div className="details-identity">
                        <div className="details-large-icon">
                            <Building2 size={34} />
                        </div>

                        <div>
                            <h3>
                                {organization.name ||
                                    "Unnamed Organization"}
                            </h3>
                            <p>
                                {organization.slug || "No slug"}
                            </p>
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

                {/* Organization information */}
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
                            <strong>
                                #{organization.id ?? id}
                            </strong>
                        </div>

                        <div className="details-info-item">
                            <span>Organization Name</span>
                            <strong>
                                {organization.name || "—"}
                            </strong>
                        </div>

                        <div className="details-info-item">
                            <span>Slug</span>
                            <strong>
                                {organization.slug || "—"}
                            </strong>
                        </div>

                        <div className="details-info-item">
                            <span>Status</span>
                            <strong>
                                {getStatusLabel(status)}
                            </strong>
                        </div>

                        <div className="details-info-item">
                            <span>Owner</span>
                            <strong>
                                {organization.ownerName || "—"}
                            </strong>
                        </div>

                        <div className="details-info-item">
                            <span>Owner Email</span>
                            <strong>
                                {organization.ownerEmail || "—"}
                            </strong>
                        </div>
                    </div>
                </div>

                {/* Organization usage */}
                <div className="details-card details-full-card">
                    <div className="details-card-header">
                        <div>
                            <span className="details-section-label">
                                USAGE
                            </span>
                            <h2>Organization Usage</h2>
                        </div>

                        <Gauge size={22} />
                    </div>

                    {overviewError ? (
                        <div
                            className="organization-overview-error"
                            role="status"
                        >
                            <span>{overviewError}</span>

                            <button
                                type="button"
                                className="details-secondary-button"
                                onClick={() =>
                                    fetchOrganization(true)
                                }
                                disabled={refreshing}
                            >
                                Retry Overview
                            </button>
                        </div>
                    ) : overview ? (
                        <div className="organization-usage-grid">
                            {[
                                {
                                    label: "Total Users",
                                    value: overview.totalUsers,
                                    icon: Users,
                                },
                                {
                                    label: "Active Users",
                                    value: overview.activeUsers,
                                    icon: UserRound,
                                },
                                {
                                    label: "Managed Properties",
                                    value: overview.totalProperties,
                                    icon: Home,
                                },
                                {
                                    label: "Managed Units",
                                    value: overview.managedUnits,
                                    icon: DoorOpen,
                                },
                                {
                                    label: "Tenants",
                                    value: overview.totalTenants,
                                    icon: UserRound,
                                },
                            ].map((item) => {
                                const Icon = item.icon;

                                return (
                                    <div
                                        className="organization-usage-stat"
                                        key={item.label}
                                    >
                                        <div className="organization-usage-icon">
                                            <Icon size={19} />
                                        </div>

                                        <div>
                                            <span>{item.label}</span>
                                            <strong>
                                                {Number(
                                                    item.value ?? 0
                                                ).toLocaleString("en-IN")}
                                            </strong>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="organization-overview-muted">
                            Loading organization usage...
                        </p>
                    )}
                </div>

                {/* Subscription and plan limits */}
                <div className="details-card details-full-card">
                    <div className="details-card-header">
                        <div>
                            <span className="details-section-label">
                                BILLING
                            </span>
                            <h2>
                                Subscription &amp; Plan Limits
                            </h2>
                        </div>

                        <CreditCard size={22} />
                    </div>

                    {overviewError ? (
                        <p className="organization-overview-muted">
                            Subscription information is unavailable
                            because the organization overview could not
                            be loaded.
                        </p>
                    ) : overview?.subscriptionAssigned ? (
                        <>
                            <div className="subscription-summary-grid">
                                {[
                                    [
                                        "Plan",
                                        overview.planName || "—",
                                    ],
                                    [
                                        "Subscription Status",
                                        overview.subscriptionStatus || "—",
                                    ],
                                    [
                                        "Price",
                                        formatCurrency(
                                            overview.subscriptionPrice
                                        ),
                                    ],
                                    [
                                        "Billing Cycle",
                                        overview.billingCycle || "—",
                                    ],
                                    [
                                        "Start Date",
                                        formatDateOnly(
                                            overview.subscriptionStartDate
                                        ),
                                    ],
                                    [
                                        "End Date",
                                        formatDateOnly(
                                            overview.subscriptionEndDate
                                        ),
                                    ],
                                    [
                                        "Next Renewal",
                                        formatDateOnly(
                                            overview.renewalDate
                                        ),
                                    ],
                                    [
                                        "Auto Renewal",
                                        overview.autoRenew == null
                                            ? "—"
                                            : overview.autoRenew
                                              ? "Enabled"
                                              : "Disabled",
                                    ],
                                ].map(([label, value]) => (
                                    <div
                                        className="subscription-summary-item"
                                        key={label}
                                    >
                                        <span>{label}</span>
                                        <strong>{value}</strong>
                                    </div>
                                ))}
                            </div>

                            <h3 className="plan-usage-heading">
                                Plan Usage
                            </h3>

                            <div className="plan-limits-grid">
                                {[
                                    {
                                        label: "Properties",
                                        used: overview.totalProperties,
                                        limit: overview.maxProperties,
                                    },
                                    {
                                        label: "Units",
                                        used: overview.managedUnits,
                                        limit: overview.maxUnits,
                                    },
                                    {
                                        label: "Tenants",
                                        used: overview.totalTenants,
                                        limit: overview.maxTenants,
                                    },
                                    {
                                        label: "Users",
                                        used: overview.totalUsers,
                                        limit: overview.maxUsers,
                                    },
                                ].map((item) => {
                                    const percent =
                                        getUsagePercent(
                                            item.used,
                                            item.limit
                                        );

                                    return (
                                        <div
                                            className="plan-limit-item"
                                            key={item.label}
                                        >
                                            <div className="plan-limit-label">
                                                <span>
                                                    {item.label}
                                                </span>

                                                <strong>
                                                    {Number(
                                                        item.used || 0
                                                    )}{" "}
                                                    /{" "}
                                                    {getLimitLabel(
                                                        item.limit
                                                    )}
                                                </strong>
                                            </div>

                                            {percent !== null ? (
                                                <div className="plan-limit-track">
                                                    <div
                                                        className={`plan-limit-fill ${
                                                            percent >= 90
                                                                ? "near-limit"
                                                                : ""
                                                        }`}
                                                        style={{
                                                            width: `${percent}%`,
                                                        }}
                                                    />
                                                </div>
                                            ) : (
                                                <div className="plan-limit-unavailable">
                                                    Usage limit not configured
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    ) : overview ? (
                        <div className="organization-overview-muted">
                            No subscription is currently assigned to
                            this organization.
                        </div>
                    ) : (
                        <div className="organization-overview-muted">
                            Loading subscription information...
                        </div>
                    )}
                </div>
<OrganizationPurchaseHistory
    organizationId={id}
    organizationName={organization.name}
/>
                {/* Timeline */}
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

                {/* Management actions */}
                <div className="details-card details-actions-card">
                    <div>
                        <span className="details-section-label">
                            MANAGEMENT
                        </span>

                        <h2>Organization Actions</h2>

                        <p>
                            Manage organization information or change
                            its status. Closed organizations cannot
                            be reactivated from this screen.
                        </p>
                    </div>

                    {canChangeStatus ? (
                        <button
                            type="button"
                            className={
                                isActive
                                    ? "deactivate-organization-button"
                                    : "activate-organization-button"
                            }
                            onClick={openStatusModal}
                            disabled={updatingStatus}
                        >
                            {isActive ? (
                                <XCircle size={17} />
                            ) : (
                                <CheckCircle2 size={17} />
                            )}

                            {isActive
                                ? "Deactivate Organization"
                                : "Activate Organization"}
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="deactivate-organization-button"
                            disabled
                            title={
                                status === "CLOSED"
                                    ? "Closed organizations cannot be reactivated"
                                    : "Organization status is unavailable"
                            }
                        >
                            {status === "CLOSED"
                                ? "Organization Closed"
                                : "Status Unavailable"}
                        </button>
                    )}
                </div>
            </div>

            {/* Activate/deactivate confirmation modal */}
            {showStatusModal && (
                <div
                    className="organization-details-modal-overlay"
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget
                        ) {
                            closeStatusModal();
                        }
                    }}
                >
                    <div
                        className="organization-details-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="organization-status-modal-title"
                    >
                        <div className="modal-icon">
                            {isActive ? (
                                <XCircle size={28} />
                            ) : (
                                <CheckCircle2 size={28} />
                            )}
                        </div>

                        <h2 id="organization-status-modal-title">
                            {isActive
                                ? "Deactivate Organization?"
                                : "Activate Organization?"}
                        </h2>

                        <p>
                            Are you sure you want to{" "}
                            {isActive
                                ? "deactivate"
                                : "activate"}{" "}
                            <strong>{organization.name}</strong>?
                        </p>

                        {isActive && (
                            <p className="modal-warning">
                                This organization will become
                                suspended. You can activate it again
                                later.
                            </p>
                        )}

                        {!isActive && (
                            <p className="modal-warning">
                                This organization will become active
                                again.
                            </p>
                        )}

                        <div className="modal-actions">
                            <button
                                type="button"
                                className="cancel-button"
                                onClick={closeStatusModal}
                                disabled={updatingStatus}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className={
                                    isActive
                                        ? "confirm-disable-button"
                                        : "confirm-enable-button"
                                }
                                onClick={handleStatusChange}
                                disabled={updatingStatus}
                            >
                                {updatingStatus ? (
                                    <>
                                        <Loader2
                                            size={16}
                                            className="details-spin"
                                        />
                                        Updating...
                                    </>
                                ) : isActive ? (
                                    "Deactivate"
                                ) : (
                                    "Activate"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrganizationDetails;
