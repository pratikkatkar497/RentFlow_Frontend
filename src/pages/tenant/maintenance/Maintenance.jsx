import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getAllMaintenance } from "../../../services/maintenanceService";

import "./Maintenance.css";

const PAGE_SIZE = 10;

const Maintenance = () => {
    const navigate = useNavigate();

    const [maintenanceRequests, setMaintenanceRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [priorityFilter, setPriorityFilter] = useState("ALL");

    const [currentPage, setCurrentPage] = useState(1);

    const loadMaintenanceRequests = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getAllMaintenance();

            const data =
                response?.data?.data ||
                response?.data ||
                response;

            setMaintenanceRequests(
                Array.isArray(data) ? data : []
            );
        } catch (err) {
            console.error(
                "Failed to load maintenance requests:",
                err
            );

            setError(
                err?.response?.data?.message ||
                "Unable to load maintenance requests. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadMaintenanceRequests();
    }, []);

    const filteredRequests = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();

        return maintenanceRequests.filter((request) => {
            const matchesSearch =
                !search ||
                String(request.id || "")
                    .toLowerCase()
                    .includes(search) ||
                String(request.title || "")
                    .toLowerCase()
                    .includes(search) ||
                String(request.propertyName || "")
                    .toLowerCase()
                    .includes(search);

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
        searchTerm,
        statusFilter,
        priorityFilter,
    ]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredRequests.length / PAGE_SIZE)
    );

    const paginatedRequests = filteredRequests.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [
        searchTerm,
        statusFilter,
        priorityFilter,
    ]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const getStatusClass = (status) => {
        switch (status) {
            case "OPEN":
                return "tenant-maintenance-status-open";

            case "IN_PROGRESS":
                return "tenant-maintenance-status-progress";

            case "RESOLVED":
                return "tenant-maintenance-status-resolved";

            case "CLOSED":
                return "tenant-maintenance-status-closed";

            default:
                return "";
        }
    };

    const getPriorityClass = (priority) => {
        switch (priority) {
            case "LOW":
                return "tenant-maintenance-priority-low";

            case "MEDIUM":
                return "tenant-maintenance-priority-medium";

            case "HIGH":
                return "tenant-maintenance-priority-high";

            case "URGENT":
                return "tenant-maintenance-priority-urgent";

            default:
                return "";
        }
    };

    const formatStatus = (status) => {
        if (!status) {
            return "-";
        }

        return status
            .replace(/_/g, " ")
            .toLowerCase()
            .replace(/\b\w/g, (char) =>
                char.toUpperCase()
            );
    };

    const formatPriority = (priority) => {
        if (!priority) {
            return "-";
        }

        return (
            priority.charAt(0) +
            priority.slice(1).toLowerCase()
        );
    };

    const formatDate = (date) => {
        if (!date) {
            return "-";
        }

        const parts = String(date).split("-");

        if (parts.length === 3) {
            return `${parts[2]}-${parts[1]}-${parts[0]}`;
        }

        return date;
    };

    const handleRetry = () => {
        loadMaintenanceRequests();
    };

    const handleView = (id) => {
    navigate(`/tenant/maintenance/${id}`);
};

    const clearFilters = () => {
        setSearchTerm("");
        setStatusFilter("ALL");
        setPriorityFilter("ALL");
    };

    const openCount = maintenanceRequests.filter(
        (request) => request.status === "OPEN"
    ).length;

    const inProgressCount = maintenanceRequests.filter(
        (request) => request.status === "IN_PROGRESS"
    ).length;

    const resolvedCount = maintenanceRequests.filter(
        (request) => request.status === "RESOLVED"
    ).length;

    const closedCount = maintenanceRequests.filter(
        (request) => request.status === "CLOSED"
    ).length;

    if (loading) {
        return (
            <div className="tenant-maintenance-page">
                <div className="tenant-maintenance-header">
                    <div>
                        <div className="tenant-maintenance-skeleton title"></div>
                        <div className="tenant-maintenance-skeleton subtitle"></div>
                    </div>
                </div>

                <div className="tenant-maintenance-summary-grid">
                    {[1, 2, 3, 4, 5].map((item) => (
                        <div
                            className="tenant-maintenance-summary-skeleton"
                            key={item}
                        >
                            <div className="skeleton-line small"></div>
                            <div className="skeleton-line large"></div>
                        </div>
                    ))}
                </div>

                <div className="tenant-maintenance-table-card">
                    <div className="tenant-maintenance-loading">
                        <div className="tenant-maintenance-spinner"></div>
                        <p>Loading maintenance requests...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="tenant-maintenance-page">

            {/* Header */}
            <div className="tenant-maintenance-header">
                <div>
                    <div className="tenant-maintenance-breadcrumb">
                        Tenant / Maintenance
                    </div>

                    <h1>Maintenance Requests</h1>

                    <p>
                        Track and manage maintenance requests
                        for your rented property.
                    </p>
                </div>

                <button
                    type="button"
                    className="tenant-maintenance-create-btn"
                   onClick={() =>
    navigate("/tenant/maintenance/new")
}
                >
                    <span>+</span>
                    New Request
                </button>
            </div>

            {/* Error */}
            {error && (
                <div className="tenant-maintenance-error">
                    <div>
                        <strong>
                            Unable to load maintenance requests
                        </strong>

                        <p>{error}</p>
                    </div>

                    <button
                        type="button"
                        onClick={handleRetry}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Summary */}
            <div className="tenant-maintenance-summary-grid">

                <div className="tenant-maintenance-summary-card">
                    <span>Total Requests</span>
                    <strong>
                        {maintenanceRequests.length}
                    </strong>
                </div>

                <div className="tenant-maintenance-summary-card open">
                    <span>Open</span>
                    <strong>{openCount}</strong>
                </div>

                <div className="tenant-maintenance-summary-card progress">
                    <span>In Progress</span>
                    <strong>{inProgressCount}</strong>
                </div>

                <div className="tenant-maintenance-summary-card resolved">
                    <span>Resolved</span>
                    <strong>{resolvedCount}</strong>
                </div>

                <div className="tenant-maintenance-summary-card closed">
                    <span>Closed</span>
                    <strong>{closedCount}</strong>
                </div>
            </div>

            {/* Filters */}
            <div className="tenant-maintenance-filter-card">

                <div className="tenant-maintenance-search">
                    <span className="search-icon">⌕</span>

                    <input
                        type="text"
                        placeholder="Search by request, title or property..."
                        value={searchTerm}
                        onChange={(event) =>
                            setSearchTerm(event.target.value)
                        }
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(event) =>
                        setStatusFilter(event.target.value)
                    }
                >
                    <option value="ALL">
                        All Statuses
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
                    onChange={(event) =>
                        setPriorityFilter(event.target.value)
                    }
                >
                    <option value="ALL">
                        All Priorities
                    </option>

                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                </select>

                {(searchTerm ||
                    statusFilter !== "ALL" ||
                    priorityFilter !== "ALL") && (
                    <button
                        type="button"
                        className="tenant-maintenance-clear-btn"
                        onClick={clearFilters}
                    >
                        Clear
                    </button>
                )}
            </div>

            {/* Empty */}
            {paginatedRequests.length === 0 ? (
                <div className="tenant-maintenance-empty">

                    <div className="tenant-maintenance-empty-icon">
                        🔧
                    </div>

                    {maintenanceRequests.length === 0 ? (
                        <>
                            <h2>No Maintenance Requests</h2>

                            <p>
                                You haven't submitted any
                                maintenance requests yet.
                            </p>

                            <button
                                type="button"
                               onClick={() =>
    navigate("/tenant/maintenance/new")
}
                            >
                                Create Your First Request
                            </button>
                        </>
                    ) : (
                        <>
                            <h2>No Matching Requests</h2>

                            <p>
                                No maintenance requests match
                                your current filters.
                            </p>

                            <button
                                type="button"
                                onClick={clearFilters}
                            >
                                Clear Filters
                            </button>
                        </>
                    )}
                </div>
            ) : (
                <>
                    {/* Desktop Table */}
                    <div className="tenant-maintenance-table-card">

                        <div className="tenant-maintenance-table-wrapper">
                            <table className="tenant-maintenance-table">

                                <thead>
                                    <tr>
                                        <th>Request</th>
                                        <th>Property</th>
                                        <th>Category</th>
                                        <th>Priority</th>
                                        <th>Reported</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {paginatedRequests.map(
                                        (request) => (
                                            <tr key={request.id}>

                                                <td>
                                                    <div className="request-info">
                                                        <strong>
                                                            #{request.id}
                                                        </strong>

                                                        <span>
                                                            {request.title}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="property-info">
                                                        {request.propertyName ||
                                                            `Property #${request.propertyId}`}
                                                    </div>
                                                </td>

                                                <td>
                                                    <span className="category-text">
                                                        {request.category
                                                            ? request.category
                                                                .replace(
                                                                    /_/g,
                                                                    " "
                                                                )
                                                                .toLowerCase()
                                                                .replace(
                                                                    /\b\w/g,
                                                                    (
                                                                        char
                                                                    ) =>
                                                                        char.toUpperCase()
                                                                )
                                                            : "-"}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span
                                                        className={`tenant-maintenance-priority ${getPriorityClass(
                                                            request.priority
                                                        )}`}
                                                    >
                                                        {formatPriority(
                                                            request.priority
                                                        )}
                                                    </span>
                                                </td>

                                                <td>
                                                    {formatDate(
                                                        request.reportedDate
                                                    )}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`tenant-maintenance-status ${getStatusClass(
                                                            request.status
                                                        )}`}
                                                    >
                                                        {formatStatus(
                                                            request.status
                                                        )}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        className="tenant-maintenance-view-btn"
                                                        onClick={() =>
                                                            handleView(
                                                                request.id
                                                            )
                                                        }
                                                    >
                                                        View
                                                    </button>
                                                </td>

                                            </tr>
                                        )
                                    )}
                                </tbody>

                            </table>
                        </div>
                    </div>

                    {/* Mobile Cards */}
                    <div className="tenant-maintenance-mobile-list">

                        {paginatedRequests.map(
                            (request) => (
                                <div
                                    className="tenant-maintenance-mobile-card"
                                    key={request.id}
                                >
                                    <div className="mobile-card-top">
                                        <div>
                                            <span className="mobile-request-id">
                                                #{request.id}
                                            </span>

                                            <h3>
                                                {request.title}
                                            </h3>
                                        </div>

                                        <span
                                            className={`tenant-maintenance-status ${getStatusClass(
                                                request.status
                                            )}`}
                                        >
                                            {formatStatus(
                                                request.status
                                            )}
                                        </span>
                                    </div>

                                    <div className="mobile-card-property">
                                        <span>Property</span>
                                        <strong>
                                            {request.propertyName ||
                                                `Property #${request.propertyId}`}
                                        </strong>
                                    </div>

                                    <div className="mobile-card-grid">

                                        <div>
                                            <span>Category</span>
                                            <strong>
                                                {request.category
                                                    ? request.category.replace(
                                                        /_/g,
                                                        " "
                                                    )
                                                    : "-"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Priority</span>

                                            <strong
                                                className={`tenant-maintenance-priority ${getPriorityClass(
                                                    request.priority
                                                )}`}
                                            >
                                                {formatPriority(
                                                    request.priority
                                                )}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Reported</span>
                                            <strong>
                                                {formatDate(
                                                    request.reportedDate
                                                )}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Resolved</span>
                                            <strong>
                                                {formatDate(
                                                    request.resolvedDate
                                                )}
                                            </strong>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        className="mobile-view-btn"
                                        onClick={() =>
                                            handleView(
                                                request.id
                                            )
                                        }
                                    >
                                        View Request
                                    </button>
                                </div>
                            )
                        )}

                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="tenant-maintenance-pagination">

                            <button
                                type="button"
                                disabled={currentPage === 1}
                                onClick={() =>
                                    setCurrentPage(
                                        (page) =>
                                            page - 1
                                    )
                                }
                            >
                                Previous
                            </button>

                            <div className="page-numbers">
                                {Array.from(
                                    {
                                        length: totalPages,
                                    },
                                    (_, index) =>
                                        index + 1
                                ).map((page) => (
                                    <button
                                        type="button"
                                        key={page}
                                        className={
                                            currentPage ===
                                            page
                                                ? "active"
                                                : ""
                                        }
                                        onClick={() =>
                                            setCurrentPage(
                                                page
                                            )
                                        }
                                    >
                                        {page}
                                    </button>
                                ))}
                            </div>

                            <button
                                type="button"
                                disabled={
                                    currentPage ===
                                    totalPages
                                }
                                onClick={() =>
                                    setCurrentPage(
                                        (page) =>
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
        </div>
    );
};

export default Maintenance;