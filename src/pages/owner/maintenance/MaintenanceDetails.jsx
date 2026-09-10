import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    getMaintenanceById,
    startMaintenance,
    resolveMaintenance,
    closeMaintenance,
} from "../../../services/maintenanceService";

import "./MaintenanceDetails.css";

const MaintenanceDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [maintenance, setMaintenance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState("");

    const [showConfirm, setShowConfirm] = useState(false);
    const [pendingAction, setPendingAction] = useState(null);

    useEffect(() => {
        loadMaintenance();
    }, [id]);

    const loadMaintenance = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getMaintenanceById(id);

            const data =
                response?.data?.data ||
                response?.data ||
                response;

            setMaintenance(data);
        } catch (err) {
            console.error("Failed to load maintenance:", err);

            setError(
                err?.response?.data?.message ||
                "Failed to load maintenance request."
            );
        } finally {
            setLoading(false);
        }
    };

    const openConfirmation = (action) => {
        setPendingAction(action);
        setShowConfirm(true);
    };

    const closeConfirmation = () => {
        if (actionLoading) return;

        setShowConfirm(false);
        setPendingAction(null);
    };

    const executeAction = async () => {
        if (!pendingAction || !maintenance) return;

        try {
            setActionLoading(true);
            setError("");

            let response;

            if (pendingAction === "START") {
                response = await startMaintenance(maintenance.id);
            } else if (pendingAction === "RESOLVE") {
                response = await resolveMaintenance(maintenance.id);
            } else if (pendingAction === "CLOSE") {
                response = await closeMaintenance(maintenance.id);
            }

            /*
             * Status APIs return ApiResponse<String>, so reload the
             * maintenance details after successful action.
             */
            await loadMaintenance();

            setShowConfirm(false);
            setPendingAction(null);

        } catch (err) {
            console.error("Maintenance action failed:", err);

            setError(
                err?.response?.data?.message ||
                "Failed to update maintenance status."
            );
        } finally {
            setActionLoading(false);
        }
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

    const formatStatus = (status) => {
        if (!status) return "-";

        return status
            .replaceAll("_", " ")
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const formatDate = (date) => {
        if (!date) return "-";

        try {
            return new Date(date).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            });
        } catch {
            return date;
        }
    };

    const formatCurrency = (amount) => {
        if (amount === null || amount === undefined) {
            return "-";
        }

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(amount);
    };

    const getConfirmationText = () => {
        switch (pendingAction) {
            case "START":
                return {
                    title: "Start Maintenance?",
                    message:
                        "Are you sure you want to start this maintenance request?",
                    button: "Start Maintenance",
                };

            case "RESOLVE":
                return {
                    title: "Resolve Maintenance?",
                    message:
                        "Are you sure this maintenance request has been resolved?",
                    button: "Resolve",
                };

            case "CLOSE":
                return {
                    title: "Close Maintenance?",
                    message:
                        "Are you sure you want to close this maintenance request?",
                    button: "Close Request",
                };

            default:
                return {
                    title: "Confirm Action",
                    message: "Are you sure you want to continue?",
                    button: "Confirm",
                };
        }
    };

    if (loading) {
        return (
            <div className="maintenance-details-page">
                <div className="maintenance-details-loading">
                    <div className="maintenance-spinner"></div>
                    <p>Loading maintenance details...</p>
                </div>
            </div>
        );
    }

    if (error && !maintenance) {
        return (
            <div className="maintenance-details-page">
                <div className="maintenance-details-header">
                    <button
                        className="maintenance-back-btn"
                        onClick={() => navigate("/maintenance")}
                    >
                        ← Back
                    </button>
                </div>

                <div className="maintenance-details-error">
                    <div className="error-icon">!</div>

                    <h2>Unable to Load Request</h2>

                    <p>{error}</p>

                    <div className="error-actions">
                        <button
                            className="retry-btn"
                            onClick={loadMaintenance}
                        >
                            Try Again
                        </button>

                        <button
                            className="secondary-btn"
                            onClick={() => navigate("/maintenance")}
                        >
                            Back to Maintenance
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (!maintenance) {
        return (
            <div className="maintenance-details-page">
                <div className="maintenance-details-error">
                    <div className="error-icon">!</div>

                    <h2>Maintenance Request Not Found</h2>

                    <p>
                        The maintenance request you're looking for does not
                        exist or is no longer available.
                    </p>

                    <button
                        className="secondary-btn"
                        onClick={() => navigate("/maintenance")}
                    >
                        Back to Maintenance
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="maintenance-details-page">

            {/* Header */}
            <div className="maintenance-details-header">

                <button
                    className="maintenance-back-btn"
                    onClick={() => navigate("/maintenance")}
                >
                    ← Back to Maintenance
                </button>

                <div className="header-actions">

                    <button
                        className="edit-maintenance-btn"
                        onClick={() =>
                            navigate(`/maintenance/${maintenance.id}/edit`)
                        }
                    >
                        Edit Request
                    </button>

                </div>
            </div>

            {/* Error after action */}
            {error && (
                <div className="maintenance-action-error">
                    <span>!</span>
                    {error}
                </div>
            )}

            {/* Main Content */}
            <div className="maintenance-details-content">

                {/* Title Card */}
                <div className="maintenance-title-card">

                    <div className="title-section">

                        <div className="request-id">
                            Request #{maintenance.id}
                        </div>

                        <h1>
                            {maintenance.title || "Maintenance Request"}
                        </h1>

                        <p className="reported-date">
                            Reported on{" "}
                            <strong>
                                {formatDate(maintenance.reportedDate)}
                            </strong>
                        </p>

                    </div>

                    <div className="title-badges">

                        <span
                            className={`status-badge-large ${getStatusClass(
                                maintenance.status
                            )}`}
                        >
                            {formatStatus(maintenance.status)}
                        </span>

                        <span
                            className={`priority-badge-large ${getPriorityClass(
                                maintenance.priority
                            )}`}
                        >
                            {maintenance.priority || "-"}
                        </span>

                    </div>

                </div>

                {/* Status Actions */}
                <div className="maintenance-action-card">

                    <div>
                        <h3>Request Status</h3>

                        <p>
                            Update the maintenance request as work
                            progresses.
                        </p>
                    </div>

                    <div className="status-actions">

                        {maintenance.status === "OPEN" && (
                            <button
                                className="action-start-btn"
                                onClick={() =>
                                    openConfirmation("START")
                                }
                                disabled={actionLoading}
                            >
                                Start Maintenance
                            </button>
                        )}

                        {maintenance.status === "IN_PROGRESS" && (
                            <button
                                className="action-resolve-btn"
                                onClick={() =>
                                    openConfirmation("RESOLVE")
                                }
                                disabled={actionLoading}
                            >
                                Mark as Resolved
                            </button>
                        )}

                        {maintenance.status === "RESOLVED" && (
                            <button
                                className="action-close-btn"
                                onClick={() =>
                                    openConfirmation("CLOSE")
                                }
                                disabled={actionLoading}
                            >
                                Close Request
                            </button>
                        )}

                        {maintenance.status === "CLOSED" && (
                            <span className="closed-message">
                                This request has been closed.
                            </span>
                        )}

                    </div>

                </div>

                {/* Grid */}
                <div className="maintenance-details-grid">

                    {/* Request Information */}
                    <div className="details-card">

                        <div className="card-header">
                            <h2>Request Information</h2>
                        </div>

                        <div className="details-list">

                            <div className="detail-row">
                                <span className="detail-label">
                                    Category
                                </span>

                                <span className="detail-value">
                                    {maintenance.category || "-"}
                                </span>
                            </div>

                            <div className="detail-row">
                                <span className="detail-label">
                                    Priority
                                </span>

                                <span className="detail-value">
                                    <span
                                        className={`priority-badge ${getPriorityClass(
                                            maintenance.priority
                                        )}`}
                                    >
                                        {maintenance.priority || "-"}
                                    </span>
                                </span>
                            </div>

                            <div className="detail-row">
                                <span className="detail-label">
                                    Status
                                </span>

                                <span className="detail-value">
                                    <span
                                        className={`status-badge ${getStatusClass(
                                            maintenance.status
                                        )}`}
                                    >
                                        {formatStatus(
                                            maintenance.status
                                        )}
                                    </span>
                                </span>
                            </div>

                            <div className="detail-row">
                                <span className="detail-label">
                                    Reported Date
                                </span>

                                <span className="detail-value">
                                    {formatDate(
                                        maintenance.reportedDate
                                    )}
                                </span>
                            </div>

                            <div className="detail-row">
                                <span className="detail-label">
                                    Resolved Date
                                </span>

                                <span className="detail-value">
                                    {formatDate(
                                        maintenance.resolvedDate
                                    )}
                                </span>
                            </div>

                            <div className="detail-row">
                                <span className="detail-label">
                                    Assigned To
                                </span>

                                <span className="detail-value">
                                    {maintenance.assignedTo || "-"}
                                </span>
                            </div>

                        </div>

                    </div>

                    {/* Property & Tenant */}
                    <div className="details-card">

                        <div className="card-header">
                            <h2>Property & Tenant</h2>
                        </div>

                        <div className="details-list">

                            <div className="detail-row">
                                <span className="detail-label">
                                    Property
                                </span>

                                <span className="detail-value">
                                    {maintenance.propertyName || "-"}
                                </span>
                            </div>

                            <div className="detail-row">
                                <span className="detail-label">
                                    Property ID
                                </span>

                                <span className="detail-value">
                                    {maintenance.propertyId || "-"}
                                </span>
                            </div>

                            <div className="detail-row">
                                <span className="detail-label">
                                    Tenant
                                </span>

                                <span className="detail-value">
                                    {maintenance.tenantName || "-"}
                                </span>
                            </div>

                            <div className="detail-row">
                                <span className="detail-label">
                                    Tenant ID
                                </span>

                                <span className="detail-value">
                                    {maintenance.tenantId || "-"}
                                </span>
                            </div>

                        </div>

                    </div>

                    {/* Cost Information */}
                    <div className="details-card">

                        <div className="card-header">
                            <h2>Cost Information</h2>
                        </div>

                        <div className="cost-grid">

                            <div className="cost-item">

                                <span className="cost-label">
                                    Estimated Cost
                                </span>

                                <strong>
                                    {formatCurrency(
                                        maintenance.estimatedCost
                                    )}
                                </strong>

                            </div>

                            <div className="cost-item">

                                <span className="cost-label">
                                    Actual Cost
                                </span>

                                <strong>
                                    {formatCurrency(
                                        maintenance.actualCost
                                    )}
                                </strong>

                            </div>

                        </div>

                    </div>

                    {/* Description */}
                    <div className="details-card full-width">

                        <div className="card-header">
                            <h2>Description</h2>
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

                    </div>

                    {/* Notes */}
                    <div className="details-card full-width">

                        <div className="card-header">
                            <h2>Notes</h2>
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

                    </div>

                </div>

            </div>

            {/* Confirmation Modal */}
            {showConfirm && (
                <div
                    className="maintenance-modal-overlay"
                    onClick={closeConfirmation}
                >

                    <div
                        className="maintenance-confirm-modal"
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                    >

                        <div className="confirm-icon">
                            ?
                        </div>

                        <h2>
                            {getConfirmationText().title}
                        </h2>

                        <p>
                            {getConfirmationText().message}
                        </p>

                        <div className="confirm-actions">

                            <button
                                className="confirm-cancel-btn"
                                onClick={closeConfirmation}
                                disabled={actionLoading}
                            >
                                Cancel
                            </button>

                            <button
                                className={`confirm-action-btn ${
                                    pendingAction === "START"
                                        ? "confirm-start"
                                        : pendingAction === "RESOLVE"
                                        ? "confirm-resolve"
                                        : "confirm-close"
                                }`}
                                onClick={executeAction}
                                disabled={actionLoading}
                            >
                                {actionLoading
                                    ? "Processing..."
                                    : getConfirmationText().button}
                            </button>

                        </div>

                    </div>

                </div>
            )}

        </div>
    );
};

export default MaintenanceDetails;