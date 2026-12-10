
import { useCallback, useEffect, useRef, useState } from "react";
import {
    Building2,
    CalendarDays,
    CheckCircle2,
    ChevronRight,
    FileText,
    Home,
    IndianRupee,
    RefreshCw,
    User,
    Wallet,
    XCircle
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { getMyActiveLease } from "../../../services/leaseService";
import "./MyLease.css";

const MyLease = () => {
    const navigate = useNavigate();

    const requestControllerRef = useRef(null);

    const [lease, setLease] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const fetchLease = useCallback(async (isRefresh = false) => {
        // Cancel any previous request before starting another.
        requestControllerRef.current?.abort();

        const controller = new AbortController();
        requestControllerRef.current = controller;
        const { signal } = controller;

        const isCurrentRequest = () =>
            !signal.aborted &&
            requestControllerRef.current === controller;

        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await getMyActiveLease({ signal });

            if (!isCurrentRequest()) return;

            if (!response?.success) {
                throw new Error(
                    response?.message || "Unable to fetch lease details."
                );
            }

            setLease(response.data || null);
        } catch (err) {
            if (
                !isCurrentRequest() ||
                signal.aborted ||
                err?.name === "AbortError" ||
                err?.code === "ERR_CANCELED"
            ) {
                return;
            }

            console.error("Failed to fetch tenant lease:", err);

            if (err.response?.status === 401) {
                setError("Your session has expired. Please login again.");
            } else if (err.response?.status === 403) {
                setError("You are not authorized to view this lease.");
            } else if (err.response?.status === 404) {
                setLease(null);
                setError("");
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load your lease details."
                );
            }
        } finally {
            if (isCurrentRequest()) {
                setLoading(false);
                setRefreshing(false);
                requestControllerRef.current = null;
            }
        }
    }, []);

    useEffect(() => {
        fetchLease();

        return () => {
            requestControllerRef.current?.abort();
            requestControllerRef.current = null;
        };
    }, [fetchLease]);

    const formatCurrency = (value) => {
        if (
            value === null ||
            value === undefined ||
            value === "" ||
            Number.isNaN(Number(value))
        ) {
            return "—";
        }

        return `₹${Number(value).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        })}`;
    };

    const formatDate = (dateString) => {
        if (!dateString) {
            return "—";
        }

        const parts = dateString.split("-");

        if (parts.length !== 3) {
            return "—";
        }

        const [year, month, day] = parts;

        const date = new Date(
            Number(year),
            Number(month) - 1,
            Number(day)
        );

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const getDaysRemaining = (endDate) => {
        if (!endDate) {
            return null;
        }

        const parts = endDate.split("-");

        if (parts.length !== 3) {
            return null;
        }

        const [year, month, day] = parts;

        const end = new Date(
            Number(year),
            Number(month) - 1,
            Number(day)
        );

        const today = new Date();

        today.setHours(0, 0, 0, 0);
        end.setHours(0, 0, 0, 0);

        const difference = end.getTime() - today.getTime();

        return Math.ceil(
            difference / (1000 * 60 * 60 * 24)
        );
    };

    const getLeaseStatusClass = (status) => {
        switch (status) {
            case "ACTIVE":
                return "lease-status-active";

            case "DRAFT":
                return "lease-status-draft";

            case "TERMINATED":
                return "lease-status-terminated";

            case "EXPIRED":
                return "lease-status-expired";

            default:
                return "lease-status-default";
        }
    };

    const getLeaseStatusLabel = (status) => {
        if (!status) {
            return "Unknown";
        }

        return status
            .toLowerCase()
            .replace(/_/g, " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const getRemainingLabel = () => {
        const days = getDaysRemaining(lease?.endDate);

        if (days === null) {
            return "—";
        }

        if (days < 0) {
            return "Expired";
        }

        if (days === 0) {
            return "Ends today";
        }

        if (days === 1) {
            return "1 day remaining";
        }

        return `${days} days remaining`;
    };

    const getRemainingClass = () => {
        const days = getDaysRemaining(lease?.endDate);

        if (days === null) {
            return "";
        }

        if (days <= 7) {
            return "lease-expiry-warning";
        }

        if (days <= 30) {
            return "lease-expiry-attention";
        }

        return "lease-expiry-safe";
    };

    const getProgressPercentage = () => {
        if (!lease?.startDate || !lease?.endDate) {
            return 0;
        }

        const startParts = lease.startDate.split("-");
        const endParts = lease.endDate.split("-");

        if (
            startParts.length !== 3 ||
            endParts.length !== 3
        ) {
            return 0;
        }

        const start = new Date(
            Number(startParts[0]),
            Number(startParts[1]) - 1,
            Number(startParts[2])
        );

        const end = new Date(
            Number(endParts[0]),
            Number(endParts[1]) - 1,
            Number(endParts[2])
        );

        const today = new Date();

        start.setHours(0, 0, 0, 0);
        end.setHours(0, 0, 0, 0);
        today.setHours(0, 0, 0, 0);

        const total = end.getTime() - start.getTime();

        if (total <= 0) {
            return 100;
        }

        const elapsed = today.getTime() - start.getTime();

        const percentage = (elapsed / total) * 100;

        return Math.min(100, Math.max(0, percentage));
    };

    if (loading) {
        return (
            <div className="my-lease-page">
                <div className="my-lease-header">
                    <div>
                        <div className="lease-skeleton skeleton-title"></div>
                        <div className="lease-skeleton skeleton-subtitle"></div>
                    </div>

                    <div className="lease-skeleton skeleton-button"></div>
                </div>

                <div className="lease-skeleton-overview">
                    <div className="lease-skeleton skeleton-icon"></div>

                    <div className="lease-skeleton-content">
                        <div className="lease-skeleton skeleton-small"></div>
                        <div className="lease-skeleton skeleton-hero-title"></div>
                        <div className="lease-skeleton skeleton-hero-text"></div>
                    </div>
                </div>

                <div className="lease-skeleton-grid">
                    <div className="lease-skeleton-panel">
                        <div className="lease-skeleton skeleton-panel-title"></div>
                        <div className="lease-skeleton skeleton-row"></div>
                        <div className="lease-skeleton skeleton-row"></div>
                        <div className="lease-skeleton skeleton-row"></div>
                    </div>

                    <div className="lease-skeleton-panel">
                        <div className="lease-skeleton skeleton-panel-title"></div>
                        <div className="lease-skeleton skeleton-row"></div>
                        <div className="lease-skeleton skeleton-row"></div>
                        <div className="lease-skeleton skeleton-row"></div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="my-lease-page">
            {/* HEADER */}
            <div className="my-lease-header">
                <div>
                    <h1>My Lease</h1>
                    <p>
                        View your current rental agreement and lease details.
                    </p>
                </div>

                <button
                    type="button"
                    className="lease-refresh-btn"
                    onClick={() => fetchLease(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={17}
                        className={refreshing ? "refresh-spinning" : ""}
                    />

                    <span>
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </span>
                </button>
            </div>

            {/* ERROR */}
            {error && (
                <div className="lease-error-state">
                    <div className="lease-error-icon">
                        <XCircle size={28} />
                    </div>

                    <div className="lease-error-content">
                        <h3>Unable to load lease</h3>
                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={() => fetchLease()}
                        >
                            Try Again
                        </button>
                    </div>
                </div>
            )}

            {/* NO ACTIVE LEASE */}
            {!error && !lease && (
                <div className="lease-empty-state">
                    <div className="lease-empty-icon">
                        <FileText size={34} />
                    </div>

                    <h2>No Active Lease</h2>

                    <p>
                        You currently don't have an active lease associated
                        with your tenant account.
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/tenant/property")}
                    >
                        View My Property
                    </button>
                </div>
            )}

            {/* LEASE */}
            {!error && lease && (
                <>
                    {/* OVERVIEW */}
                    <section className="lease-overview-card">
                        <div className="lease-overview-icon">
                            <FileText size={29} />
                        </div>

                        <div className="lease-overview-main">
                            <div className="lease-overview-title-row">
                                <div>
                                    <span className="lease-eyebrow">
                                        Current Lease
                                    </span>

                                    <h2>{lease.propertyName}</h2>
                                </div>

                                <span
                                    className={`lease-status-badge ${getLeaseStatusClass(
                                        lease.status
                                    )}`}
                                >
                                    <CheckCircle2 size={14} />
                                    {getLeaseStatusLabel(lease.status)}
                                </span>
                            </div>

                            <p className="lease-overview-description">
                                Your current rental agreement for{" "}
                                <strong>{lease.propertyName}</strong>.
                            </p>

                            <div className="lease-overview-meta">
                                <span>
                                    <CalendarDays size={15} />
                                    {formatDate(lease.startDate)}
                                </span>

                                <span className="lease-meta-separator">
                                    →
                                </span>

                                <span>
                                    <CalendarDays size={15} />
                                    {formatDate(lease.endDate)}
                                </span>

                                <span
                                    className={`lease-remaining ${getRemainingClass()}`}
                                >
                                    {getRemainingLabel()}
                                </span>
                            </div>
                        </div>
                    </section>

                    {/* FINANCIAL CARDS */}
                    <section className="lease-financial-grid">
                        <div className="lease-financial-card">
                            <div className="lease-financial-icon rent">
                                <IndianRupee size={19} />
                            </div>

                            <div>
                                <span>Monthly Rent</span>

                                <strong>
                                    {formatCurrency(lease.monthlyRent)}
                                </strong>

                                <small>
                                    Rental amount per month
                                </small>
                            </div>
                        </div>

                        <div className="lease-financial-card">
                            <div className="lease-financial-icon deposit">
                                <Wallet size={19} />
                            </div>

                            <div>
                                <span>Security Deposit</span>

                                <strong>
                                    {formatCurrency(lease.securityDeposit)}
                                </strong>

                                <small>
                                    Lease security deposit
                                </small>
                            </div>
                        </div>
                    </section>

                    {/* MAIN INFORMATION */}
                    <div className="lease-content-grid">
                        {/* LEASE INFORMATION */}
                        <section className="lease-panel">
                            <div className="lease-panel-header">
                                <div className="lease-panel-icon">
                                    <FileText size={18} />
                                </div>

                                <div>
                                    <h3>Lease Information</h3>
                                    <p>
                                        Details of your rental agreement
                                    </p>
                                </div>
                            </div>

                            <div className="lease-details-list">
                                <div className="lease-detail-row">
                                    <span>Lease ID</span>
                                    <strong>
                                        #{lease.id ?? "—"}
                                    </strong>
                                </div>

                                <div className="lease-detail-row">
                                    <span>Property</span>
                                    <strong>
                                        {lease.propertyName || "—"}
                                    </strong>
                                </div>

                                <div className="lease-detail-row">
                                    <span>Tenant</span>
                                    <strong>
                                        {lease.tenantName || "—"}
                                    </strong>
                                </div>

                                <div className="lease-detail-row">
                                    <span>Lease Start</span>
                                    <strong>
                                        {formatDate(lease.startDate)}
                                    </strong>
                                </div>

                                <div className="lease-detail-row">
                                    <span>Lease End</span>
                                    <strong>
                                        {formatDate(lease.endDate)}
                                    </strong>
                                </div>

                                <div className="lease-detail-row">
                                    <span>Status</span>

                                    <strong>
                                        <span
                                            className={`lease-inline-status ${getLeaseStatusClass(
                                                lease.status
                                            )}`}
                                        >
                                            {getLeaseStatusLabel(lease.status)}
                                        </span>
                                    </strong>
                                </div>
                            </div>
                        </section>

                        {/* PROPERTY */}
                        <section className="lease-panel">
                            <div className="lease-panel-header">
                                <div className="lease-panel-icon property">
                                    <Building2 size={18} />
                                </div>

                                <div>
                                    <h3>Rental Property</h3>
                                    <p>
                                        Property linked to this lease
                                    </p>
                                </div>
                            </div>

                            <div className="lease-property-card">
                                <div className="lease-property-icon">
                                    <Home size={21} />
                                </div>

                                <div>
                                    <span>Property</span>

                                    <strong>
                                        {lease.propertyName || "—"}
                                    </strong>

                                    <small>
                                        Property ID:{" "}
                                        {lease.propertyId ?? "—"}
                                    </small>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="lease-property-link"
                                onClick={() =>
                                    navigate("/tenant/property")
                                }
                            >
                                <span>View property details</span>
                                <ChevronRight size={16} />
                            </button>
                        </section>
                    </div>

                    {/* TIMELINE */}
                    <section className="lease-timeline-panel">
                        <div className="lease-panel-header">
                            <div className="lease-panel-icon timeline">
                                <CalendarDays size={18} />
                            </div>

                            <div>
                                <h3>Lease Timeline</h3>
                                <p>
                                    Progress of your current lease period
                                </p>
                            </div>
                        </div>

                        <div className="lease-timeline">
                            <div className="timeline-date start">
                                <div className="timeline-dot">
                                    <CheckCircle2 size={14} />
                                </div>

                                <div>
                                    <span>Lease Started</span>
                                    <strong>
                                        {formatDate(lease.startDate)}
                                    </strong>
                                </div>
                            </div>

                            <div className="timeline-progress">
                                <div className="timeline-track">
                                    <div
                                        className="timeline-fill"
                                        style={{
                                            width: `${getProgressPercentage()}%`
                                        }}
                                    ></div>
                                </div>

                                <span>
                                    {Math.round(getProgressPercentage())}
                                    % elapsed
                                </span>
                            </div>

                            <div className="timeline-date end">
                                <div className="timeline-dot">
                                    <CalendarDays size={14} />
                                </div>

                                <div>
                                    <span>Lease Ends</span>
                                    <strong>
                                        {formatDate(lease.endDate)}
                                    </strong>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* QUICK ACTIONS */}
                    <section className="lease-quick-actions">
                        <div className="lease-quick-heading">
                            <div>
                                <h3>Quick Actions</h3>
                                <p>
                                    Access other rental management sections
                                </p>
                            </div>
                        </div>

                        <div className="lease-actions-grid">
                            <button
                                type="button"
                                onClick={() =>
                                    navigate("/tenant/payments")
                                }
                            >
                                <div className="lease-action-icon payment">
                                    <IndianRupee size={18} />
                                </div>

                                <div>
                                    <strong>Payments</strong>
                                    <span>
                                        View rent and payment history
                                    </span>
                                </div>

                                <ChevronRight size={17} />
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    navigate("/tenant/maintenance")
                                }
                            >
                                <div className="lease-action-icon maintenance">
                                    <Building2 size={18} />
                                </div>

                                <div>
                                    <strong>Maintenance</strong>
                                    <span>
                                        View maintenance requests
                                    </span>
                                </div>

                                <ChevronRight size={17} />
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    navigate("/tenant/property")
                                }
                            >
                                <div className="lease-action-icon property">
                                    <Home size={18} />
                                </div>

                                <div>
                                    <strong>My Property</strong>
                                    <span>
                                        View property information
                                    </span>
                                </div>

                                <ChevronRight size={17} />
                            </button>
                        </div>
                    </section>

                    {/* LEASE FOOTER */}
                    <div className="lease-footer-info">
                        <User size={14} />

                        <span>
                            This lease is associated with{" "}
                            <strong>
                                {lease.tenantName || "your tenant account"}
                            </strong>
                            .
                        </span>
                    </div>
                </>
            )}
        </div>
    );
};

export default MyLease;
