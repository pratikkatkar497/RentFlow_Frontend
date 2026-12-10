
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    Check,
    CheckCircle2,
    ChevronRight,
    Clock3,
    FileText,
    IndianRupee,
    Info,
    RefreshCw,
    Wrench,
} from "lucide-react";

import { getMaintenanceById } from "../../../services/maintenanceService";
import "./MaintenanceDetails.css";

const STATUS_STEPS = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];

const normalizeStatus = (status) =>
    String(status || "").trim().toUpperCase();

const formatLabel = (value) => {
    if (!value) return "—";

    return String(value)
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/\b\w/g, (character) => character.toUpperCase());
};

const formatDate = (value) => {
    if (!value) return "—";

    const dateString = String(value);

    // Keep date-only values in local calendar format without timezone shifting.
    const dateOnlyMatch = dateString.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (dateOnlyMatch) {
        return `${dateOnlyMatch[3]}-${dateOnlyMatch[2]}-${dateOnlyMatch[1]}`;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return dateString;
    }

    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(date);
};

const formatCurrency = (value) => {
    if (value === null || value === undefined || value === "") {
        return "—";
    }

    const amount = Number(value);

    if (!Number.isFinite(amount)) {
        return "—";
    }

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(amount);
};

const unwrapMaintenance = (response) => {
    if (!response) return null;

    if (response.success === false) {
        throw new Error(response.message || "Unable to load this request.");
    }

    let data = response.data ?? response;

    if (data?.success === false) {
        throw new Error(data.message || "Unable to load this request.");
    }

    if (data?.data !== undefined) {
        data = data.data;
    }

    return data;
};

const getStatusClass = (status) => {
    switch (normalizeStatus(status)) {
        case "OPEN":
            return "status-open";
        case "IN_PROGRESS":
            return "status-progress";
        case "RESOLVED":
            return "status-resolved";
        case "CLOSED":
            return "status-closed";
        default:
            return "status-default";
    }
};

const getPriorityClass = (priority) => {
    switch (String(priority || "").toUpperCase()) {
        case "LOW":
            return "priority-low";
        case "MEDIUM":
            return "priority-medium";
        case "HIGH":
            return "priority-high";
        case "URGENT":
            return "priority-urgent";
        default:
            return "priority-default";
    }
};

const MaintenanceDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [maintenance, setMaintenance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);

    const loadMaintenance = useCallback(
        async (isRefresh = false) => {
            const requestId = ++requestIdRef.current;

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            try {
                const response = await getMaintenanceById(id);
                const record = unwrapMaintenance(response);

                if (!mountedRef.current || requestId !== requestIdRef.current) {
                    return;
                }

                if (!record || record.id === undefined || record.id === null) {
                    setMaintenance(null);
                    setError("The maintenance request could not be found.");
                    return;
                }

                setMaintenance(record);
            } catch (err) {
                if (!mountedRef.current || requestId !== requestIdRef.current) {
                    return;
                }

                setError(
                    err?.response?.data?.message ||
                        err?.response?.data?.error ||
                        err?.message ||
                        "Failed to load maintenance request. Please try again."
                );
            } finally {
                if (mountedRef.current && requestId === requestIdRef.current) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        },
        [id]
    );

    useEffect(() => {
        mountedRef.current = true;
        loadMaintenance();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [loadMaintenance]);

    const currentStatus = normalizeStatus(maintenance?.status);

    const currentStatusIndex = useMemo(
        () => STATUS_STEPS.indexOf(currentStatus),
        [currentStatus]
    );

    const hasCostInformation =
        maintenance?.estimatedCost !== null &&
        maintenance?.estimatedCost !== undefined &&
        maintenance?.estimatedCost !== "" ||
        maintenance?.actualCost !== null &&
        maintenance?.actualCost !== undefined &&
        maintenance?.actualCost !== "";

    const handleBack = () => {
        navigate("/tenant/maintenance");
    };

    if (loading) {
        return (
            <main className="tenant-maintenance-details-page">
                <div className="maintenance-details-loading-header">
                    <div className="maintenance-details-skeleton skeleton-heading" />
                    <div className="maintenance-details-skeleton skeleton-button" />
                </div>

                <div className="maintenance-details-skeleton skeleton-banner" />

                <div className="maintenance-details-skeleton skeleton-timeline" />

                <div className="maintenance-details-grid">
                    <div className="maintenance-details-skeleton skeleton-card" />
                    <div className="maintenance-details-skeleton skeleton-card" />
                </div>
            </main>
        );
    }

    if (error && !maintenance) {
        return (
            <main className="tenant-maintenance-details-page">
                <div className="maintenance-details-state">
                    <div className="maintenance-details-state-icon error">
                        <AlertCircle size={27} />
                    </div>

                    <h2>Unable to Load Request</h2>
                    <p>{error}</p>

                    <div className="maintenance-details-state-actions">
                        <button
                            type="button"
                            className="maintenance-details-secondary-btn"
                            onClick={handleBack}
                        >
                            <ArrowLeft size={16} />
                            Back to Requests
                        </button>

                        <button
                            type="button"
                            className="maintenance-details-primary-btn"
                            onClick={() => loadMaintenance()}
                        >
                            <RefreshCw size={16} />
                            Try Again
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    if (!maintenance) {
        return (
            <main className="tenant-maintenance-details-page">
                <div className="maintenance-details-state">
                    <div className="maintenance-details-state-icon empty">
                        <Wrench size={27} />
                    </div>

                    <h2>Request Not Found</h2>
                    <p>
                        This maintenance request does not exist or is no longer
                        available.
                    </p>

                    <button
                        type="button"
                        className="maintenance-details-primary-btn"
                        onClick={handleBack}
                    >
                        <ArrowLeft size={16} />
                        Back to Requests
                    </button>
                </div>
            </main>
        );
    }

    return (
        <main className="tenant-maintenance-details-page">
            <header className="tenant-maintenance-details-header">
                <div className="maintenance-details-heading">
                    <div className="maintenance-details-breadcrumb">
                        <button type="button" onClick={handleBack}>
                            Maintenance
                        </button>
                        <ChevronRight size={13} />
                        <span>Request #{maintenance.id}</span>
                    </div>

                    <div className="maintenance-details-title-row">
                        <div className="maintenance-details-title-icon">
                            <Wrench size={21} />
                        </div>

                        <div>
                            <h1>{maintenance.title || "Maintenance Request"}</h1>
                            <p>
                                View your request details and track its progress.
                            </p>
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    className="maintenance-details-secondary-btn header-back-btn"
                    onClick={handleBack}
                >
                    <ArrowLeft size={16} />
                    Back to Requests
                </button>
            </header>

            {error && (
                <div className="maintenance-details-inline-error" role="alert">
                    <AlertCircle size={17} />
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => loadMaintenance(true)}
                        disabled={refreshing}
                    >
                        Retry
                    </button>
                </div>
            )}

            <section className="maintenance-details-status-banner">
                <div className="maintenance-details-status-main">
                    <div className="maintenance-status-icon">
                        <Clock3 size={20} />
                    </div>

                    <div className="maintenance-status-text">
                        <span>Current request status</span>
                        <strong className={`maintenance-status-badge ${getStatusClass(currentStatus)}`}>
                            <span className="status-dot" />
                            {formatLabel(currentStatus)}
                        </strong>
                    </div>
                </div>

                <div className="maintenance-details-request-reference">
                    <span>REQUEST ID</span>
                    <strong>#{maintenance.id}</strong>
                </div>
            </section>

            <section className="maintenance-details-card maintenance-details-timeline-card">
                <div className="maintenance-details-card-header">
                    <div className="maintenance-details-card-icon">
                        <CheckCircle2 size={18} />
                    </div>
                    <div>
                        <h2>Request Progress</h2>
                        <p>Follow the progress of your maintenance request.</p>
                    </div>

                    <button
                        type="button"
                        className="maintenance-details-refresh-btn"
                        onClick={() => loadMaintenance(true)}
                        disabled={refreshing}
                        aria-label="Refresh maintenance request"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "is-spinning" : ""}
                        />
                        <span>{refreshing ? "Refreshing" : "Refresh"}</span>
                    </button>
                </div>

                <div className="maintenance-details-timeline">
                    {STATUS_STEPS.map((status, index) => {
                        const completed = currentStatusIndex >= index;
                        const active = currentStatus === status;

                        return (
                            <div className="maintenance-timeline-item" key={status}>
                                <div
                                    className={`maintenance-timeline-step ${
                                        completed ? "completed" : ""
                                    } ${active ? "active" : ""}`}
                                >
                                    <div className="maintenance-timeline-marker">
                                        {completed ? (
                                            <Check size={15} strokeWidth={3} />
                                        ) : (
                                            index + 1
                                        )}
                                    </div>

                                    <span>{formatLabel(status)}</span>
                                </div>

                                {index < STATUS_STEPS.length - 1 && (
                                    <div
                                        className={`maintenance-timeline-connector ${
                                            currentStatusIndex > index ? "completed" : ""
                                        }`}
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>

            <div className="maintenance-details-grid">
                <section className="maintenance-details-card">
                    <div className="maintenance-details-card-header">
                        <div className="maintenance-details-card-icon">
                            <FileText size={18} />
                        </div>
                        <div>
                            <h2>Request Information</h2>
                            <p>Key information about the reported issue.</p>
                        </div>
                    </div>

                    <div className="maintenance-details-info-grid">
                        <div className="maintenance-details-info-item">
                            <span>Request ID</span>
                            <strong>#{maintenance.id}</strong>
                        </div>

                        <div className="maintenance-details-info-item">
                            <span>Property</span>
                            <strong>{maintenance.propertyName || "—"}</strong>
                        </div>

                        <div className="maintenance-details-info-item">
                            <span>Category</span>
                            <strong>{formatLabel(maintenance.category)}</strong>
                        </div>

                        <div className="maintenance-details-info-item">
                            <span>Priority</span>
                            <strong
                                className={`maintenance-priority-badge ${getPriorityClass(
                                    maintenance.priority
                                )}`}
                            >
                                <span className="priority-dot" />
                                {formatLabel(maintenance.priority)}
                            </strong>
                        </div>

                        <div className="maintenance-details-info-item">
                            <span>Reported Date</span>
                            <strong>
                                <CalendarDays size={14} />
                                {formatDate(maintenance.reportedDate)}
                            </strong>
                        </div>

                        <div className="maintenance-details-info-item">
                            <span>Resolved Date</span>
                            <strong>
                                <CalendarDays size={14} />
                                {formatDate(maintenance.resolvedDate)}
                            </strong>
                        </div>
                    </div>
                </section>

                <section className="maintenance-details-card">
                    <div className="maintenance-details-card-header">
                        <div className="maintenance-details-card-icon">
                            <FileText size={18} />
                        </div>
                        <div>
                            <h2>Issue Description</h2>
                            <p>Details you provided when submitting the request.</p>
                        </div>
                    </div>

                    <div className="maintenance-details-description">
                        {maintenance.description || "No description provided."}
                    </div>
                </section>
            </div>

            {hasCostInformation && (
                <section className="maintenance-details-card maintenance-details-extra-card">
                    <div className="maintenance-details-card-header">
                        <div className="maintenance-details-card-icon">
                            <IndianRupee size={18} />
                        </div>
                        <div>
                            <h2>Cost Information</h2>
                            <p>Cost details provided by the property owner.</p>
                        </div>
                    </div>

                    <div className="maintenance-details-cost-grid">
                        <div className="maintenance-details-cost-item">
                            <span>Estimated Cost</span>
                            <strong>{formatCurrency(maintenance.estimatedCost)}</strong>
                        </div>

                        <div className="maintenance-details-cost-item">
                            <span>Actual Cost</span>
                            <strong>{formatCurrency(maintenance.actualCost)}</strong>
                        </div>
                    </div>
                </section>
            )}

            {maintenance.notes && (
                <section className="maintenance-details-card maintenance-details-extra-card">
                    <div className="maintenance-details-card-header">
                        <div className="maintenance-details-card-icon">
                            <Info size={18} />
                        </div>
                        <div>
                            <h2>Owner Notes</h2>
                            <p>Additional information shared by the property owner.</p>
                        </div>
                    </div>

                    <div className="maintenance-details-notes">
                        {maintenance.notes}
                    </div>
                </section>
            )}
        </main>
    );
};

export default MaintenanceDetails;
