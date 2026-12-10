
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    getMaintenanceById,
    startMaintenance,
    resolveMaintenance,
    closeMaintenance,
} from "../../../services/maintenanceService";

import "./MaintenanceDetails.css";

const ACTIONS = {
    START: {
        title: "Start Maintenance?",
        message: "Are you sure you want to start this maintenance request?",
        button: "Start Maintenance",
        loading: "Starting...",
    },
    RESOLVE: {
        title: "Resolve Maintenance?",
        message: "Are you sure this maintenance request has been resolved?",
        button: "Mark as Resolved",
        loading: "Resolving...",
    },
    CLOSE: {
        title: "Close Maintenance?",
        message: "Are you sure you want to close this maintenance request?",
        button: "Close Request",
        loading: "Closing...",
    },
};

const getResponseData = (response) =>
    response?.data?.data ?? response?.data ?? response;

const getErrorMessage = (err, fallback) => {
    if (err?.response?.status === 401) {
        return "Your session has expired. Please log in again.";
    }

    if (err?.response?.status === 403) {
        return "You do not have permission to view or update this request.";
    }

    return err?.response?.data?.message || fallback;
};

const formatStatus = (status) => {
    if (!status) return "Unknown";

    return status
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatCurrency = (amount) => {
    if (amount === null || amount === undefined || amount === "") {
        return "—";
    }

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount)) {
        return "—";
    }

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(numericAmount);
};

const getStatusClass = (status) => {
    switch (status) {
        case "OPEN":
            return "status-open";
        case "IN_PROGRESS":
            return "status-progress";
        case "RESOLVED":
            return "status-resolved";
        case "CLOSED":
            return "status-closed";
        default:
            return "";
    }
};

const getPriorityClass = (priority) => {
    switch (priority) {
        case "LOW":
            return "priority-low";
        case "MEDIUM":
            return "priority-medium";
        case "HIGH":
            return "priority-high";
        case "URGENT":
            return "priority-urgent";
        default:
            return "";
    }
};

const DetailRow = ({ label, children }) => (
    <div className="detail-row">
        <span className="detail-label">{label}</span>
        <span className="detail-value">{children ?? "—"}</span>
    </div>
);

const MaintenanceDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [maintenance, setMaintenance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState("");
    const [refreshError, setRefreshError] = useState("");

    const [showConfirm, setShowConfirm] = useState(false);
    const [pendingAction, setPendingAction] = useState(null);

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);
    const actionLockRef = useRef(false);

    const loadMaintenance = useCallback(async (options = {}) => {
        const { initial = false } = options;
        const requestId = ++requestIdRef.current;

        if (initial || !maintenance) {
            setLoading(true);
            setError("");
        } else {
            setRefreshing(true);
            setRefreshError("");
        }

        try {
            const response = await getMaintenanceById(id);
            const data = getResponseData(response);

            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            if (!data || typeof data !== "object" || Array.isArray(data)) {
                setMaintenance(null);
                setError("Maintenance request details were not found.");
                return;
            }

            setMaintenance(data);
            setError("");
            setRefreshError("");
        } catch (err) {
            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            console.error("Failed to load maintenance:", err);

            const message = getErrorMessage(
                err,
                "Failed to load maintenance request. Please try again."
            );

            if (maintenance) {
                setRefreshError(message);
            } else {
                setError(message);
            }
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [id, maintenance]);

    useEffect(() => {
        mountedRef.current = true;
        loadMaintenance({ initial: true });

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [id]);

    const openConfirmation = (action) => {
        if (actionLockRef.current || !ACTIONS[action]) return;

        setPendingAction(action);
        setShowConfirm(true);
    };

    const closeConfirmation = () => {
        if (actionLockRef.current) return;

        setShowConfirm(false);
        setPendingAction(null);
    };

    const executeAction = async () => {
        if (
            !pendingAction ||
            !maintenance ||
            actionLockRef.current
        ) {
            return;
        }

        actionLockRef.current = true;
        setActionLoading(true);
        setError("");
        setRefreshError("");

        try {
            switch (pendingAction) {
                case "START":
                    await startMaintenance(maintenance.id);
                    break;

                case "RESOLVE":
                    await resolveMaintenance(maintenance.id);
                    break;

                case "CLOSE":
                    await closeMaintenance(maintenance.id);
                    break;

                default:
                    return;
            }

            if (!mountedRef.current) return;

            setShowConfirm(false);
            setPendingAction(null);

            // Status endpoints return a message; reload to get the latest status.
            await loadMaintenance();
        } catch (err) {
            console.error("Maintenance action failed:", err);

            if (mountedRef.current) {
                setError(
                    getErrorMessage(
                        err,
                        "Failed to update maintenance status. Please try again."
                    )
                );
            }
        } finally {
            actionLockRef.current = false;

            if (mountedRef.current) {
                setActionLoading(false);
            }
        }
    };

    const getAvailableAction = () => {
        switch (maintenance?.status) {
            case "OPEN":
                return "START";
            case "IN_PROGRESS":
                return "RESOLVE";
            case "RESOLVED":
                return "CLOSE";
            default:
                return null;
        }
    };

    const renderStatusBadge = (large = false) => (
        <span
            className={`${large ? "status-badge-large" : "status-badge"} ${getStatusClass(
                maintenance.status
            )}`}
        >
            {formatStatus(maintenance.status)}
        </span>
    );

    const renderPriorityBadge = (large = false) => (
        <span
            className={`${large ? "priority-badge-large" : "priority-badge"} ${getPriorityClass(
                maintenance.priority
            )}`}
        >
            {maintenance.priority || "—"}
        </span>
    );

    const availableAction = getAvailableAction();
    const confirmation = pendingAction ? ACTIONS[pendingAction] : null;

    if (loading) {
        return (
            <main className="maintenance-details-page">
                <section className="maintenance-details-loading" aria-live="polite">
                    <span className="maintenance-spinner" />
                    <strong>Loading maintenance details</strong>
                    <p>Please wait while we fetch this request.</p>
                </section>
            </main>
        );
    }

    if (error && !maintenance) {
        return (
            <main className="maintenance-details-page">
                <header className="maintenance-details-header">
                    <button
                        type="button"
                        className="maintenance-back-btn"
                        onClick={() => navigate("/maintenance")}
                    >
                        <span aria-hidden="true">←</span>
                        Back to Maintenance
                    </button>
                </header>

                <section className="maintenance-details-error">
                    <div className="error-icon" aria-hidden="true">!</div>
                    <h2>Unable to Load Request</h2>
                    <p>{error}</p>

                    <div className="error-actions">
                        <button
                            type="button"
                            className="retry-btn"
                            onClick={() => loadMaintenance({ initial: true })}
                        >
                            Try Again
                        </button>

                        <button
                            type="button"
                            className="secondary-btn"
                            onClick={() => navigate("/maintenance")}
                        >
                            Back to Maintenance
                        </button>
                    </div>
                </section>
            </main>
        );
    }

    if (!maintenance) {
        return (
            <main className="maintenance-details-page">
                <section className="maintenance-details-error">
                    <div className="error-icon" aria-hidden="true">!</div>
                    <h2>Maintenance Request Not Found</h2>
                    <p>
                        This maintenance request does not exist or is no
                        longer available.
                    </p>

                    <button
                        type="button"
                        className="secondary-btn"
                        onClick={() => navigate("/maintenance")}
                    >
                        Back to Maintenance
                    </button>
                </section>
            </main>
        );
    }

    return (
        <main className="maintenance-details-page">
            <header className="maintenance-details-header">
                <button
                    type="button"
                    className="maintenance-back-btn"
                    onClick={() => navigate("/maintenance")}
                >
                    <span aria-hidden="true">←</span>
                    Back to Maintenance
                </button>

                <div className="header-actions">
                    <button
                        type="button"
                        className="maintenance-refresh-details-btn"
                        onClick={() => loadMaintenance()}
                        disabled={refreshing || actionLoading}
                    >
                        <span aria-hidden="true">↻</span>
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>

                    <button
                        type="button"
                        className="edit-maintenance-btn"
                        onClick={() =>
                            navigate(`/maintenance/${maintenance.id}/edit`)
                        }
                    >
                        Edit Request
                    </button>
                </div>
            </header>

            {error && (
                <div className="maintenance-action-error" role="alert">
                    <span aria-hidden="true">!</span>
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={() => setError("")}
                        aria-label="Dismiss error"
                    >
                        ×
                    </button>
                </div>
            )}

            {refreshError && (
                <div className="maintenance-refresh-error" role="alert">
                    <p>{refreshError}</p>
                    <button
                        type="button"
                        onClick={() => loadMaintenance()}
                        disabled={refreshing}
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="maintenance-details-content">
                <section className="maintenance-title-card">
                    <div className="title-section">
                        <span className="maintenance-details-eyebrow">
                            MAINTENANCE REQUEST
                        </span>

                        <div className="request-id">
                            Request #{maintenance.id}
                        </div>

                        <h1>{maintenance.title || "Maintenance Request"}</h1>

                        <p className="reported-date">
                            Reported on{" "}
                            <strong>{formatDate(maintenance.reportedDate)}</strong>
                        </p>
                    </div>

                    <div className="title-badges">
                        {renderStatusBadge(true)}
                        {renderPriorityBadge(true)}
                    </div>
                </section>

                <section className="maintenance-action-card">
                    <div className="maintenance-action-copy">
                        <span className="maintenance-section-eyebrow">
                            WORKFLOW
                        </span>
                        <h3>Request Status</h3>
                        <p>
                            {maintenance.status === "CLOSED"
                                ? "This maintenance request has completed its workflow."
                                : "Update the request as maintenance work progresses."}
                        </p>
                    </div>

                    <div className="status-actions">
                        {availableAction && (
                            <button
                                type="button"
                                className={`action-${availableAction.toLowerCase()}-btn`}
                                onClick={() => openConfirmation(availableAction)}
                                disabled={actionLoading}
                            >
                                {availableAction === "START" && "Start Maintenance"}
                                {availableAction === "RESOLVE" && "Mark as Resolved"}
                                {availableAction === "CLOSE" && "Close Request"}
                            </button>
                        )}

                        {maintenance.status === "CLOSED" && (
                            <span className="closed-message">
                                <span aria-hidden="true">✓</span>
                                Request closed
                            </span>
                        )}
                    </div>
                </section>

                <section className="maintenance-details-grid">
                    <article className="details-card">
                        <div className="card-header">
                            <div>
                                <span className="maintenance-section-eyebrow">
                                    OVERVIEW
                                </span>
                                <h2>Request Information</h2>
                            </div>
                        </div>

                        <div className="details-list">
                            <DetailRow label="Request ID">
                                #{maintenance.id}
                            </DetailRow>
                            <DetailRow label="Category">
                                {maintenance.category || "—"}
                            </DetailRow>
                            <DetailRow label="Priority">
                                {renderPriorityBadge()}
                            </DetailRow>
                            <DetailRow label="Status">
                                {renderStatusBadge()}
                            </DetailRow>
                            <DetailRow label="Reported Date">
                                {formatDate(maintenance.reportedDate)}
                            </DetailRow>
                            <DetailRow label="Resolved Date">
                                {formatDate(maintenance.resolvedDate)}
                            </DetailRow>
                            <DetailRow label="Assigned To">
                                {maintenance.assignedTo || "—"}
                            </DetailRow>
                        </div>
                    </article>

                    <article className="details-card">
                        <div className="card-header">
                            <div>
                                <span className="maintenance-section-eyebrow">
                                    ASSOCIATED RECORDS
                                </span>
                                <h2>Property & Tenant</h2>
                            </div>
                        </div>

                        <div className="details-list">
                            <DetailRow label="Property">
                                {maintenance.propertyName || "—"}
                            </DetailRow>
                            <DetailRow label="Property ID">
                                {maintenance.propertyId ?? "—"}
                            </DetailRow>
                            <DetailRow label="Tenant">
                                {maintenance.tenantName || "—"}
                            </DetailRow>
                            <DetailRow label="Tenant ID">
                                {maintenance.tenantId ?? "—"}
                            </DetailRow>
                        </div>
                    </article>

                    <article className="details-card">
                        <div className="card-header">
                            <div>
                                <span className="maintenance-section-eyebrow">
                                    EXPENSE TRACKING
                                </span>
                                <h2>Cost Information</h2>
                            </div>
                        </div>

                        <div className="cost-grid">
                            <div className="cost-item">
                                <span className="cost-label">Estimated Cost</span>
                                <strong>
                                    {formatCurrency(maintenance.estimatedCost)}
                                </strong>
                            </div>

                            <div className="cost-item">
                                <span className="cost-label">Actual Cost</span>
                                <strong>
                                    {formatCurrency(maintenance.actualCost)}
                                </strong>
                            </div>
                        </div>
                    </article>

                    <article className="details-card full-width">
                        <div className="card-header">
                            <div>
                                <span className="maintenance-section-eyebrow">
                                    REQUEST DETAILS
                                </span>
                                <h2>Description</h2>
                            </div>
                        </div>

                        <div className="description-content">
                            {maintenance.description ? (
                                <p>{maintenance.description}</p>
                            ) : (
                                <span className="muted-text">
                                    No description provided.
                                </span>
                            )}
                        </div>
                    </article>

                    <article className="details-card full-width">
                        <div className="card-header">
                            <div>
                                <span className="maintenance-section-eyebrow">
                                    ADDITIONAL INFORMATION
                                </span>
                                <h2>Notes</h2>
                            </div>
                        </div>

                        <div className="description-content">
                            {maintenance.notes ? (
                                <p>{maintenance.notes}</p>
                            ) : (
                                <span className="muted-text">
                                    No additional notes.
                                </span>
                            )}
                        </div>
                    </article>
                </section>
            </div>

            {showConfirm && confirmation && (
                <div
                    className="maintenance-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeConfirmation();
                        }
                    }}
                >
                    <section
                        className="maintenance-confirm-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="maintenance-confirm-title"
                    >
                        <div className="confirm-icon" aria-hidden="true">?</div>

                        <span className="maintenance-confirm-eyebrow">
                            CONFIRM STATUS CHANGE
                        </span>

                        <h2 id="maintenance-confirm-title">
                            {confirmation.title}
                        </h2>

                        <p>{confirmation.message}</p>

                        <div className="maintenance-confirm-request">
                            <span>Selected request</span>
                            <strong>
                                #{maintenance.id} · {maintenance.title || "Maintenance Request"}
                            </strong>
                        </div>

                        <div className="confirm-actions">
                            <button
                                type="button"
                                className="confirm-cancel-btn"
                                onClick={closeConfirmation}
                                disabled={actionLoading}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className={`confirm-action-btn confirm-${pendingAction.toLowerCase()}`}
                                onClick={executeAction}
                                disabled={actionLoading}
                            >
                                {actionLoading
                                    ? confirmation.loading
                                    : confirmation.button}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
};

export default MaintenanceDetails;
