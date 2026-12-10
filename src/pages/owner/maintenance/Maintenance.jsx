
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useNavigate } from "react-router-dom";

import {
    getAllMaintenance,
    startMaintenance,
    resolveMaintenance,
    closeMaintenance,
} from "../../../services/maintenanceService";

import "./Maintenance.css";

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
    { value: "ALL", label: "All Status" },
    { value: "OPEN", label: "Open" },
    { value: "IN_PROGRESS", label: "In Progress" },
    { value: "RESOLVED", label: "Resolved" },
    { value: "CLOSED", label: "Closed" },
];

const PRIORITY_OPTIONS = [
    { value: "ALL", label: "All Priority" },
    { value: "LOW", label: "Low" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HIGH", label: "High" },
    { value: "URGENT", label: "Urgent" },
];

const STATUS_LABELS = {
    OPEN: "Open",
    IN_PROGRESS: "In Progress",
    RESOLVED: "Resolved",
    CLOSED: "Closed",
};

const ACTION_CONFIG = {
    START: {
        label: "Start Maintenance",
        message: (title) =>
            `Are you sure you want to start "${title}"?`,
        loadingLabel: "Starting...",
        successLabel: "Start",
    },
    RESOLVE: {
        label: "Resolve Maintenance",
        message: (title) =>
            `Are you sure you want to mark "${title}" as resolved?`,
        loadingLabel: "Resolving...",
        successLabel: "Resolve",
    },
    CLOSE: {
        label: "Close Maintenance",
        message: (title) =>
            `Are you sure you want to close "${title}"?`,
        loadingLabel: "Closing...",
        successLabel: "Close",
    },
};

const getErrorMessage = (err, fallback) => {
    if (err?.response?.status === 401) {
        return "Your session has expired. Please log in again.";
    }

    if (err?.response?.status === 403) {
        return "You do not have permission to perform this action.";
    }

    return err?.response?.data?.message || fallback;
};

const unwrapMaintenanceResponse = (response) => {
    const data =
        response?.data?.data ??
        response?.data ??
        response;

    return Array.isArray(data) ? data : [];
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

const getStatusClass = (status) => {
    switch (status) {
        case "OPEN":
            return "maintenance-status-open";
        case "IN_PROGRESS":
            return "maintenance-status-progress";
        case "RESOLVED":
            return "maintenance-status-resolved";
        case "CLOSED":
            return "maintenance-status-closed";
        default:
            return "";
    }
};

const getPriorityClass = (priority) => {
    switch (priority) {
        case "LOW":
            return "maintenance-priority-low";
        case "MEDIUM":
            return "maintenance-priority-medium";
        case "HIGH":
            return "maintenance-priority-high";
        case "URGENT":
            return "maintenance-priority-urgent";
        default:
            return "";
    }
};

const Maintenance = () => {
    const navigate = useNavigate();

    const [maintenanceRequests, setMaintenanceRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState("");
    const [refreshError, setRefreshError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [priorityFilter, setPriorityFilter] = useState("ALL");
    const [page, setPage] = useState(0);

    const [showConfirm, setShowConfirm] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [selectedAction, setSelectedAction] = useState("");

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);
    const actionLockRef = useRef(false);

    const hasRequestsRef = useRef(false);

    const loadMaintenance = useCallback(async (options = {}) => {
        const { showPageLoader = false } = options;
        const requestId = ++requestIdRef.current;
        const isInitialLoad = !hasRequestsRef.current;

        if (showPageLoader || isInitialLoad) {
            setLoading(true);
            setError("");
        } else {
            setRefreshing(true);
            setRefreshError("");
        }

        try {
            const response = await getAllMaintenance();
            const data = unwrapMaintenanceResponse(response);

            if (
                !mountedRef.current ||
                requestId !== requestIdRef.current
            ) {
                return;
            }

            setMaintenanceRequests(data);
            hasRequestsRef.current = true;
            setError("");
            setRefreshError("");
        } catch (err) {
            if (
                !mountedRef.current ||
                requestId !== requestIdRef.current
            ) {
                return;
            }

            console.error("Failed to load maintenance requests:", err);

            const message = getErrorMessage(
                err,
                "Failed to load maintenance requests. Please try again."
            );

            if (!hasRequestsRef.current || showPageLoader) {
                setError(message);
            } else {
                setRefreshError(message);
            }
        } finally {
            if (
                mountedRef.current &&
                requestId === requestIdRef.current
            ) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        loadMaintenance();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [loadMaintenance]);

    const filteredRequests = useMemo(() => {
        const searchValue = search.trim().toLowerCase();

        return maintenanceRequests.filter((request) => {
            const matchesSearch =
                !searchValue ||
                String(request.id ?? "").toLowerCase().includes(searchValue) ||
                String(request.title ?? "").toLowerCase().includes(searchValue) ||
                String(request.propertyName ?? "")
                    .toLowerCase()
                    .includes(searchValue) ||
                String(request.tenantName ?? "")
                    .toLowerCase()
                    .includes(searchValue);

            const matchesStatus =
                statusFilter === "ALL" ||
                request.status === statusFilter;

            const matchesPriority =
                priorityFilter === "ALL" ||
                request.priority === priorityFilter;

            return matchesSearch && matchesStatus && matchesPriority;
        });
    }, [
        maintenanceRequests,
        search,
        statusFilter,
        priorityFilter,
    ]);

    const summary = useMemo(() => ({
        total: maintenanceRequests.length,
        open: maintenanceRequests.filter(
            (item) => item.status === "OPEN"
        ).length,
        inProgress: maintenanceRequests.filter(
            (item) => item.status === "IN_PROGRESS"
        ).length,
        resolved: maintenanceRequests.filter(
            (item) => item.status === "RESOLVED"
        ).length,
    }), [maintenanceRequests]);

    const totalPages = Math.ceil(filteredRequests.length / PAGE_SIZE);

    const paginatedRequests = useMemo(() => {
        const startIndex = page * PAGE_SIZE;
        return filteredRequests.slice(
            startIndex,
            startIndex + PAGE_SIZE
        );
    }, [filteredRequests, page]);

    useEffect(() => {
        if (totalPages === 0) {
            if (page !== 0) setPage(0);
            return;
        }

        if (page >= totalPages) {
            setPage(totalPages - 1);
        }
    }, [totalPages, page]);

    const hasActiveFilters =
        Boolean(search) ||
        statusFilter !== "ALL" ||
        priorityFilter !== "ALL";

    const handleSearch = (event) => {
        setSearch(event.target.value);
        setPage(0);
    };

    const handleStatusFilter = (event) => {
        setStatusFilter(event.target.value);
        setPage(0);
    };

    const handlePriorityFilter = (event) => {
        setPriorityFilter(event.target.value);
        setPage(0);
    };

    const clearFilters = () => {
        setSearch("");
        setStatusFilter("ALL");
        setPriorityFilter("ALL");
        setPage(0);
    };

    const openConfirmation = (request, action) => {
        if (actionLockRef.current) return;

        setSelectedRequest(request);
        setSelectedAction(action);
        setShowConfirm(true);
    };

    const closeConfirmation = () => {
        if (actionLockRef.current) return;

        setShowConfirm(false);
        setSelectedRequest(null);
        setSelectedAction("");
    };

    const handleAction = async () => {
        if (
            !selectedRequest ||
            !selectedAction ||
            actionLockRef.current
        ) {
            return;
        }

        actionLockRef.current = true;
        setActionLoading(true);
        setError("");
        setRefreshError("");

        try {
            const requestId = selectedRequest.id;

            switch (selectedAction) {
                case "START":
                    await startMaintenance(requestId);
                    break;
                case "RESOLVE":
                    await resolveMaintenance(requestId);
                    break;
                case "CLOSE":
                    await closeMaintenance(requestId);
                    break;
                default:
                    return;
            }

            if (!mountedRef.current) return;

            setShowConfirm(false);
            setSelectedRequest(null);
            setSelectedAction("");

            await loadMaintenance();
        } catch (err) {
            console.error("Maintenance action failed:", err);

            if (mountedRef.current) {
                setError(
                    getErrorMessage(
                        err,
                        "Failed to update maintenance request."
                    )
                );
                setShowConfirm(false);
            }
        } finally {
            actionLockRef.current = false;

            if (mountedRef.current) {
                setActionLoading(false);
            }
        }
    };

    const renderActions = (request) => {
        const actionByStatus = {
            OPEN: "START",
            IN_PROGRESS: "RESOLVE",
            RESOLVED: "CLOSE",
        };

        const action = actionByStatus[request.status];
        const config = action ? ACTION_CONFIG[action] : null;

        return (
            <div className="maintenance-actions">
                <button
                    type="button"
                    className="maintenance-view-btn"
                    onClick={() => navigate(`/maintenance/${request.id}`)}
                    aria-label={`View maintenance request ${request.id}`}
                >
                    View
                </button>

                {config && (
                    <button
                        type="button"
                        className={`maintenance-${action.toLowerCase()}-btn`}
                        disabled={actionLoading}
                        onClick={() => openConfirmation(request, action)}
                    >
                        {actionLoading && selectedRequest?.id === request.id
                            ? config.loadingLabel
                            : config.successLabel}
                    </button>
                )}
            </div>
        );
    };

    const renderStatus = (status) => (
        <span
            className={`maintenance-status ${getStatusClass(status)}`}
        >
            {STATUS_LABELS[status] || status || "Unknown"}
        </span>
    );

    const renderPriority = (priority) => (
        <span
            className={`maintenance-priority ${getPriorityClass(priority)}`}
        >
            {priority || "—"}
        </span>
    );

    if (loading) {
        return (
            <main className="maintenance-page">
                <header className="maintenance-header">
                    <div>
                        <span className="maintenance-eyebrow">
                            PROPERTY OPERATIONS
                        </span>
                        <h1>Maintenance</h1>
                        <p>Manage and track property maintenance requests.</p>
                    </div>
                </header>

                <section className="maintenance-loading" aria-live="polite">
                    <span className="maintenance-spinner" />
                    <strong>Loading maintenance requests</strong>
                    <p>Please wait while we fetch your requests.</p>
                </section>
            </main>
        );
    }

    if (error && maintenanceRequests.length === 0) {
        return (
            <main className="maintenance-page">
                <header className="maintenance-header">
                    <div>
                        <span className="maintenance-eyebrow">
                            PROPERTY OPERATIONS
                        </span>
                        <h1>Maintenance</h1>
                        <p>Manage and track property maintenance requests.</p>
                    </div>
                </header>

                <section className="maintenance-empty maintenance-error-state">
                    <div className="maintenance-empty-icon">!</div>
                    <h2>Unable to load requests</h2>
                    <p>{error}</p>
                    <button
                        type="button"
                        className="create-maintenance-btn"
                        onClick={() => loadMaintenance({ showPageLoader: true })}
                    >
                        Try Again
                    </button>
                </section>
            </main>
        );
    }

    return (
        <main className="maintenance-page">
            <header className="maintenance-header">
                <div>
                    <span className="maintenance-eyebrow">
                        PROPERTY OPERATIONS
                    </span>
                    <h1>Maintenance</h1>
                    <p>
                        Manage, prioritize, and track maintenance requests
                        across your properties.
                    </p>
                </div>

                <div className="maintenance-header-actions">
                    <button
                        type="button"
                        className="maintenance-refresh-btn"
                        onClick={() => loadMaintenance()}
                        disabled={refreshing || actionLoading}
                    >
                        <span aria-hidden="true">↻</span>
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>

                    <button
                        type="button"
                        className="create-maintenance-btn"
                        onClick={() => navigate("/maintenance/new")}
                    >
                        <span aria-hidden="true">+</span>
                        Create Request
                    </button>
                </div>
            </header>

            {error && (
                <div className="maintenance-error" role="alert">
                    <div>
                        <strong>Action could not be completed</strong>
                        <p>{error}</p>
                    </div>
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
                    <span>{refreshError}</span>
                    <button
                        type="button"
                        onClick={() => loadMaintenance()}
                        disabled={refreshing}
                    >
                        Retry
                    </button>
                </div>
            )}

            <section className="maintenance-summary" aria-label="Maintenance summary">
                <article className="maintenance-summary-card">
                    <div className="maintenance-summary-icon total">▤</div>
                    <div>
                        <span>Total Requests</span>
                        <strong>{summary.total}</strong>
                    </div>
                </article>

                <article className="maintenance-summary-card">
                    <div className="maintenance-summary-icon open">○</div>
                    <div>
                        <span>Open</span>
                        <strong>{summary.open}</strong>
                    </div>
                </article>

                <article className="maintenance-summary-card">
                    <div className="maintenance-summary-icon progress">◷</div>
                    <div>
                        <span>In Progress</span>
                        <strong>{summary.inProgress}</strong>
                    </div>
                </article>

                <article className="maintenance-summary-card">
                    <div className="maintenance-summary-icon resolved">✓</div>
                    <div>
                        <span>Resolved</span>
                        <strong>{summary.resolved}</strong>
                    </div>
                </article>
            </section>

            <section className="maintenance-toolbar">
                <div className="maintenance-toolbar-heading">
                    <div>
                        <h2>Maintenance Requests</h2>
                        <p>
                            {filteredRequests.length}{" "}
                            {filteredRequests.length === 1 ? "request" : "requests"}
                            {hasActiveFilters ? " matching your filters" : " found"}
                        </p>
                    </div>
                </div>

                <div className="maintenance-filters">
                    <label className="maintenance-search">
                        <span aria-hidden="true">⌕</span>
                        <input
                            type="search"
                            value={search}
                            onChange={handleSearch}
                            placeholder="Search ID, title, tenant or property..."
                            aria-label="Search maintenance requests"
                        />
                    </label>

                    <div className="maintenance-filter-group">
                        <select
                            value={statusFilter}
                            onChange={handleStatusFilter}
                            aria-label="Filter by status"
                        >
                            {STATUS_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>

                        <select
                            value={priorityFilter}
                            onChange={handlePriorityFilter}
                            aria-label="Filter by priority"
                        >
                            {PRIORITY_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                className="clear-maintenance-btn"
                                onClick={clearFilters}
                            >
                                Clear filters
                            </button>
                        )}
                    </div>
                </div>
            </section>

            {paginatedRequests.length === 0 ? (
                <section className="maintenance-empty">
                    <div className="maintenance-empty-icon">⌕</div>
                    <h2>
                        {maintenanceRequests.length === 0
                            ? "No Maintenance Requests Yet"
                            : "No Matching Requests"}
                    </h2>
                    <p>
                        {maintenanceRequests.length === 0
                            ? "Maintenance requests submitted for your properties will appear here."
                            : "Try adjusting your search or filters to find a request."}
                    </p>

                    {maintenanceRequests.length === 0 ? (
                        <button
                            type="button"
                            className="create-maintenance-btn"
                            onClick={() => navigate("/maintenance/new")}
                        >
                            <span aria-hidden="true">+</span>
                            Create Request
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="clear-maintenance-btn"
                            onClick={clearFilters}
                        >
                            Clear filters
                        </button>
                    )}
                </section>
            ) : (
                <>
                    <section className="maintenance-table-container">
                        <table className="maintenance-table">
                            <thead>
                                <tr>
                                    <th>Request</th>
                                    <th>Property</th>
                                    <th>Tenant</th>
                                    <th>Category</th>
                                    <th>Priority</th>
                                    <th>Reported</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {paginatedRequests.map((request) => (
                                    <tr key={request.id}>
                                        <td>
                                            <div className="maintenance-request-info">
                                                <strong>
                                                    {request.title || "Untitled request"}
                                                </strong>
                                                <span>
                                                    #{request.id} ·{" "}
                                                    {request.description
                                                        ? request.description.length > 58
                                                            ? `${request.description.slice(0, 58)}...`
                                                            : request.description
                                                        : "No description"}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="maintenance-property-info">
                                                <strong>
                                                    {request.propertyName || "—"}
                                                </strong>
                                                <span>
                                                    {request.propertyId != null
                                                        ? `Property #${request.propertyId}`
                                                        : "Property"}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="maintenance-tenant-info">
                                                <strong>
                                                    {request.tenantName || "—"}
                                                </strong>
                                                <span>
                                                    {request.tenantId != null
                                                        ? `Tenant #${request.tenantId}`
                                                        : "Tenant"}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            <span className="maintenance-category">
                                                {request.category || "—"}
                                            </span>
                                        </td>

                                        <td>{renderPriority(request.priority)}</td>
                                        <td className="maintenance-date">
                                            {formatDate(request.reportedDate)}
                                        </td>
                                        <td>{renderStatus(request.status)}</td>
                                        <td>{renderActions(request)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>

                    <section className="maintenance-mobile-list">
                        {paginatedRequests.map((request) => (
                            <article
                                className="maintenance-mobile-card"
                                key={request.id}
                            >
                                <div className="maintenance-mobile-card-header">
                                    <span className="maintenance-id">
                                        Request #{request.id}
                                    </span>
                                    {renderStatus(request.status)}
                                </div>

                                <h3>{request.title || "Untitled request"}</h3>

                                <p className="maintenance-mobile-description">
                                    {request.description ||
                                        "No description provided."}
                                </p>

                                <div className="maintenance-mobile-details">
                                    <div>
                                        <span>Property</span>
                                        <strong>{request.propertyName || "—"}</strong>
                                    </div>
                                    <div>
                                        <span>Tenant</span>
                                        <strong>{request.tenantName || "—"}</strong>
                                    </div>
                                    <div>
                                        <span>Category</span>
                                        <strong>{request.category || "—"}</strong>
                                    </div>
                                    <div>
                                        <span>Priority</span>
                                        {renderPriority(request.priority)}
                                    </div>
                                    <div>
                                        <span>Reported</span>
                                        <strong>{formatDate(request.reportedDate)}</strong>
                                    </div>
                                </div>

                                <div className="maintenance-mobile-actions">
                                    {renderActions(request)}
                                </div>
                            </article>
                        ))}
                    </section>

                    {totalPages > 1 && (
                        <nav
                            className="maintenance-pagination"
                            aria-label="Maintenance request pagination"
                        >
                            <span className="maintenance-pagination-count">
                                Showing {page * PAGE_SIZE + 1}–
                                {Math.min(
                                    (page + 1) * PAGE_SIZE,
                                    filteredRequests.length
                                )}{" "}
                                of {filteredRequests.length}
                            </span>

                            <div className="maintenance-pagination-controls">
                                <button
                                    type="button"
                                    disabled={page === 0}
                                    onClick={() => setPage((current) => current - 1)}
                                >
                                    Previous
                                </button>

                                <span>
                                    Page {page + 1} of {totalPages}
                                </span>

                                <button
                                    type="button"
                                    disabled={page >= totalPages - 1}
                                    onClick={() => setPage((current) => current + 1)}
                                >
                                    Next
                                </button>
                            </div>
                        </nav>
                    )}
                </>
            )}

            {showConfirm && selectedRequest && (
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
                        <div className="maintenance-confirm-icon">?</div>

                        <span className="maintenance-confirm-eyebrow">
                            CONFIRM STATUS CHANGE
                        </span>

                        <h2 id="maintenance-confirm-title">
                            {ACTION_CONFIG[selectedAction]?.label ||
                                "Update Maintenance"}
                        </h2>

                        <p>
                            {ACTION_CONFIG[selectedAction]?.message(
                                selectedRequest.title || `request #${selectedRequest.id}`
                            )}
                        </p>

                        <div className="maintenance-confirm-request">
                            <span>Request</span>
                            <strong>
                                #{selectedRequest.id} ·{" "}
                                {selectedRequest.title || "Untitled request"}
                            </strong>
                        </div>

                        <div className="maintenance-confirm-actions">
                            <button
                                type="button"
                                className="maintenance-cancel-btn"
                                disabled={actionLoading}
                                onClick={closeConfirmation}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="maintenance-confirm-btn"
                                disabled={actionLoading}
                                onClick={handleAction}
                            >
                                {actionLoading ? "Processing..." : "Confirm"}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
};

export default Maintenance;
