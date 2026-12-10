
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    AlertTriangle,
    Ban,
    Building2,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Eye,
    FileSearch,
    FileText,
    IndianRupee,
    Plus,
    RefreshCw,
    Search,
    UserRound,
    X,
} from "lucide-react";

import {
    getLeases,
    terminateLease,
} from "../../../services/leaseService";

import "./Leases.css";

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
    { value: "ALL", label: "All statuses" },
    { value: "ACTIVE", label: "Active" },
    { value: "EXPIRING", label: "Expiring" },
    { value: "EXPIRED", label: "Expired" },
    { value: "TERMINATED", label: "Terminated" },
];

const getErrorMessage = (error, fallback) =>
    error?.response?.data?.message ||
    error?.message ||
    fallback;

const getStatusClass = (status) => {
    switch (status) {
        case "ACTIVE":
            return "status-active";
        case "EXPIRING":
            return "status-expiring";
        case "EXPIRED":
            return "status-expired";
        case "TERMINATED":
            return "status-terminated";
        default:
            return "status-unknown";
    }
};

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatCurrency = (value) => {
    const amount = Number(value);

    if (!Number.isFinite(amount)) return "₹0";

    return `₹${amount.toLocaleString("en-IN", {
        maximumFractionDigits: 0,
    })}`;
};

const getLeasePageData = (response) => {
    const data = response?.data ?? response;

    if (Array.isArray(data)) {
        return {
            leases: data,
            totalPages: 1,
            totalElements: data.length,
        };
    }

    const leases = Array.isArray(data?.content)
        ? data.content
        : [];

    return {
        leases,
        totalPages: Number(data?.totalPages) || 0,
        totalElements: Number(data?.totalElements) || leases.length,
    };
};

