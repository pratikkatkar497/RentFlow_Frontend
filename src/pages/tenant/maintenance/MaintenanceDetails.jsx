import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getMaintenanceById,
} from "../../../services/maintenanceService";
import "./MaintenanceDetails.css";

const STATUS_STEPS = [
    "OPEN",
    "IN_PROGRESS",
    "RESOLVED",
    "CLOSED",
];

const formatDate = (date) => {
    if (!date) return "—";

    const parts = String(date).split("-");
    if (parts.length !== 3) return date;

    return `${parts[2]}-${parts[1]}-${parts[0]}`;
};

const getStatusLabel = (status) => {
    if (!status) return "Unknown";

    return status
        .replace("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getPriorityLabel = (priority) => {
    if (!priority) return "—";

    return priority
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

const formatCurrency = (amount) => {
    if (amount === null || amount === undefined) {
        return "—";
    }

    return `₹${Number(amount).toLocaleString("en-IN")}`;
};

const MaintenanceDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [maintenance, setMaintenance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        loadMaintenance();
    }, [id]);

    const loadMaintenance = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getMaintenanceById(id);

            if (response?.data) {
                setMaintenance(response.data);
            } else if (response) {
                setMaintenance(response);
            } else {
                setError("Maintenance request not found.");
            }
        } catch (err) {
            console.error("Failed to load maintenance request:", err);

            const message =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Failed to load maintenance request.";

            setError(message);
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        navigate("/tenant/maintenance");
    };

    if (loading) {
        return (
            <div className="tenant-maintenance-details-page">
                <div className="tenant-maintenance-details-header">
                    <div className="details-skeleton title-skeleton"></div>
                    <div className="details-skeleton button-skeleton"></div>
                </div>

                <div className="details-grid">
                    <div className="details-card">
                        <div className="details-skeleton line-skeleton"></div>
                        <div className="details-skeleton large-skeleton"></div>
                        <div className="details-skeleton line-skeleton"></div>
                        <div className="details-skeleton large-skeleton"></div>
                    </div>

                    <div className="details-card">
                        <div className="details-skeleton line-skeleton"></div>
                        <div className="details-skeleton large-skeleton"></div>
                        <div className="details-skeleton line-skeleton"></div>
                        <div className="details-skeleton large-skeleton"></div>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="tenant-maintenance-details-page">
                <div className="details-error-state">
                    <div className="error-icon">!</div>

                    <h2>Unable to Load Request</h2>

                    <p>{error}</p>

                    <div className="error-actions">
                        <button
                            className="btn btn-secondary"
                            onClick={handleBack}
                        >
                            Back to Requests
                        </button>

                        <button
                            className="btn btn-primary"
                            onClick={loadMaintenance}
                        >
                            Try Again
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (!maintenance) {
        return (
            <div className="tenant-maintenance-details-page">
                <div className="details-empty-state">
                    <div className="empty-icon">?</div>

                    <h2>Request Not Found</h2>

                    <p>
                        The maintenance request you are looking for
                        does not exist or is no longer available.
                    </p>

                    <button
                        className="btn btn-primary"
                        onClick={handleBack}
                    >
                        Back to Requests
                    </button>
                </div>
            </div>
        );
    }

    const currentStatusIndex = STATUS_STEPS.indexOf(
        maintenance.status
    );

    return (
        <div className="tenant-maintenance-details-page">

            {/* Header */}
            <div className="tenant-maintenance-details-header">

                <div className="details-header-left">
                    <button
                        className="back-button"
                        onClick={handleBack}
                    >
                        ←
                    </button>

                    <div>
                        <div className="details-breadcrumb">
                            Maintenance Requests / Request #{maintenance.id}
                        </div>

                        <h1>{maintenance.title}</h1>

                        <p>
                            View the details and current progress of
                            your maintenance request.
                        </p>
                    </div>
                </div>

                <button
                    className="btn btn-secondary"
                    onClick={handleBack}
                >
                    ← Back to Requests
                </button>
            </div>

            {/* Status Banner */}
            <div className="status-banner">

                <div className="status-banner-left">
                    <span className="status-banner-label">
                        Current Status
                    </span>

                    <span
                        className={`status-badge status-${String(
                            maintenance.status
                        ).toLowerCase()}`}
                    >
                        {getStatusLabel(maintenance.status)}
                    </span>
                </div>

                <div className="request-id">
                    Request #{maintenance.id}
                </div>
            </div>

            {/* Timeline */}
            <div className="details-card timeline-card">

                <div className="card-header">
                    <div>
                        <h2>Request Progress</h2>

                        <p>
                            Track the progress of your maintenance
                            request.
                        </p>
                    </div>
                </div>

                <div className="maintenance-timeline">

                    {STATUS_STEPS.map((status, index) => {
                        const completed =
                            currentStatusIndex >= index;

                        const active =
                            maintenance.status === status;

                        return (
                            <React.Fragment key={status}>

                                <div
                                    className={`timeline-step ${
                                        completed
                                            ? "completed"
                                            : ""
                                    } ${
                                        active
                                            ? "active"
                                            : ""
                                    }`}
                                >
                                    <div className="timeline-circle">
                                        {completed ? "✓" : index + 1}
                                    </div>

                                    <div className="timeline-content">
                                        <span>
                                            {getStatusLabel(status)}
                                        </span>
                                    </div>
                                </div>

                                {index < STATUS_STEPS.length - 1 && (
                                    <div
                                        className={`timeline-line ${
                                            currentStatusIndex > index
                                                ? "completed"
                                                : ""
                                        }`}
                                    />
                                )}

                            </React.Fragment>
                        );
                    })}

                </div>
            </div>

            {/* Main Details */}
            <div className="details-grid">

                {/* Request Information */}
                <div className="details-card">

                    <div className="card-header">
                        <div>
                            <h2>Request Information</h2>
                            <p>
                                Basic information about your
                                maintenance request.
                            </p>
                        </div>
                    </div>

                    <div className="info-grid">

                        <div className="info-item">
                            <span className="info-label">
                                Request ID
                            </span>

                            <span className="info-value">
                                #{maintenance.id}
                            </span>
                        </div>

                        <div className="info-item">
                            <span className="info-label">
                                Property
                            </span>

                            <span className="info-value">
                                {maintenance.propertyName || "—"}
                            </span>
                        </div>

                        <div className="info-item">
                            <span className="info-label">
                                Category
                            </span>

                            <span className="info-value">
                                {maintenance.category || "—"}
                            </span>
                        </div>

                        <div className="info-item">
                            <span className="info-label">
                                Priority
                            </span>

                            <span
                                className={`priority-badge priority-${String(
                                    maintenance.priority
                                ).toLowerCase()}`}
                            >
                                {getPriorityLabel(
                                    maintenance.priority
                                )}
                            </span>
                        </div>

                        <div className="info-item">
                            <span className="info-label">
                                Reported Date
                            </span>

                            <span className="info-value">
                                {formatDate(
                                    maintenance.reportedDate
                                )}
                            </span>
                        </div>

                        <div className="info-item">
                            <span className="info-label">
                                Resolved Date
                            </span>

                            <span className="info-value">
                                {formatDate(
                                    maintenance.resolvedDate
                                )}
                            </span>
                        </div>

                    </div>
                </div>

                {/* Description */}
                <div className="details-card">

                    <div className="card-header">
                        <div>
                            <h2>Description</h2>
                            <p>
                                Details provided when the request
                                was submitted.
                            </p>
                        </div>
                    </div>

                    <div className="description-box">
                        {maintenance.description || "No description provided."}
                    </div>

                </div>

            </div>

            {/* Cost Information */}
            {(maintenance.estimatedCost !== null &&
                maintenance.estimatedCost !== undefined) ||
            (maintenance.actualCost !== null &&
                maintenance.actualCost !== undefined) ? (
                <div className="details-card">

                    <div className="card-header">
                        <div>
                            <h2>Cost Information</h2>
                            <p>
                                Cost information provided by the
                                property owner.
                            </p>
                        </div>
                    </div>

                    <div className="cost-grid">

                        <div className="cost-item">
                            <span className="info-label">
                                Estimated Cost
                            </span>

                            <span className="cost-value">
                                {formatCurrency(
                                    maintenance.estimatedCost
                                )}
                            </span>
                        </div>

                        <div className="cost-item">
                            <span className="info-label">
                                Actual Cost
                            </span>

                            <span className="cost-value">
                                {formatCurrency(
                                    maintenance.actualCost
                                )}
                            </span>
                        </div>

                    </div>

                </div>
            ) : null}

            {/* Owner Notes */}
            {maintenance.notes ? (
                <div className="details-card">

                    <div className="card-header">
                        <div>
                            <h2>Owner Notes</h2>
                            <p>
                                Additional information from the
                                property owner.
                            </p>
                        </div>
                    </div>

                    <div className="notes-box">
                        {maintenance.notes}
                    </div>

                </div>
            ) : null}

        </div>
    );
};

export default MaintenanceDetails;