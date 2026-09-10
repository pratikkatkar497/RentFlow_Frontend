import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    getLeaseById,
    activateLease,
    terminateLease
} from "../../../services/leaseService";

import "./LeaseDetails.css";

const LeaseDetails = () => {

    const { id } = useParams();
    const navigate = useNavigate();

    const [lease, setLease] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState(false);
    const [showTerminateConfirm, setShowTerminateConfirm] =
        useState(false);

    useEffect(() => {
        loadLease();
    }, [id]);

    const loadLease = async () => {

        try {
            setLoading(true);
            setError("");

            const response = await getLeaseById(id);

            console.log("Lease details response:", response);

            setLease(response?.data || response);

        } catch (err) {

            console.error("Failed to load lease:", err);

            setError(
                err.response?.data?.message ||
                "Failed to load lease details."
            );

        } finally {
            setLoading(false);
        }
    };

    const handleActivate = async () => {

        try {

            setActionLoading(true);
            setError("");

            await activateLease(id);

            await loadLease();

        } catch (err) {

            console.error("Failed to activate lease:", err);

            setError(
                err.response?.data?.message ||
                "Failed to activate lease."
            );

        } finally {
            setActionLoading(false);
        }
    };

    const handleTerminate = async () => {

        try {

            setActionLoading(true);
            setError("");

            await terminateLease(id);

            setShowTerminateConfirm(false);

            await loadLease();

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

    const formatCurrency = (value) => {

        if (value === null || value === undefined) {
            return "—";
        }

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(value);
    };

    const formatDate = (date) => {

        if (!date) {
            return "—";
        }

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const calculateDuration = () => {

        if (!lease?.startDate || !lease?.endDate) {
            return "—";
        }

        const start = new Date(lease.startDate);
        const end = new Date(lease.endDate);

        const days = Math.ceil(
            (end - start) / (1000 * 60 * 60 * 24)
        );

        if (days <= 0) {
            return "—";
        }

        const months = Math.floor(days / 30);
        const remainingDays = days % 30;

        if (months > 0 && remainingDays > 0) {
            return `${months} months ${remainingDays} days`;
        }

        if (months > 0) {
            return `${months} months`;
        }

        return `${days} days`;
    };

    const getStatusClass = (status) => {

        switch (status) {

            case "ACTIVE":
                return "lease-status-active";

            case "TERMINATED":
                return "lease-status-terminated";

            case "EXPIRED":
                return "lease-status-expired";

            case "PENDING":
                return "lease-status-pending";

            default:
                return "lease-status-default";
        }
    };

    if (loading) {
        return (
            <div className="lease-details-page">
                <div className="lease-details-loading">
                    Loading lease details...
                </div>
            </div>
        );
    }

    if (error && !lease) {
        return (
            <div className="lease-details-page">

                <div className="lease-details-error">
                    <h2>Unable to load lease</h2>

                    <p>{error}</p>

                    <button
                        type="button"
                        onClick={() => navigate("/leases")}
                    >
                        ← Back to Leases
                    </button>
                </div>

            </div>
        );
    }

    if (!lease) {
        return (
            <div className="lease-details-page">

                <div className="lease-details-empty">
                    <h2>Lease not found</h2>

                    <p>
                        The requested lease could not be found.
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/leases")}
                    >
                        ← Back to Leases
                    </button>
                </div>

            </div>
        );
    }

    return (
        <div className="lease-details-page">

            <div className="lease-details-header">

                <div>

                    <button
                        type="button"
                        className="lease-back-btn"
                        onClick={() => navigate("/leases")}
                    >
                        ← Back to Leases
                    </button>

                    <div className="lease-title-row">

                        <div>
                            <h1>
                                Lease #{lease.id}
                            </h1>

                            <p>
                                Lease agreement details
                            </p>
                        </div>

                        <span
                            className={`lease-status ${getStatusClass(
                                lease.status
                            )}`}
                        >
                            {lease.status}
                        </span>

                    </div>

                </div>

                <div className="lease-header-actions">

{lease.status !== "TERMINATED" && (
    <button
        type="button"
        className="lease-edit-btn"
        onClick={() => navigate(`/leases/${lease.id}/edit`)}
    >
        Edit Lease
    </button>
)}
                    {lease.status === "PENDING" && (
                        <button
                            type="button"
                            className="lease-activate-btn"
                            onClick={handleActivate}
                            disabled={actionLoading}
                        >
                            {actionLoading
                                ? "Activating..."
                                : "Activate Lease"}
                        </button>
                    )}

                    {lease.status === "ACTIVE" && (
                        <button
                            type="button"
                            className="lease-terminate-btn"
                            onClick={() =>
                                setShowTerminateConfirm(true)
                            }
                            disabled={actionLoading}
                        >
                            Terminate Lease
                        </button>
                    )}

                </div>

            </div>

            {error && (
                <div className="lease-inline-error">
                    {error}
                </div>
            )}

            <div className="lease-details-grid">

                <section className="lease-info-card">

                    <div className="lease-card-header">
                        <h2>Property Information</h2>
                    </div>

                    <div className="lease-info-content">

                        <div className="lease-info-item">
                            <span>Property</span>
                            <strong>
                                {lease.propertyName || "—"}
                            </strong>
                        </div>

                        <div className="lease-info-item">
                            <span>Property ID</span>
                            <strong>
                                {lease.propertyId || "—"}
                            </strong>
                        </div>

                    </div>

                </section>

                <section className="lease-info-card">

                    <div className="lease-card-header">
                        <h2>Tenant Information</h2>
                    </div>

                    <div className="lease-info-content">

                        <div className="lease-info-item">
                            <span>Tenant</span>
                            <strong>
                                {lease.tenantName || "—"}
                            </strong>
                        </div>

                        <div className="lease-info-item">
                            <span>Tenant ID</span>
                            <strong>
                                {lease.tenantId || "—"}
                            </strong>
                        </div>

                    </div>

                </section>

                <section className="lease-info-card">

                    <div className="lease-card-header">
                        <h2>Financial Details</h2>
                    </div>

                    <div className="lease-info-content">

                        <div className="lease-info-item">
                            <span>Monthly Rent</span>
                            <strong>
                                {formatCurrency(
                                    lease.monthlyRent
                                )}
                            </strong>
                        </div>

                        <div className="lease-info-item">
                            <span>Security Deposit</span>
                            <strong>
                                {formatCurrency(
                                    lease.securityDeposit
                                )}
                            </strong>
                        </div>

                    </div>

                </section>

                <section className="lease-info-card">

                    <div className="lease-card-header">
                        <h2>Lease Period</h2>
                    </div>

                    <div className="lease-info-content">

                        <div className="lease-info-item">
                            <span>Start Date</span>
                            <strong>
                                {formatDate(
                                    lease.startDate
                                )}
                            </strong>
                        </div>

                        <div className="lease-info-item">
                            <span>End Date</span>
                            <strong>
                                {formatDate(
                                    lease.endDate
                                )}
                            </strong>
                        </div>

                        <div className="lease-info-item">
                            <span>Duration</span>
                            <strong>
                                {calculateDuration()}
                            </strong>
                        </div>

                    </div>

                </section>

            </div>

            {showTerminateConfirm && (

                <div className="lease-modal-overlay">

                    <div className="lease-confirm-modal">

                        <h2>Terminate Lease?</h2>

                        <p>
                            Are you sure you want to terminate
                            Lease #{lease.id}? This action will
                            mark the lease as terminated and make
                            the property available again.
                        </p>

                        <div className="lease-modal-actions">

                            <button
                                type="button"
                                className="lease-modal-cancel"
                                onClick={() =>
                                    setShowTerminateConfirm(false)
                                }
                                disabled={actionLoading}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="lease-modal-confirm"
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

export default LeaseDetails;