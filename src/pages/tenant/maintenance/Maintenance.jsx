
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    ArrowRight,
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    Clock3,
    Filter,
    Plus,
    RefreshCw,
    Search,
    Wrench,
    X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { getAllMaintenance } from "../../../services/maintenanceService";
import "./Maintenance.css";

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
    { value: "ALL", label: "All statuses" },
    { value: "OPEN", label: "Open" },
    { value: "IN_PROGRESS", label: "In Progress" },
    { value: "RESOLVED", label: "Resolved" },
    { value: "CLOSED", label: "Closed" },
];

const PRIORITY_OPTIONS = [
    { value: "ALL", label: "All priorities" },
    { value: "LOW", label: "Low" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HIGH", label: "High" },
    { value: "URGENT", label: "Urgent" },
];

const unwrapMaintenanceResponse = (response) => {
    if (!response) return [];

    if (response.success === false) {
        throw new Error(response.message || "Unable to load maintenance requests.");
    }

    let data = response.data ?? response;

    if (data?.success === false) {
        throw new Error(data.message || "Unable to load maintenance requests.");
    }

    if (data?.data !== undefined) {
        data = data.data;
    }

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.items)) return data.items;

    return [];
};

const formatLabel = (value) => {
    if (!value) return "—";

    return String(value)
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/\b\w/g, (character) => character.toUpperCase());
};