const Leases = () => {
    const navigate = useNavigate();
    const requestIdRef = useRef(0);

    const [leases, setLeases] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    const [selectedLease, setSelectedLease] = useState(null);
    const [showTerminateModal, setShowTerminateModal] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    const loadLeases = useCallback(async ({ silent = false } = {}) => {
        const requestId = ++requestIdRef.current;

        try {
            if (!silent) {
                setLoading(true);
            }

            setError("");

            const response = await getLeases(page, PAGE_SIZE);

            // Ignore outdated requests.
            if (requestId !== requestIdRef.current) return;

            const result = getLeasePageData(response);

            setLeases(result.leases);
            setTotalPages(result.totalPages);
            setTotalElements(result.totalElements);
        } catch (err) {
            if (requestId !== requestIdRef.current) return;

            setError(getErrorMessage(err, "Failed to load leases."));
            setLeases([]);
            setTotalPages(0);
            setTotalElements(0);
        } finally {
            if (requestId === requestIdRef.current && !silent) {
                setLoading(false);
            }
        }
    }, [page]);

    useEffect(() => {
        loadLeases();

        return () => {
            requestIdRef.current += 1;
        };
    }, [loadLeases]);

    const filteredLeases = useMemo(() => {
        const searchText = search.trim().toLowerCase();

        return leases.filter((lease) => {
            const matchesSearch =
                !searchText ||
                String(lease.id ?? "").toLowerCase().includes(searchText) ||
                String(lease.tenantName ?? "").toLowerCase().includes(searchText) ||
                String(lease.propertyName ?? "").toLowerCase().includes(searchText);

            const matchesStatus =
                statusFilter === "ALL" ||
                lease.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [leases, search, statusFilter]);

    const openTerminateModal = useCallback((lease) => {
        if (actionLoading) return;

        setSelectedLease(lease);
        setShowTerminateModal(true);
    }, [actionLoading]);

    const closeTerminateModal = useCallback(() => {
        if (actionLoading) return;

        setShowTerminateModal(false);
        setSelectedLease(null);
    }, [actionLoading]);

    const handleTerminate = async () => {
        if (!selectedLease || actionLoading) return;

        try {
            setActionLoading(true);
            setError("");

            await terminateLease(selectedLease.id);

            setShowTerminateModal(false);
            setSelectedLease(null);

            await loadLeases({ silent: true });
        } catch (err) {
            setError(
                getErrorMessage(err, "Failed to terminate the lease.")
            );
        } finally {
            setActionLoading(false);
        }
    };

    const handlePageChange = (nextPage) => {
        if (
            nextPage < 0 ||
            nextPage >= totalPages ||
            nextPage === page
        ) {
            return;
        }

        setPage(nextPage);
    };

    const handleCreateLease = () => {
        navigate("/leases/new");
    };

    const hasActiveFilters = search.trim() !== "" || statusFilter !== "ALL";

    const clearFilters = () => {
        setSearch("");
        setStatusFilter("ALL");
    };

    return (
        <div className="leases-page">
            <div className="leases-header">
                <div className="leases-heading">
                    <div className="leases-heading-icon">
                        <FileText size={22} />
                    </div>

                    <div>
                        <h1>Leases</h1>
                        <p>
                            Manage rental agreements, lease periods and tenant occupancy.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    className="create-lease-btn"
                    onClick={handleCreateLease}
                >
                    <Plus size={18} />
                    <span>Create Lease</span>
                </button>
            </div>

            {error && (
                <div className="lease-error" role="alert">
                    <div className="lease-error-content">
                        <AlertTriangle size={19} />
                        <span>{error}</span>
                    </div>

                    <button
                        type="button"
                        onClick={() => loadLeases()}
                        disabled={loading}
                    >
                        <RefreshCw size={15} />
                        Retry
                    </button>
                </div>
            )}

            <section className="lease-toolbar">
                <div className="lease-toolbar-top">
                    <div>
                        <h2>All leases</h2>
                        <p>
                            {loading
                                ? "Loading lease records..."
                                : `Showing ${filteredLeases.length} of ${leases.length} leases on this page`}
                        </p>
                    </div>

                    <div className="lease-record-count">
                        <FileText size={16} />
                        <span>
                            {totalElements.toLocaleString("en-IN")} total records
                        </span>
                    </div>
                </div>

                <div className="lease-filters">
                    <div className="lease-search">
                        <Search size={18} />

                        <input
                            type="search"
                            placeholder="Search by lease ID, tenant or property..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            aria-label="Search leases"
                        />

                        {search && (
                            <button
                                type="button"
                                className="lease-search-clear"
                                onClick={() => setSearch("")}
                                aria-label="Clear search"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    <div className="lease-status-filter">
                        <select
                            value={statusFilter}
                            onChange={(event) => setStatusFilter(event.target.value)}
                            aria-label="Filter leases by status"
                        >
                            {STATUS_OPTIONS.map((option) => (
                                <option
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {hasActiveFilters && (
                        <button
                            type="button"
                            className="lease-clear-filters"
                            onClick={clearFilters}
                        >
                            <X size={15} />
                            Clear filters
                        </button>
                    )}
                </div>
            </section>

            <section className="lease-results">
                {loading ? (
                    <div className="lease-loading">
                        <div className="lease-spinner" />
                        <h3>Loading leases</h3>
                        <p>Please wait while we fetch your lease records.</p>
                    </div>
                ) : filteredLeases.length === 0 ? (
                    <div className="lease-empty">
                        <div className="lease-empty-icon">
                            {hasActiveFilters ? (
                                <FileSearch size={30} />
                            ) : (
                                <FileText size={30} />
                            )}
                        </div>

                        <h3>
                            {hasActiveFilters
                                ? "No matching leases"
                                : "No leases yet"}
                        </h3>

                        <p>
                            {hasActiveFilters
                                ? "We couldn't find any leases matching your search or selected status."
                                : "Create your first lease to start managing rental agreements."}
                        </p>

                        {hasActiveFilters ? (
                            <button
                                type="button"
                                className="lease-empty-secondary"
                                onClick={clearFilters}
                            >
                                Clear filters
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="lease-empty-primary"
                                onClick={handleCreateLease}
                            >
                                <Plus size={17} />
                                Create Lease
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="lease-table-container">
                        <table className="lease-table">
                            <thead>
                                <tr>
                                    <th>Lease</th>
                                    <th>Tenant</th>
                                    <th>Property</th>
                                    <th>Lease period</th>
                                    <th>Monthly rent</th>
                                    <th>Status</th>
                                    <th className="lease-actions-heading">Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredLeases.map((lease) => (
                                    <tr key={lease.id}>
                                        <td data-label="Lease">
                                            <div className="lease-id-cell">
                                                <span className="lease-id-icon">
                                                    <FileText size={16} />
                                                </span>

                                                <div>
                                                    <strong>#{lease.id}</strong>
                                                    <span>Lease ID</span>
                                                </div>
                                            </div>
                                        </td>

                                        <td data-label="Tenant">
                                            <div className="lease-person-cell">
                                                <span className="lease-cell-icon">
                                                    <UserRound size={16} />
                                                </span>
                                                <span className="lease-primary-text">
                                                    {lease.tenantName || "—"}
                                                </span>
                                            </div>
                                        </td>

                                        <td data-label="Property">
                                            <div className="lease-property-cell">
                                                <span className="lease-cell-icon">
                                                    <Building2 size={16} />
                                                </span>
                                                <span className="lease-primary-text">
                                                    {lease.propertyName || "—"}
                                                </span>
                                            </div>
                                        </td>

                                        <td data-label="Lease period">
                                            <div className="lease-period-cell">
                                                <CalendarDays size={16} />
                                                <div>
                                                    <strong>
                                                        {formatDate(lease.startDate)}
                                                    </strong>
                                                    <span>
                                                        to {formatDate(lease.endDate)}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        <td data-label="Monthly rent">
                                            <div className="lease-rent-cell">
                                                <IndianRupee size={16} />
                                                <strong>
                                                    {formatCurrency(lease.monthlyRent)}
                                                </strong>
                                                <span>/ month</span>
                                            </div>
                                        </td>

                                        <td data-label="Status">
                                            <span
                                                className={`lease-status ${getStatusClass(
                                                    lease.status
                                                )}`}
                                            >
                                                <span className="lease-status-dot" />
                                                {lease.status || "UNKNOWN"}
                                            </span>
                                        </td>

                                        <td data-label="Actions">
                                            <div className="lease-actions">
                                                <button
                                                    type="button"
                                                    className="view-btn"
                                                    onClick={() =>
                                                        navigate(`/leases/${lease.id}`)
                                                    }
                                                    aria-label={`View lease ${lease.id}`}
                                                >
                                                    <Eye size={16} />
                                                    <span>View</span>
                                                </button>

                                                {lease.status === "ACTIVE" && (
                                                    <button
                                                        type="button"
                                                        className="terminate-btn"
                                                        onClick={() =>
                                                            openTerminateModal(lease)
                                                        }
                                                        disabled={actionLoading}
                                                        aria-label={`Terminate lease ${lease.id}`}
                                                    >
                                                        <Ban size={15} />
                                                        <span>Terminate</span>
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {!loading && totalPages > 1 && (
                <div className="lease-pagination">
                    <span className="lease-pagination-info">
                        Page <strong>{page + 1}</strong> of{" "}
                        <strong>{totalPages}</strong>
                    </span>

                    <div className="lease-pagination-actions">
                        <button
                            type="button"
                            onClick={() => handlePageChange(page - 1)}
                            disabled={page === 0}
                        >
                            <ChevronLeft size={17} />
                            Previous
                        </button>

                        <button
                            type="button"
                            onClick={() => handlePageChange(page + 1)}
                            disabled={page >= totalPages - 1}
                        >
                            Next
                            <ChevronRight size={17} />
                        </button>
                    </div>
                </div>
            )}

            {showTerminateModal && selectedLease && (
                <div
                    className="lease-modal-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeTerminateModal();
                        }
                    }}
                >
                    <div
                        className="terminate-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="terminate-lease-title"
                    >
                        <div className="lease-modal-icon">
                            <AlertTriangle size={24} />
                        </div>

                        <button
                            type="button"
                            className="lease-modal-close"
                            onClick={closeTerminateModal}
                            disabled={actionLoading}
                            aria-label="Close confirmation"
                        >
                            <X size={19} />
                        </button>

                        <h2 id="terminate-lease-title">
                            Terminate this lease?
                        </h2>

                        <p className="lease-modal-description">
                            Are you sure you want to terminate the lease for{" "}
                            <strong>{selectedLease.tenantName || "this tenant"}</strong>
                            {" "}at{" "}
                            <strong>{selectedLease.propertyName || "this property"}</strong>?
                        </p>

                        <div className="warning-text">
                            <AlertTriangle size={17} />
                            <span>
                                This will mark the lease as TERMINATED and make its
                                assigned unit available again, according to the
                                existing lease termination workflow.
                            </span>
                        </div>

                        <div className="modal-actions">
                            <button
                                type="button"
                                className="cancel-btn"
                                onClick={closeTerminateModal}
                                disabled={actionLoading}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="confirm-terminate-btn"
                                onClick={handleTerminate}
                                disabled={actionLoading}
                            >
                                {actionLoading ? (
                                    <>
                                        <span className="lease-button-spinner" />
                                        Terminating...
                                    </>
                                ) : (
                                    <>
                                        <Ban size={16} />
                                        Terminate Lease
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Leases;
