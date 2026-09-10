
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    getAllMaintenance,
    startMaintenance,
    resolveMaintenance,
    closeMaintenance,
} from "../../../services/maintenanceService";

import "./Maintenance.css";

const Maintenance = () => {
    const navigate = useNavigate();

    const [maintenanceRequests, setMaintenanceRequests] = useState([]);

    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [actionId, setActionId] = useState(null);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [priorityFilter, setPriorityFilter] = useState("ALL");

    const [page, setPage] = useState(0);

    const pageSize = 10;

    // =========================================================
    // Confirmation State
    // =========================================================

    const [showConfirm, setShowConfirm] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [selectedAction, setSelectedAction] = useState("");

    // =========================================================
    // Load Maintenance Requests
    // =========================================================

    useEffect(() => {
        loadMaintenance();
    }, []);

    const loadMaintenance = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getAllMaintenance();

            const data =
                response?.data?.data ||
                response?.data ||
                response ||
                [];

            setMaintenanceRequests(
                Array.isArray(data) ? data : []
            );

            setPage(0);
        } catch (err) {
            console.error(
                "Failed to load maintenance requests:",
                err
            );

            setError(
                err?.response?.data?.message ||
                "Failed to load maintenance requests. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    // =========================================================
    // Search + Filters
    // =========================================================

    const filteredRequests = useMemo(() => {
        const searchValue = search.trim().toLowerCase();

        return maintenanceRequests.filter((request) => {
            const matchesSearch =
                !searchValue ||
                String(request.id || "")
                    .toLowerCase()
                    .includes(searchValue) ||
                String(request.title || "")
                    .toLowerCase()
                    .includes(searchValue) ||
                String(request.propertyName || "")
                    .toLowerCase()
                    .includes(searchValue) ||
                String(request.tenantName || "")
                    .toLowerCase()
                    .includes(searchValue);

            const matchesStatus =
                statusFilter === "ALL" ||
                request.status === statusFilter;

            const matchesPriority =
                priorityFilter === "ALL" ||
                request.priority === priorityFilter;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesPriority
            );
        });
    }, [
        maintenanceRequests,
        search,
        statusFilter,
        priorityFilter,
    ]);

    // =========================================================
    // Pagination
    // =========================================================

    const totalPages = Math.ceil(
        filteredRequests.length / pageSize
    );

    const paginatedRequests = useMemo(() => {
        const startIndex = page * pageSize;

        return filteredRequests.slice(
            startIndex,
            startIndex + pageSize
        );
    }, [filteredRequests, page]);

    // Keep page valid when filters reduce result count
    useEffect(() => {
        if (totalPages === 0) {
            setPage(0);
            return;
        }

        if (page >= totalPages) {
            setPage(totalPages - 1);
        }
    }, [totalPages, page]);

    // =========================================================
    // Search Handler
    // =========================================================

    const handleSearch = (e) => {
        setSearch(e.target.value);
        setPage(0);
    };

    // =========================================================
    // Status Filter
    // =========================================================

    const handleStatusFilter = (e) => {
        setStatusFilter(e.target.value);
        setPage(0);
    };

    // =========================================================
    // Priority Filter
    // =========================================================

    const handlePriorityFilter = (e) => {
        setPriorityFilter(e.target.value);
        setPage(0);
    };

    // =========================================================
    // Clear Filters
    // =========================================================

    const clearFilters = () => {
        setSearch("");
        setStatusFilter("ALL");
        setPriorityFilter("ALL");
        setPage(0);
    };

    // =========================================================
    // Open Confirmation
    // =========================================================

    const openConfirmation = (request, action) => {
        setSelectedRequest(request);
        setSelectedAction(action);
        setShowConfirm(true);
    };

    // =========================================================
    // Close Confirmation
    // =========================================================

    const closeConfirmation = () => {
        if (actionLoading) {
            return;
        }

        setShowConfirm(false);
        setSelectedRequest(null);
        setSelectedAction("");
    };

    // =========================================================
    // Execute Maintenance Action
    // =========================================================

    const handleAction = async () => {
        if (!selectedRequest || !selectedAction) {
            return;
        }

        try {
            setActionLoading(true);
            setActionId(selectedRequest.id);
            setError("");

            if (selectedAction === "START") {
                await startMaintenance(
                    selectedRequest.id
                );
            }

            if (selectedAction === "RESOLVE") {
                await resolveMaintenance(
                    selectedRequest.id
                );
            }

            if (selectedAction === "CLOSE") {
                await closeMaintenance(
                    selectedRequest.id
                );
            }

            // Reload to get the latest status
            await loadMaintenance();

            closeConfirmation();
        } catch (err) {
            console.error(
                "Maintenance action failed:",
                err
            );

            setError(
                err?.response?.data?.message ||
                "Failed to update maintenance request."
            );

            setShowConfirm(false);
        } finally {
            setActionLoading(false);
            setActionId(null);
        }
    };

    // =========================================================
    // Get Action Label
    // =========================================================

    const getActionLabel = (action) => {
        switch (action) {
            case "START":
                return "Start Maintenance";

            case "RESOLVE":
                return "Resolve Maintenance";

            case "CLOSE":
                return "Close Maintenance";

            default:
                return "Update Maintenance";
        }
    };

    // =========================================================
    // Get Confirmation Message
    // =========================================================

    const getConfirmationMessage = () => {
        if (!selectedRequest) {
            return "";
        }

        switch (selectedAction) {
            case "START":
                return `Are you sure you want to start the maintenance request "${selectedRequest.title}"?`;

            case "RESOLVE":
                return `Are you sure you want to mark "${selectedRequest.title}" as resolved?`;

            case "CLOSE":
                return `Are you sure you want to close "${selectedRequest.title}"?`;

            default:
                return "Are you sure you want to continue?";
        }
    };

    // =========================================================
    // Format Date
    // =========================================================

    const formatDate = (date) => {
        if (!date) {
            return "-";
        }

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return date;
        }

        return parsedDate.toLocaleDateString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric",
            }
        );
    };

    // =========================================================
    // Status Class
    // =========================================================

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

    // =========================================================
    // Priority Class
    // =========================================================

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

    // =========================================================
    // Render Action Buttons
    // =========================================================

    const renderActions = (request) => {
        const isActionLoading =
            actionLoading &&
            actionId === request.id;

        return (
            <div className="maintenance-actions">

                <button
                    type="button"
                    className="maintenance-view-btn"
                    onClick={() =>
                        navigate(
                            `/maintenance/${request.id}`
                        )
                    }
                >
                    View
                </button>

                {request.status === "OPEN" && (
                    <button
                        type="button"
                        className="maintenance-start-btn"
                        disabled={isActionLoading}
                        onClick={() =>
                            openConfirmation(
                                request,
                                "START"
                            )
                        }
                    >
                        {isActionLoading
                            ? "Starting..."
                            : "Start"}
                    </button>
                )}

                {request.status === "IN_PROGRESS" && (
                    <button
                        type="button"
                        className="maintenance-resolve-btn"
                        disabled={isActionLoading}
                        onClick={() =>
                            openConfirmation(
                                request,
                                "RESOLVE"
                            )
                        }
                    >
                        {isActionLoading
                            ? "Resolving..."
                            : "Resolve"}
                    </button>
                )}

                {request.status === "RESOLVED" && (
                    <button
                        type="button"
                        className="maintenance-close-btn"
                        disabled={isActionLoading}
                        onClick={() =>
                            openConfirmation(
                                request,
                                "CLOSE"
                            )
                        }
                    >
                        {isActionLoading
                            ? "Closing..."
                            : "Close"}
                    </button>
                )}

            </div>
        );
    };

    // =========================================================
    // Loading State
    // =========================================================

    if (loading) {
        return (
            <div className="maintenance-page">

                <div className="maintenance-header">
                    <div>
                        <h1>Maintenance</h1>
                        <p>
                            Manage property maintenance
                            requests.
                        </p>
                    </div>
                </div>

                <div className="maintenance-loading">
                    <div className="maintenance-spinner"></div>

                    <p>
                        Loading maintenance requests...
                    </p>
                </div>

            </div>
        );
    }

    // =========================================================
    // Main UI
    // =========================================================

    return (
        <div className="maintenance-page">

            {/* =================================================
                Header
            ================================================= */}

            <div className="maintenance-header">

                <div>
                    <h1>Maintenance</h1>

                    <p>
                        Manage and track property
                        maintenance requests.
                    </p>
                </div>

            </div>

            {/* =================================================
                Error
            ================================================= */}

            {error && (
                <div className="maintenance-error">

                    <div>
                        <strong>
                            Something went wrong
                        </strong>

                        <p>{error}</p>
                    </div>

                    <button
                        type="button"
                        onClick={loadMaintenance}
                    >
                        Retry
                    </button>

                </div>
            )}

            {/* =================================================
                Filters
            ================================================= */}

            <div className="maintenance-filters">

                <div className="maintenance-search">

                    <span>⌕</span>

                    <input
                        type="text"
                        value={search}
                        onChange={handleSearch}
                        placeholder="Search by ID, title, tenant or property..."
                    />

                </div>

                <div className="maintenance-filter-group">

                    <select
                        value={statusFilter}
                        onChange={handleStatusFilter}
                    >
                        <option value="ALL">
                            All Status
                        </option>

                        <option value="OPEN">
                            Open
                        </option>

                        <option value="IN_PROGRESS">
                            In Progress
                        </option>

                        <option value="RESOLVED">
                            Resolved
                        </option>

                        <option value="CLOSED">
                            Closed
                        </option>
                    </select>

                    <select
                        value={priorityFilter}
                        onChange={handlePriorityFilter}
                    >
                        <option value="ALL">
                            All Priority
                        </option>

                        <option value="LOW">
                            Low
                        </option>

                        <option value="MEDIUM">
                            Medium
                        </option>

                        <option value="HIGH">
                            High
                        </option>

                        <option value="URGENT">
                            Urgent
                        </option>
                    </select>

                    {(search ||
                        statusFilter !== "ALL" ||
                        priorityFilter !== "ALL") && (
                        <button
                            type="button"
                            className="clear-maintenance-btn"
                            onClick={clearFilters}
                        >
                            Clear
                        </button>
                    )}

                </div>

            </div>

            {/* =================================================
                Summary
            ================================================= */}

            <div className="maintenance-summary">

                <div>
                    <span>Total Requests</span>
                    <strong>
                        {maintenanceRequests.length}
                    </strong>
                </div>

                <div>
                    <span>Open</span>
                    <strong>
                        {
                            maintenanceRequests.filter(
                                (item) =>
                                    item.status ===
                                    "OPEN"
                            ).length
                        }
                    </strong>
                </div>

                <div>
                    <span>In Progress</span>
                    <strong>
                        {
                            maintenanceRequests.filter(
                                (item) =>
                                    item.status ===
                                    "IN_PROGRESS"
                            ).length
                        }
                    </strong>
                </div>

                <div>
                    <span>Resolved</span>
                    <strong>
                        {
                            maintenanceRequests.filter(
                                (item) =>
                                    item.status ===
                                    "RESOLVED"
                            ).length
                        }
                    </strong>
                </div>

            </div>

            {/* =================================================
                Empty State
            ================================================= */}

            {paginatedRequests.length === 0 ? (
                <div className="maintenance-empty">

                    <div className="maintenance-empty-icon">
                        🔧
                    </div>

                    <h2>
                        {maintenanceRequests.length === 0
                            ? "No Maintenance Requests"
                            : "No Matching Requests"}
                    </h2>

                    <p>
                        {maintenanceRequests.length === 0
                            ? "There are no maintenance requests available yet."
                            : "Try changing your search or filters."}
                    </p>

                    {maintenanceRequests.length ===
                        0 && (
                        <button
                            type="button"
                            className="create-maintenance-btn"
                            onClick={() =>
                                navigate(
                                    "/maintenance/new"
                                )
                            }
                        >
                            + Create Request
                        </button>
                    )}

                </div>
            ) : (
                <>
                    {/* =============================================
                        Desktop Table
                    ============================================= */}

                    <div className="maintenance-table-container">

                        <table className="maintenance-table">

                            <thead>
                                <tr>
                                    <th>ID</th>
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

                                {paginatedRequests.map(
                                    (request) => (
                                        <tr
                                            key={
                                                request.id
                                            }
                                        >

                                            <td>
                                                <span className="maintenance-id">
                                                    #
                                                    {
                                                        request.id
                                                    }
                                                </span>
                                            </td>

                                            <td>
                                                <div className="maintenance-request-info">

                                                    <strong>
                                                        {
                                                            request.title
                                                        }
                                                    </strong>

                                                    <span>
                                                        {request.description
                                                            ? request.description.length >
                                                              55
                                                                ? `${request.description.substring(
                                                                      0,
                                                                      55
                                                                  )}...`
                                                                : request.description
                                                            : "-"}
                                                    </span>

                                                </div>
                                            </td>

                                            <td>
                                                <div className="maintenance-property-info">

                                                    <strong>
                                                        {
                                                            request.propertyName
                                                        }
                                                    </strong>

                                                    <span>
                                                        Property #
                                                        {
                                                            request.propertyId
                                                        }
                                                    </span>

                                                </div>
                                            </td>

                                            <td>
                                                <div className="maintenance-tenant-info">

                                                    <strong>
                                                        {
                                                            request.tenantName
                                                        }
                                                    </strong>

                                                    <span>
                                                        Tenant #
                                                        {
                                                            request.tenantId
                                                        }
                                                    </span>

                                                </div>
                                            </td>

                                            <td>
                                                <span className="maintenance-category">
                                                    {request.category ||
                                                        "-"}
                                                </span>
                                            </td>

                                            <td>
                                                <span
                                                    className={`maintenance-priority ${getPriorityClass(
                                                        request.priority
                                                    )}`}
                                                >
                                                    {
                                                        request.priority
                                                    }
                                                </span>
                                            </td>

                                            <td>
                                                {formatDate(
                                                    request.reportedDate
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={`maintenance-status ${getStatusClass(
                                                        request.status
                                                    )}`}
                                                >
                                                    {request.status ===
                                                    "IN_PROGRESS"
                                                        ? "In Progress"
                                                        : request.status}
                                                </span>
                                            </td>

                                            <td>
                                                {renderActions(
                                                    request
                                                )}
                                            </td>

                                        </tr>
                                    )
                                )}

                            </tbody>

                        </table>

                    </div>

                    {/* =============================================
                        Mobile Cards
                    ============================================= */}

                    <div className="maintenance-mobile-list">

                        {paginatedRequests.map(
                            (request) => (
                                <div
                                    className="maintenance-mobile-card"
                                    key={
                                        request.id
                                    }
                                >

                                    <div className="maintenance-mobile-card-header">

                                        <span className="maintenance-id">
                                            #
                                            {
                                                request.id
                                            }
                                        </span>

                                        <span
                                            className={`maintenance-status ${getStatusClass(
                                                request.status
                                            )}`}
                                        >
                                            {request.status ===
                                            "IN_PROGRESS"
                                                ? "In Progress"
                                                : request.status}
                                        </span>

                                    </div>

                                    <h3>
                                        {
                                            request.title
                                        }
                                    </h3>

                                    <p className="maintenance-mobile-description">
                                        {
                                            request.description ||
                                            "No description provided."
                                        }
                                    </p>

                                    <div className="maintenance-mobile-details">

                                        <div>
                                            <span>
                                                Property
                                            </span>

                                            <strong>
                                                {
                                                    request.propertyName
                                                }
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                Tenant
                                            </span>

                                            <strong>
                                                {
                                                    request.tenantName
                                                }
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                Priority
                                            </span>

                                            <strong
                                                className={`maintenance-priority ${getPriorityClass(
                                                    request.priority
                                                )}`}
                                            >
                                                {
                                                    request.priority
                                                }
                                            </strong>
                                        </div>

                                        <div>
                                            <span>
                                                Reported
                                            </span>

                                            <strong>
                                                {formatDate(
                                                    request.reportedDate
                                                )}
                                            </strong>
                                        </div>

                                    </div>

                                    <div className="maintenance-mobile-actions">
                                        {renderActions(
                                            request
                                        )}
                                    </div>

                                </div>
                            )
                        )}

                    </div>

                    {/* =============================================
                        Pagination
                    ============================================= */}

                    {totalPages > 1 && (
                        <div className="maintenance-pagination">

                            <button
                                type="button"
                                disabled={
                                    page === 0
                                }
                                onClick={() =>
                                    setPage(
                                        page - 1
                                    )
                                }
                            >
                                Previous
                            </button>

                            <span>
                                Page {page + 1} of{" "}
                                {totalPages}
                            </span>

                            <button
                                type="button"
                                disabled={
                                    page >=
                                    totalPages - 1
                                }
                                onClick={() =>
                                    setPage(
                                        page + 1
                                    )
                                }
                            >
                                Next
                            </button>

                        </div>
                    )}

                </>
            )}

            {/* =================================================
                Confirmation Modal
            ================================================= */}

            {showConfirm &&
                selectedRequest && (
                    <div
                        className="maintenance-modal-overlay"
                        onClick={
                            closeConfirmation
                        }
                    >

                        <div
                            className="maintenance-confirm-modal"
                            onClick={(e) =>
                                e.stopPropagation()
                            }
                        >

                            <div className="maintenance-confirm-icon">
                                ?
                            </div>

                            <h2>
                                {
                                    getActionLabel(
                                        selectedAction
                                    )
                                }
                            </h2>

                            <p>
                                {
                                    getConfirmationMessage()
                                }
                            </p>

                            <div className="maintenance-confirm-actions">

                                <button
                                    type="button"
                                    className="maintenance-cancel-btn"
                                    disabled={
                                        actionLoading
                                    }
                                    onClick={
                                        closeConfirmation
                                    }
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    className="maintenance-confirm-btn"
                                    disabled={
                                        actionLoading
                                    }
                                    onClick={
                                        handleAction
                                    }
                                >
                                    {actionLoading
                                        ? "Processing..."
                                        : "Confirm"}
                                </button>

                            </div>

                        </div>

                    </div>
                )}

        </div>
    );
};

export default Maintenance;