const formatDate = (value) => {
    if (!value) return "—";

    const raw = String(value);
    const dateOnly = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    const date = dateOnly
        ? new Date(
              Number(dateOnly[1]),
              Number(dateOnly[2]) - 1,
              Number(dateOnly[3])
          )
        : new Date(raw);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getStatusClass = (status) => {
    switch (String(status || "").toUpperCase()) {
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

const getPropertyName = (request) =>
    request?.propertyName ||
    (request?.propertyId ? `Property #${request.propertyId}` : "Property unavailable");

const Maintenance = () => {
    const navigate = useNavigate();

    const [maintenanceRequests, setMaintenanceRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [priorityFilter, setPriorityFilter] = useState("ALL");
    const [currentPage, setCurrentPage] = useState(1);

    const requestIdRef = useRef(0);
    const mountedRef = useRef(false);

    const loadMaintenanceRequests = useCallback(
        async (isRefresh = false) => {
            const requestId = ++requestIdRef.current;

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            try {
                const response = await getAllMaintenance();
                const records = unwrapMaintenanceResponse(response);

                if (!mountedRef.current || requestId !== requestIdRef.current) {
                    return;
                }

                setMaintenanceRequests(
                    records.filter(
                        (record) => record && typeof record === "object"
                    )
                );
            } catch (err) {
                if (!mountedRef.current || requestId !== requestIdRef.current) {
                    return;
                }

                setError(
                    err?.response?.data?.message ||
                        err?.message ||
                        "Unable to load maintenance requests. Please try again."
                );
            } finally {
                if (mountedRef.current && requestId === requestIdRef.current) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        },
        []
    );

    useEffect(() => {
        mountedRef.current = true;
        loadMaintenanceRequests();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [loadMaintenanceRequests]);

    const filteredRequests = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();

        return maintenanceRequests.filter((request) => {
            const matchesSearch =
                !search ||
                [
                    request.id,
                    request.title,
                    request.propertyName,
                    request.propertyId,
                    request.category,
                    request.description,
                ].some((value) =>
                    String(value ?? "").toLowerCase().includes(search)
                );

            const matchesStatus =
                statusFilter === "ALL" ||
                String(request.status || "").toUpperCase() === statusFilter;

            const matchesPriority =
                priorityFilter === "ALL" ||
                String(request.priority || "").toUpperCase() === priorityFilter;

            return matchesSearch && matchesStatus && matchesPriority;
        });
    }, [maintenanceRequests, searchTerm, statusFilter, priorityFilter]);

    const summary = useMemo(() => {
        const counts = {
            total: maintenanceRequests.length,
            open: 0,
            progress: 0,
            resolved: 0,
            closed: 0,
        };

        maintenanceRequests.forEach((request) => {
            switch (String(request.status || "").toUpperCase()) {
                case "OPEN":
                    counts.open += 1;
                    break;
                case "IN_PROGRESS":
                    counts.progress += 1;
                    break;
                case "RESOLVED":
                    counts.resolved += 1;
                    break;
                case "CLOSED":
                    counts.closed += 1;
                    break;
                default:
                    break;
            }
        });

        return counts;
    }, [maintenanceRequests]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredRequests.length / PAGE_SIZE)
    );

    const paginatedRequests = useMemo(() => {
        const start = (currentPage - 1) * PAGE_SIZE;
        return filteredRequests.slice(start, start + PAGE_SIZE);
    }, [filteredRequests, currentPage]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter, priorityFilter]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const hasActiveFilters =
        searchTerm.trim() !== "" ||
        statusFilter !== "ALL" ||
        priorityFilter !== "ALL";

    const clearFilters = () => {
        setSearchTerm("");
        setStatusFilter("ALL");
        setPriorityFilter("ALL");
        setCurrentPage(1);
    };

    const handleView = (id) => {
        if (id !== null && id !== undefined) {
            navigate(`/tenant/maintenance/${id}`);
        }
    };

    const handleCreate = () => {
        navigate("/tenant/maintenance/new");
    };

    const renderStatus = (status) => (
        <span className={`tenant-maintenance-status ${getStatusClass(status)}`}>
            {formatLabel(status)}
        </span>
    );

    const renderPriority = (priority) => (
        <span className={`tenant-maintenance-priority ${getPriorityClass(priority)}`}>
            <span className="priority-indicator" />
            {formatLabel(priority)}
        </span>
    );

    if (loading) {
        return (
            <main className="tenant-maintenance-page">
                <div className="tenant-maintenance-header">
                    <div className="tenant-maintenance-heading">
                        <div className="maintenance-skeleton skeleton-eyebrow" />
                        <div className="maintenance-skeleton skeleton-heading" />
                        <div className="maintenance-skeleton skeleton-description" />
                    </div>
                    <div className="maintenance-skeleton skeleton-action" />
                </div>

                <div className="tenant-maintenance-summary-grid">
                    {Array.from({ length: 5 }).map((_, index) => (
                        <div className="maintenance-summary-skeleton" key={index}>
                            <div className="maintenance-skeleton skeleton-summary-label" />
                            <div className="maintenance-skeleton skeleton-summary-value" />
                        </div>
                    ))}
                </div>

                <div className="maintenance-list-skeleton">
                    <div className="maintenance-skeleton skeleton-toolbar" />
                    {Array.from({ length: 5 }).map((_, index) => (
                        <div className="maintenance-skeleton skeleton-table-row" key={index} />
                    ))}
                </div>
            </main>
        );
    }

    return (
        <main className="tenant-maintenance-page">
            <header className="tenant-maintenance-header">
                <div className="tenant-maintenance-heading">
                    <div className="tenant-maintenance-breadcrumb">
                        Tenant <span>/</span> Maintenance
                    </div>
                    <h1>Maintenance Requests</h1>
                    <p>
                        Submit and track repair or maintenance requests for your
                        rented property.
                    </p>
                </div>

                <button
                    type="button"
                    className="tenant-maintenance-create-btn"
                    onClick={handleCreate}
                >
                    <Plus size={18} />
                    <span>New Request</span>
                </button>
            </header>

            {error && (
                <div className="tenant-maintenance-error" role="alert">
                    <div className="maintenance-error-icon">
                        <AlertCircle size={19} />
                    </div>
                    <div className="maintenance-error-content">
                        <strong>Unable to load maintenance requests</strong>
                        <p>{error}</p>
                    </div>
                    <button
                        type="button"
                        className="maintenance-retry-btn"
                        onClick={() => loadMaintenanceRequests()}
                    >
                        <RefreshCw size={15} />
                        Retry
                    </button>
                </div>
            )}

            <section className="tenant-maintenance-summary-grid" aria-label="Maintenance request summary">
                <article className="tenant-maintenance-summary-card summary-total">
                    <div className="maintenance-summary-top">
                        <span>Total Requests</span>
                        <div className="maintenance-summary-icon">
                            <ClipboardList size={18} />
                        </div>
                    </div>
                    <strong>{summary.total}</strong>
                    <small>All submitted requests</small>
                </article>

                <article className="tenant-maintenance-summary-card summary-open">
                    <div className="maintenance-summary-top">
                        <span>Open</span>
                        <div className="maintenance-summary-icon">
                            <AlertCircle size={18} />
                        </div>
                    </div>
                    <strong>{summary.open}</strong>
                    <small>Awaiting action</small>
                </article>

                <article className="tenant-maintenance-summary-card summary-progress">
                    <div className="maintenance-summary-top">
                        <span>In Progress</span>
                        <div className="maintenance-summary-icon">
                            <Wrench size={18} />
                        </div>
                    </div>
                    <strong>{summary.progress}</strong>
                    <small>Being worked on</small>
                </article>

                <article className="tenant-maintenance-summary-card summary-resolved">
                    <div className="maintenance-summary-top">
                        <span>Resolved</span>
                        <div className="maintenance-summary-icon">
                            <CheckCircle2 size={18} />
                        </div>
                    </div>
                    <strong>{summary.resolved}</strong>
                    <small>Work completed</small>
                </article>

                <article className="tenant-maintenance-summary-card summary-closed">
                    <div className="maintenance-summary-top">
                        <span>Closed</span>
                        <div className="maintenance-summary-icon">
                            <Clock3 size={18} />
                        </div>
                    </div>
                    <strong>{summary.closed}</strong>
                    <small>Requests closed</small>
                </article>
            </section>

            <section className="tenant-maintenance-toolbar">
                <div className="maintenance-toolbar-heading">
                    <div>
                        <h2>Your Requests</h2>
                        <p>
                            {filteredRequests.length}{" "}
                            {filteredRequests.length === 1 ? "request" : "requests"} found
                        </p>
                    </div>
                    <button
                        type="button"
                        className="maintenance-refresh-btn"
                        onClick={() => loadMaintenanceRequests(true)}
                        disabled={refreshing}
                        aria-label="Refresh maintenance requests"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "is-spinning" : ""}
                        />
                        <span>{refreshing ? "Refreshing" : "Refresh"}</span>
                    </button>
                </div>

                <div className="tenant-maintenance-filter-card">
                    <label className="maintenance-search">
                        <Search size={17} />
                        <input
                            type="search"
                            placeholder="Search by title, property, category..."
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            aria-label="Search maintenance requests"
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                className="maintenance-clear-search"
                                onClick={() => setSearchTerm("")}
                                aria-label="Clear search"
                            >
                                <X size={15} />
                            </button>
                        )}
                    </label>

                    <label className="maintenance-select-wrap">
                        <Filter size={15} />
                        <select
                            value={statusFilter}
                            onChange={(event) => setStatusFilter(event.target.value)}
                            aria-label="Filter by status"
                        >
                            {STATUS_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="maintenance-select-wrap">
                        <select
                            value={priorityFilter}
                            onChange={(event) => setPriorityFilter(event.target.value)}
                            aria-label="Filter by priority"
                        >
                            {PRIORITY_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </label>

                    {hasActiveFilters && (
                        <button
                            type="button"
                            className="maintenance-clear-filters"
                            onClick={clearFilters}
                        >
                            <X size={15} />
                            Clear
                        </button>
                    )}
                </div>
            </section>

            {paginatedRequests.length === 0 ? (
                <section className="tenant-maintenance-empty">
                    <div className="maintenance-empty-icon">
                        <Wrench size={27} />
                    </div>

                    {maintenanceRequests.length === 0 ? (
                        <>
                            <h2>No maintenance requests yet</h2>
                            <p>
                                If something needs attention in your property,
                                create a request and track its progress here.
                            </p>
                            <button
                                type="button"
                                className="tenant-maintenance-create-btn"
                                onClick={handleCreate}
                            >
                                <Plus size={17} />
                                Create your first request
                            </button>
                        </>
                    ) : (
                        <>
                            <h2>No matching requests</h2>
                            <p>
                                Try changing your search or filters to find the
                                maintenance request you are looking for.
                            </p>
                            <button
                                type="button"
                                className="maintenance-empty-clear-btn"
                                onClick={clearFilters}
                            >
                                Clear filters
                            </button>
                        </>
                    )}
                </section>
            ) : (
                <>
                    <section className="tenant-maintenance-table-card">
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
                                        <th aria-label="Actions" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedRequests.map((request) => (
                                        <tr key={request.id}>
                                            <td>
                                                <div className="maintenance-request-cell">
                                                    <span className="maintenance-request-id">
                                                        #{request.id}
                                                    </span>
                                                    <strong>{request.title || "Untitled request"}</strong>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="maintenance-property-name">
                                                    {getPropertyName(request)}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="maintenance-category">
                                                    {formatLabel(request.category)}
                                                </span>
                                            </td>
                                            <td>{renderPriority(request.priority)}</td>
                                            <td>
                                                <span className="maintenance-date">
                                                    {formatDate(request.reportedDate)}
                                                </span>
                                            </td>
                                            <td>{renderStatus(request.status)}</td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className="maintenance-view-btn"
                                                    onClick={() => handleView(request.id)}
                                                >
                                                    View
                                                    <ArrowRight size={14} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section className="tenant-maintenance-mobile-list">
                        {paginatedRequests.map((request) => (
                            <article
                                className="tenant-maintenance-mobile-card"
                                key={request.id}
                            >
                                <div className="maintenance-mobile-card-header">
                                    <div className="maintenance-mobile-title">
                                        <span className="maintenance-request-id">
                                            REQUEST #{request.id}
                                        </span>
                                        <h3>{request.title || "Untitled request"}</h3>
                                    </div>
                                    {renderStatus(request.status)}
                                </div>

                                <div className="maintenance-mobile-property">
                                    <span>Property</span>
                                    <strong>{getPropertyName(request)}</strong>
                                </div>

                                <div className="maintenance-mobile-meta">
                                    <div>
                                        <span>Category</span>
                                        <strong>{formatLabel(request.category)}</strong>
                                    </div>
                                    <div>
                                        <span>Priority</span>
                                        {renderPriority(request.priority)}
                                    </div>
                                    <div>
                                        <span>Reported</span>
                                        <strong>
                                            <CalendarDays size={13} />
                                            {formatDate(request.reportedDate)}
                                        </strong>
                                    </div>
                                    <div>
                                        <span>Resolved</span>
                                        <strong>{formatDate(request.resolvedDate)}</strong>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    className="maintenance-mobile-view-btn"
                                    onClick={() => handleView(request.id)}
                                >
                                    View request details
                                    <ArrowRight size={16} />
                                </button>
                            </article>
                        ))}
                    </section>

                    {totalPages > 1 && (
                        <nav className="tenant-maintenance-pagination" aria-label="Maintenance request pagination">
                            <span className="maintenance-pagination-info">
                                Page {currentPage} of {totalPages}
                            </span>

                            <div className="maintenance-pagination-controls">
                                <button
                                    type="button"
                                    disabled={currentPage === 1}
                                    onClick={() => setCurrentPage((page) => page - 1)}
                                >
                                    Previous
                                </button>

                                {Array.from({ length: totalPages }, (_, index) => index + 1)
                                    .filter(
                                        (page) =>
                                            page === 1 ||
                                            page === totalPages ||
                                            Math.abs(page - currentPage) <= 1
                                    )
                                    .map((page, index, pages) => (
                                        <span className="maintenance-page-number-wrap" key={page}>
                                            {index > 0 && page - pages[index - 1] > 1 && (
                                                <span className="maintenance-page-ellipsis">…</span>
                                            )}
                                            <button
                                                type="button"
                                                className={currentPage === page ? "active" : ""}
                                                aria-current={currentPage === page ? "page" : undefined}
                                                onClick={() => setCurrentPage(page)}
                                            >
                                                {page}
                                            </button>
                                        </span>
                                    ))}

                                <button
                                    type="button"
                                    disabled={currentPage === totalPages}
                                    onClick={() => setCurrentPage((page) => page + 1)}
                                >
                                    Next
                                </button>
                            </div>
                        </nav>
                    )}
                </>
            )}
        </main>
    );
};

export default Maintenance;
