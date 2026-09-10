import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    getLeases,
    terminateLease
} from "../../../services/leaseService";

import "./Leases.css";

const Leases = () => {

    const navigate = useNavigate();

    const [leases, setLeases] = useState([]);
    const [filteredLeases, setFilteredLeases] = useState([]);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showTerminateModal, setShowTerminateModal] = useState(false);
    const [selectedLease, setSelectedLease] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);

    const [page, setPage] = useState(0);
const [pageSize] = useState(10);
const [totalPages, setTotalPages] = useState(0);

    useEffect(() => {
    loadLeases();
}, [page]);

const loadLeases = async () => {
    try {
        setLoading(true);
        setError("");

        const response = await getLeases(page, pageSize);

        console.log("GET /leases response:", response);

        const pageData = response?.data || response;

        if (Array.isArray(pageData)) {
            setLeases(pageData);
            setTotalPages(1);
        } else {
            setLeases(pageData?.content || []);
            setTotalPages(pageData?.totalPages || 0);
        }

    } catch (err) {
        console.error("Failed to load leases:", err);

        setError(
            err.response?.data?.message ||
            "Failed to load leases."
        );

        setLeases([]);
        setTotalPages(0);
    } finally {
        setLoading(false);
    }
};

 useEffect(() => {

    let result = Array.isArray(leases)
        ? [...leases]
        : [];

    if (search.trim()) {

        const searchText = search.toLowerCase();

        result = result.filter((lease) =>
            String(lease.id).includes(searchText) ||
            lease.tenantName?.toLowerCase().includes(searchText) ||
            lease.propertyName?.toLowerCase().includes(searchText)
        );
    }

    if (statusFilter !== "ALL") {
        result = result.filter(
            (lease) => lease.status === statusFilter
        );
    }

    setFilteredLeases(result);

}, [leases, search, statusFilter]);

    const openTerminateModal = (lease) => {
        setSelectedLease(lease);
        setShowTerminateModal(true);
    };

    const closeTerminateModal = () => {
        if (actionLoading) return;

        setSelectedLease(null);
        setShowTerminateModal(false);
    };

    const handleTerminate = async () => {

        if (!selectedLease) return;

        try {

            setActionLoading(true);

            await terminateLease(selectedLease.id);

            setShowTerminateModal(false);
            setSelectedLease(null);

            await loadLeases();

        } catch (err) {

            console.error("Failed to terminate lease:", err);

            setError(
                err.response?.data?.message ||
                "Failed to terminate lease."
            );

        } finally {
            setActionLoading(false);
        }
    };

    const formatDate = (date) => {

        if (!date) return "-";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const getStatusClass = (status) => {

        switch (status) {

            case "ACTIVE":
                return "status-active";

            case "EXPIRED":
                return "status-expired";

            case "TERMINATED":
                return "status-terminated";

            case "EXPIRING":
                return "status-expiring";

            default:
                return "";
        }
    };

    return (
        <div className="leases-page">

            {/* Header */}
            <div className="leases-header">

                <div>
                    <h1>Leases</h1>

                    <p>
                        Manage your property leases and rental agreements.
                    </p>
                </div>

                <button
                    className="create-lease-btn"
                    onClick={() => navigate("/leases/new")}
                >
                    + Create Lease
                </button>

            </div>

            {/* Error */}
            {error && (
                <div className="lease-error">

                    <span>{error}</span>

                    <button onClick={loadLeases}>
                        Retry
                    </button>

                </div>
            )}

            {/* Filters */}
            <div className="lease-filters">

                <input
                    type="text"
                    placeholder="Search lease, tenant or property..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                >
                    <option value="ALL">All Status</option>
                    <option value="ACTIVE">Active</option>
                    <option value="EXPIRING">Expiring</option>
                    <option value="EXPIRED">Expired</option>
                    <option value="TERMINATED">Terminated</option>
                </select>

            </div>

            {/* Loading */}
            {loading ? (

                <div className="lease-table-container">

                    <div className="lease-loading">
                        Loading leases...
                    </div>

                </div>

            ) : filteredLeases.length === 0 ? (

                <div className="lease-empty">

                    <h3>No leases found</h3>

                    <p>
                        {search || statusFilter !== "ALL"
                            ? "Try changing your search or filters."
                            : "Create your first lease to get started."}
                    </p>

                    {!search && statusFilter === "ALL" && (
                        <button
                            onClick={() => navigate("/leases/new")}
                        >
                            Create Lease
                        </button>
                    )}

                </div>

            ) : (

                <div className="lease-table-container">

                    <table className="lease-table">

                        <thead>
                            <tr>
                                <th>Lease ID</th>
                                <th>Tenant</th>
                                <th>Property</th>
                                <th>Period</th>
                                <th>Monthly Rent</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {filteredLeases.map((lease) => (

                                <tr key={lease.id}>

                                    <td>
                                        <strong>
                                            #{lease.id}
                                        </strong>
                                    </td>

                                    <td>
                                        {lease.tenantName || "-"}
                                    </td>

                                    <td>
                                        {lease.propertyName || "-"}
                                    </td>

                                    <td>
                                        {formatDate(lease.startDate)}
                                        {" - "}
                                        {formatDate(lease.endDate)}
                                    </td>

                                    <td>
                                        ₹
                                        {Number(
                                            lease.monthlyRent || 0
                                        ).toLocaleString("en-IN")}
                                    </td>

                                    <td>

                                        <span
                                            className={`lease-status ${getStatusClass(
                                                lease.status
                                            )}`}
                                        >
                                            {lease.status}
                                        </span>

                                    </td>

                                    <td>

                                        <div className="lease-actions">

                                            <button
                                                className="view-btn"
                                                onClick={() =>
                                                    navigate(
                                                        `/leases/${lease.id}`
                                                    )
                                                }
                                            >
                                                View
                                            </button>

                                            {lease.status === "ACTIVE" && (
                                                <button
                                                    className="terminate-btn"
                                                    onClick={() =>
                                                        openTerminateModal(
                                                            lease
                                                        )
                                                    }
                                                >
                                                    Terminate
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

            {totalPages > 1 && (
    <div className="lease-pagination">

        <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((prev) => prev - 1)}
        >
            Previous
        </button>

        <span>
            Page {page + 1} of {totalPages}
        </span>

        <button
            type="button"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((prev) => prev + 1)}
        >
            Next
        </button>

    </div>
)}

            {/* Terminate Confirmation */}
            {showTerminateModal && selectedLease && (

                <div className="modal-overlay">

                    <div className="terminate-modal">

                        <h2>Terminate Lease?</h2>

                        <p>
                            Are you sure you want to terminate the lease
                            for{" "}
                            <strong>
                                {selectedLease.tenantName}
                            </strong>
                            {" "}at{" "}
                            <strong>
                                {selectedLease.propertyName}
                            </strong>
                            ?
                        </p>

                        <p className="warning-text">
                            This action will mark the lease as TERMINATED
                            and make the property available again.
                        </p>

                        <div className="modal-actions">

                            <button
                                className="cancel-btn"
                                onClick={closeTerminateModal}
                                disabled={actionLoading}
                            >
                                Cancel
                            </button>

                            <button
                                className="confirm-terminate-btn"
                                onClick={handleTerminate}
                                disabled={actionLoading}
                            >
                                {actionLoading
                                    ? "Terminating..."
                                    : "Terminate Lease"}
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
};

export default Leases;