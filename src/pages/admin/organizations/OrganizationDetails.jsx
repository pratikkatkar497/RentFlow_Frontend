
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
    X,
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

const VALID_STATUSES = ["ACTIVE", "SUSPENDED", "CLOSED"];

const unwrapResponse = (response) => {
    if (!response || response.success === false) {
        throw new Error(response?.message || "The server returned an unsuccessful response.");
    }

    let data = response.data ?? response;

    if (data && !Array.isArray(data) && data.data !== undefined) {
        data = data.data;
    }

    return data;
};

const getOrganizationStatus = (organization) => {
    const status = String(organization?.status || "").toUpperCase();

    if (VALID_STATUSES.includes(status)) return status;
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

    if (status === 401) return "Your session has expired. Please log in again.";
    if (status === 403) return "You do not have permission to perform this action.";
    if (status === 404) return "Organization not found.";

    return (
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        fallback
    );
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

const formatDateOnly = (value) => {
    if (!value) return "—";

    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(value))
        ? new Date(`${value}T00:00:00`)
        : new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatCurrency = (amount) => {
    if (amount === null || amount === undefined || amount === "") return "—";

    const value = Number(amount);
    if (!Number.isFinite(value)) return "—";

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(value);
};

const formatNumber = (value) => {
    const number = Number(value ?? 0);
    return Number.isFinite(number) ? number.toLocaleString("en-IN") : "0";
};

const getLimitLabel = (limit) => {
    if (limit === null || limit === undefined || limit === "") {
        return "Not configured";
    }

    if (Number(limit) < 0) return "Unlimited";

    return formatNumber(limit);
};

const getUsagePercent = (used, limit) => {
    if (
        limit === null ||
        limit === undefined ||
        limit === "" ||
        Number(limit) <= 0
    ) {
        return null;
    }

    const percentage = (Number(used || 0) / Number(limit)) * 100;

    if (!Number.isFinite(percentage)) return 0;

    return Math.min(100, Math.max(0, Math.round(percentage)));
};

const getStatusLabel = (status) => {
    switch (status) {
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

const getUsageItems = (overview) => [
    {
        label: "Total Users",
        value: overview?.totalUsers,
        icon: Users,
    },
    {
        label: "Active Users",
        value: overview?.activeUsers,
        icon: UserRound,
    },
    {
        label: "Managed Properties",
        value: overview?.totalProperties,
        icon: Home,
    },
    {
        label: "Managed Units",
        value: overview?.managedUnits,
        icon: DoorOpen,
    },
    {
        label: "Tenants",
        value: overview?.totalTenants,
        icon: UserRound,
    },
];

const getPlanUsageItems = (overview) => [
    {
        label: "Properties",
        used: overview?.totalProperties,
        limit: overview?.maxProperties,
    },
    {
        label: "Units",
        used: overview?.managedUnits,
        limit: overview?.maxUnits,
    },
    {
        label: "Tenants",
        used: overview?.totalTenants,
        limit: overview?.maxTenants,
    },
    {
        label: "Users",
        used: overview?.totalUsers,
        limit: overview?.maxUsers,
    },
];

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

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);
    const statusActionRef = useRef(false);

    const fetchOrganization = useCallback(async (isRefresh = false) => {
        const requestId = ++requestIdRef.current;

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

        const isCurrentRequest = () =>
            mountedRef.current && requestId === requestIdRef.current;

        try {
            const [organizationResult, overviewResult] =
                await Promise.allSettled([
                    getOrganizationById(id),
                    getOrganizationOverview(id),
                ]);

            if (!isCurrentRequest()) return;

            if (organizationResult.status === "rejected") {
                throw organizationResult.reason;
            }

            const organizationData = unwrapResponse(organizationResult.value);

            if (!organizationData || typeof organizationData !== "object") {
                throw new Error("Organization details were not returned by the server.");
            }

            setOrganization(normalizeOrganization(organizationData));

            if (overviewResult.status === "fulfilled") {
                try {
                    const overviewData = unwrapResponse(overviewResult.value);

                    if (!overviewData || typeof overviewData !== "object") {
                        throw new Error("Organization overview data is unavailable.");
                    }

                    setOverview(overviewData);
                    setOverviewError("");
                } catch (overviewParseError) {
                    setOverview(null);
                    setOverviewError(
                        overviewParseError.message ||
                            "Organization overview could not be loaded."
                    );
                }
            } else {
                setOverview(null);
                setOverviewError(
                    getErrorMessage(
                        overviewResult.reason,
                        "Organization overview could not be loaded."
                    )
                );
            }
        } catch (fetchError) {
            if (!isCurrentRequest()) return;

            console.error("Error fetching organization:", fetchError);
            setError(
                getErrorMessage(
                    fetchError,
                    "Unable to load organization details."
                )
            );
        } finally {
            if (isCurrentRequest()) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [id]);

    useEffect(() => {
        mountedRef.current = true;
        fetchOrganization();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [fetchOrganization]);

    const status = useMemo(
        () => getOrganizationStatus(organization),
        [organization]
    );

    const isActive = status === "ACTIVE";
    const canChangeStatus = status === "ACTIVE" || status === "SUSPENDED";

    const openStatusModal = () => {
        if (!organization || updatingStatus) return;

        if (status === "CLOSED") {
            setError("Closed organizations cannot be activated or suspended.");
            return;
        }

        if (!canChangeStatus) {
            setError("Organization status is unavailable. Refresh and try again.");
            return;
        }

        setError("");
        setShowStatusModal(true);
    };

    const closeStatusModal = () => {
        if (!updatingStatus) setShowStatusModal(false);
    };

    const handleStatusChange = async () => {
        if (!organization || statusActionRef.current || updatingStatus) return;

        const currentStatus = getOrganizationStatus(organization);

        if (!["ACTIVE", "SUSPENDED"].includes(currentStatus)) {
            setError("This organization's status cannot be changed.");
            setShowStatusModal(false);
            return;
        }

        const isActivating = currentStatus === "SUSPENDED";
        statusActionRef.current = true;
        setUpdatingStatus(true);
        setError("");

        try {
            const response = isActivating
                ? await activateOrganization(organization.id ?? id)
                : await deactivateOrganization(organization.id ?? id);

            const responseData = unwrapResponse(response);
            const returnedStatus = String(
                responseData?.status || ""
            ).toUpperCase();

            const nextStatus = VALID_STATUSES.includes(returnedStatus)
                ? returnedStatus
                : isActivating
                  ? "ACTIVE"
                  : "SUSPENDED";

            if (!mountedRef.current) return;

            setOrganization((current) =>
                current
                    ? normalizeOrganization({
                          ...current,
                          ...(responseData && typeof responseData === "object"
                              ? responseData
                              : {}),
                          status: nextStatus,
                          active: nextStatus === "ACTIVE",
                      })
                    : current
            );

            setShowStatusModal(false);

            // Reload the organization and overview after the status change.
            await fetchOrganization(true);
        } catch (statusError) {
            if (!mountedRef.current) return;

            console.error("Error updating organization status:", statusError);
            setError(
                getErrorMessage(
                    statusError,
                    "Failed to update organization status."
                )
            );
        } finally {
            statusActionRef.current = false;

            if (mountedRef.current) {
                setUpdatingStatus(false);
            }
        }
    };

    const usageItems = useMemo(
        () => getUsageItems(overview),
        [overview]
    );

    const planUsageItems = useMemo(
        () => getPlanUsageItems(overview),
        [overview]
    );

    if (loading) {
        return (
            <main className="organization-details-page">
                <div className="organization-details-header">
                    <div className="details-header-left">
                        <div className="details-skeleton details-skeleton-small" />
                        <div className="details-skeleton details-skeleton-title" />
                    </div>
                </div>

                <div className="organization-details-grid">
                    <section className="details-card">
                        <div className="details-skeleton details-skeleton-large" />
                        <div className="details-skeleton details-skeleton-line" />
                        <div className="details-skeleton details-skeleton-line" />
                    </section>
                    <section className="details-card">
                        <div className="details-skeleton details-skeleton-medium" />
                        <div className="details-skeleton details-skeleton-line" />
                        <div className="details-skeleton details-skeleton-line" />
                    </section>
                </div>
            </main>
        );
    }

    if (!organization) {
        return (
            <main className="organization-details-page">
                <button
                    type="button"
                    className="details-back-button"
                    onClick={() => navigate("/admin/organizations")}
                >
                    <ArrowLeft size={18} />
                    Back to Organizations
                </button>

                <section className="details-error-card" role="alert">
                    <div className="details-error-icon">
                        <XCircle size={30} />
                    </div>
                    <h2>Unable to Load Organization</h2>
                    <p>{error || "Organization details could not be loaded."}</p>

                    <div className="details-error-actions">
                        <button
                            type="button"
                            className="details-secondary-button"
                            onClick={() => fetchOrganization()}
                        >
                            <RefreshCw size={16} />
                            Retry
                        </button>
                        <button
                            type="button"
                            className="details-primary-button"
                            onClick={() => navigate("/admin/organizations")}
                        >
                            Back to Organizations
                        </button>
                    </div>
                </section>
            </main>
        );
    }

    return (
        <main className="organization-details-page">
            <header className="organization-details-header">
                <div className="details-header-left">
                    <button
                        type="button"
                        className="details-back-button"
                        onClick={() => navigate("/admin/organizations")}
                    >
                        <ArrowLeft size={17} />
                        Back to Organizations
                    </button>

                    <div className="details-title-row">
                        <div className="details-title-icon">
                            <Building2 size={25} />
                        </div>
                        <div className="details-title-copy">
                            <span className="details-eyebrow">SUPER ADMIN / ORGANIZATIONS</span>
                            <h1>{organization.name || "Unnamed Organization"}</h1>
                            <p>Organization overview, usage and subscription details</p>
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
                            size={16}
                            className={refreshing ? "details-spin" : ""}
                        />
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>

                    <button
                        type="button"
                        className="details-primary-button"
                        onClick={() => navigate(`/admin/organizations/${id}/edit`)}
                    >
                        <Edit size={16} />
                        Edit Organization
                    </button>
                </div>
            </header>

            {error && (
                <div className="details-inline-error" role="alert">
                    <XCircle size={18} />
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => setError("")}
                        aria-label="Dismiss error"
                    >
                        <X size={17} />
                    </button>
                </div>
            )}

            <div className="organization-details-grid">
                <section className="details-card details-overview-card">
                    <div className="details-card-header">
                        <div>
                            <span className="details-section-label">ORGANIZATION</span>
                            <h2>Overview</h2>
                        </div>

                        <span className={`details-status ${status.toLowerCase()}`}>
                            {status === "ACTIVE" ? (
                                <CheckCircle2 size={15} />
                            ) : (
                                <XCircle size={15} />
                            )}
                            {getStatusLabel(status)}
                        </span>
                    </div>

                    <div className="details-identity">
                        <div className="details-large-icon">
                            <Building2 size={30} />
                        </div>
                        <div className="details-identity-copy">
                            <h3>{organization.name || "Unnamed Organization"}</h3>
                            <p>{organization.slug || "No slug configured"}</p>
                        </div>
                    </div>

                    <div className="details-description">
                        <span>Description</span>
                        <p>{organization.description || "No description provided."}</p>
                    </div>
                </section>

                <section className="details-card">
                    <div className="details-card-header">
                        <div>
                            <span className="details-section-label">INFORMATION</span>
                            <h2>Organization Information</h2>
                        </div>
                        <ShieldCheck size={21} />
                    </div>

                    <div className="details-info-list">
                        <div className="details-info-item">
                            <span>Organization ID</span>
                            <strong>#{organization.id ?? id}</strong>
                        </div>
                        <div className="details-info-item">
                            <span>Organization Name</span>
                            <strong>{organization.name || "—"}</strong>
                        </div>
                        <div className="details-info-item">
                            <span>Slug</span>
                            <strong>{organization.slug || "—"}</strong>
                        </div>
                        <div className="details-info-item">
                            <span>Status</span>
                            <strong>{getStatusLabel(status)}</strong>
                        </div>
                        <div className="details-info-item">
                            <span>Owner</span>
                            <strong>{organization.ownerName || "—"}</strong>
                        </div>
                        <div className="details-info-item">
                            <span>Owner Email</span>
                            <strong className="details-break-value">
                                {organization.ownerEmail || "—"}
                            </strong>
                        </div>
                    </div>
                </section>

                <section className="details-card details-full-card">
                    <div className="details-card-header">
                        <div>
                            <span className="details-section-label">USAGE</span>
                            <h2>Organization Usage</h2>
                            <p className="details-card-subtitle">
                                Current resource usage across this organization.
                            </p>
                        </div>
                        <Gauge size={22} />
                    </div>

                    {overviewError ? (
                        <div className="organization-overview-error" role="status">
                            <div>
                                <strong>Usage overview unavailable</strong>
                                <span>{overviewError}</span>
                            </div>
                            <button
                                type="button"
                                className="details-secondary-button"
                                onClick={() => fetchOrganization(true)}
                                disabled={refreshing}
                            >
                                <RefreshCw size={15} />
                                Retry
                            </button>
                        </div>
                    ) : overview ? (
                        <div className="organization-usage-grid">
                            {usageItems.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <div className="organization-usage-stat" key={item.label}>
                                        <div className="organization-usage-icon">
                                            <Icon size={19} />
                                        </div>
                                        <div className="organization-usage-copy">
                                            <span>{item.label}</span>
                                            <strong>{formatNumber(item.value)}</strong>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="organization-overview-muted">
                            Organization usage is not available.
                        </p>
                    )}
                </section>

                <section className="details-card details-full-card">
                    <div className="details-card-header">
                        <div>
                            <span className="details-section-label">BILLING</span>
                            <h2>Subscription &amp; Plan Limits</h2>
                            <p className="details-card-subtitle">
                                Subscription status, billing dates and resource limits.
                            </p>
                        </div>
                        <CreditCard size={22} />
                    </div>

                    {overviewError ? (
                        <p className="organization-overview-muted">
                            Subscription information is unavailable because the
                            organization overview could not be loaded.
                        </p>
                    ) : overview?.subscriptionAssigned ? (
                        <>
                            <div className="subscription-summary-grid">
                                {[
                                    ["Plan", overview.planName || "—"],
                                    ["Subscription Status", overview.subscriptionStatus || "—"],
                                    ["Price", formatCurrency(overview.subscriptionPrice)],
                                    ["Billing Cycle", overview.billingCycle || "—"],
                                    ["Start Date", formatDateOnly(overview.subscriptionStartDate)],
                                    ["End Date", formatDateOnly(overview.subscriptionEndDate)],
                                    ["Next Renewal", formatDateOnly(overview.renewalDate)],
                                    [
                                        "Auto Renewal",
                                        overview.autoRenew == null
                                            ? "—"
                                            : overview.autoRenew
                                              ? "Enabled"
                                              : "Disabled",
                                    ],
                                ].map(([label, value]) => (
                                    <div className="subscription-summary-item" key={label}>
                                        <span>{label}</span>
                                        <strong>{value}</strong>
                                    </div>
                                ))}
                            </div>

                            <h3 className="plan-usage-heading">Plan Usage</h3>

                            <div className="plan-limits-grid">
                                {planUsageItems.map((item) => {
                                    const percent = getUsagePercent(
                                        item.used,
                                        item.limit
                                    );

                                    return (
                                        <div className="plan-limit-item" key={item.label}>
                                            <div className="plan-limit-label">
                                                <span>{item.label}</span>
                                                <strong>
                                                    {formatNumber(item.used)} / {getLimitLabel(item.limit)}
                                                </strong>
                                            </div>

                                            {percent !== null ? (
                                                <div
                                                    className="plan-limit-track"
                                                    role="progressbar"
                                                    aria-label={`${item.label} usage`}
                                                    aria-valuemin={0}
                                                    aria-valuemax={100}
                                                    aria-valuenow={percent}
                                                >
                                                    <div
                                                        className={`plan-limit-fill ${
                                                            percent >= 90 ? "near-limit" : ""
                                                        }`}
                                                        style={{ width: `${percent}%` }}
                                                    />
                                                </div>
                                            ) : (
                                                <div className="plan-limit-unavailable">
                                                    {Number(item.limit) < 0
                                                        ? "Unlimited usage"
                                                        : "Usage limit not configured"}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    ) : overview ? (
                        <div className="organization-overview-muted">
                            No subscription is currently assigned to this organization.
                        </div>
                    ) : (
                        <p className="organization-overview-muted">
                            Subscription information is not available.
                        </p>
                    )}
                </section>

                <OrganizationPurchaseHistory
                    organizationId={id}
                    organizationName={organization.name}
                />

                <section className="details-card details-full-card">
                    <div className="details-card-header">
                        <div>
                            <span className="details-section-label">ACTIVITY</span>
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
                                <strong>{formatDate(organization.createdAt)}</strong>
                            </div>
                        </div>

                        <div className="details-timeline-item">
                            <div className="timeline-icon">
                                <RefreshCw size={18} />
                            </div>
                            <div>
                                <span>Last Updated</span>
                                <strong>{formatDate(organization.updatedAt)}</strong>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="details-card details-actions-card">
                    <div className="details-actions-copy">
                        <span className="details-section-label">MANAGEMENT</span>
                        <h2>Organization Actions</h2>
                        <p>
                            Manage organization information or change its status.
                            Closed organizations cannot be reactivated from this screen.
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
                                <XCircle size={16} />
                            ) : (
                                <CheckCircle2 size={16} />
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
                </section>
            </div>

            {showStatusModal && (
                <div
                    className="organization-details-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeStatusModal();
                        }
                    }}
                >
                    <section
                        className="organization-details-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="organization-status-modal-title"
                    >
                        <div className={`details-modal-icon ${isActive ? "warning" : "success"}`}>
                            {isActive ? (
                                <XCircle size={25} />
                            ) : (
                                <CheckCircle2 size={25} />
                            )}
                        </div>

                        <h2 id="organization-status-modal-title">
                            {isActive
                                ? "Deactivate Organization?"
                                : "Activate Organization?"}
                        </h2>

                        <p>
                            Are you sure you want to{" "}
                            {isActive ? "deactivate" : "activate"}{" "}
                            <strong>{organization.name}</strong>?
                        </p>

                        <p className="details-modal-note">
                            {isActive
                                ? "This organization will become suspended. You can activate it again later."
                                : "This organization will become active again."}
                        </p>

                        <div className="details-modal-actions">
                            <button
                                type="button"
                                className="details-secondary-button"
                                onClick={closeStatusModal}
                                disabled={updatingStatus}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className={
                                    isActive
                                        ? "details-modal-danger"
                                        : "details-modal-confirm"
                                }
                                onClick={handleStatusChange}
                                disabled={updatingStatus}
                            >
                                {updatingStatus ? (
                                    <>
                                        <Loader2 size={16} className="details-spin" />
                                        Updating...
                                    </>
                                ) : isActive ? (
                                    "Deactivate"
                                ) : (
                                    "Activate"
                                )}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
};

export default OrganizationDetails;
