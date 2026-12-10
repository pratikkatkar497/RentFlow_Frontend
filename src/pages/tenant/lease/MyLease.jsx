
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Building2,
    CalendarDays,
    CheckCircle2,
    ChevronRight,
    Clock3,
    FileText,
    Home,
    IndianRupee,
    RefreshCw,
    User,
    Wallet,
    XCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { getMyActiveLease } from "../../../services/leaseService";
import "./MyLease.css";

const getDate = (value) => {
    if (!value) return null;

    // Parse date-only values locally to avoid timezone shifts.
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [year, month, day] = value.split("-").map(Number);
        const date = new Date(year, month - 1, day);

        return Number.isNaN(date.getTime()) ? null : date;
    }

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value) => {
    const date = getDate(value);

    if (!date) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatCurrency = (value) => {
    if (
        value === null ||
        value === undefined ||
        value === "" ||
        !Number.isFinite(Number(value))
    ) {
        return "—";
    }

    return `₹${Number(value).toLocaleString("en-IN", {
        maximumFractionDigits: 2,
    })}`;
};

const getDaysRemaining = (endDate) => {
    const end = getDate(endDate);

    if (!end) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    return Math.ceil((end.getTime() - today.getTime()) / 86400000);
};

const getProgressPercentage = (startDate, endDate) => {
    const start = getDate(startDate);
    const end = getDate(endDate);

    if (!start || !end) return 0;

    const today = new Date();
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    const total = end.getTime() - start.getTime();

    if (total <= 0) {
        return today >= end ? 100 : 0;
    }

    const elapsed = today.getTime() - start.getTime();

    return Math.min(100, Math.max(0, (elapsed / total) * 100));
};

const getStatusClass = (status) => {
    switch (String(status || "").toUpperCase()) {
        case "ACTIVE":
            return "lease-status-active";
        case "DRAFT":
        case "PENDING":
            return "lease-status-draft";
        case "TERMINATED":
            return "lease-status-terminated";
        case "EXPIRED":
            return "lease-status-expired";
        default:
            return "lease-status-default";
    }
};

const getStatusLabel = (status) => {
    if (!status) return "Unknown";

    return String(status)
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (character) => character.toUpperCase());
};

const getErrorMessage = (error) => {
    const status = error?.response?.status;

    if (status === 401) {
        return "Your session has expired. Please log in again.";
    }

    if (status === 403) {
        return "You are not authorized to view this lease.";
    }

    return (
        error?.response?.data?.message ||
        error?.message ||
        "Unable to load your lease details. Please try again."
    );
};

const MyLease = () => {
    const navigate = useNavigate();

    const [lease, setLease] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const requestIdRef = useRef(0);
    const mountedRef = useRef(false);

    const fetchLease = useCallback(async (isRefresh = false) => {
        const requestId = ++requestIdRef.current;

        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await getMyActiveLease();

            if (requestId !== requestIdRef.current) return;

            if (response?.success === false) {
                throw new Error(
                    response?.message || "Unable to fetch lease details."
                );
            }

            const leaseData = response?.data ?? response ?? null;

            setLease(
                leaseData && typeof leaseData === "object" ? leaseData : null
            );
        } catch (err) {
            if (requestId !== requestIdRef.current) return;

            if (err?.response?.status === 404) {
                setLease(null);
                setError("");
            } else {
                setError(getErrorMessage(err));
            }

            console.error("Failed to fetch tenant lease:", err);
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        fetchLease();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [fetchLease]);

    const daysRemaining = useMemo(
        () => getDaysRemaining(lease?.endDate),
        [lease?.endDate]
    );

    const progressPercentage = useMemo(
        () => getProgressPercentage(lease?.startDate, lease?.endDate),
        [lease?.startDate, lease?.endDate]
    );

    const remainingLabel = useMemo(() => {
        if (daysRemaining === null) return "End date unavailable";
        if (daysRemaining < 0) return "Lease period ended";
        if (daysRemaining === 0) return "Ends today";
        if (daysRemaining === 1) return "1 day remaining";

        return `${daysRemaining} days remaining`;
    }, [daysRemaining]);

    const remainingClass = useMemo(() => {
        if (daysRemaining === null) return "";
        if (daysRemaining <= 7) return "lease-expiry-warning";
        if (daysRemaining <= 30) return "lease-expiry-attention";

        return "lease-expiry-safe";
    }, [daysRemaining]);

    const showSkeleton = loading && !lease;

    if (showSkeleton) {
        return (
            <main className="my-lease-page">
                <div className="my-lease-header">
                    <div>
                        <div className="lease-skeleton skeleton-title" />
                        <div className="lease-skeleton skeleton-subtitle" />
                    </div>
                    <div className="lease-skeleton skeleton-button" />
                </div>

                <div className="lease-skeleton-overview">
                    <div className="lease-skeleton skeleton-icon" />
                    <div className="lease-skeleton-content">
                        <div className="lease-skeleton skeleton-small" />
                        <div className="lease-skeleton skeleton-hero-title" />
                        <div className="lease-skeleton skeleton-hero-text" />
                    </div>
                </div>

                <div className="lease-skeleton-grid">
                    {[1, 2].map((item) => (
                        <div className="lease-skeleton-panel" key={item}>
                            <div className="lease-skeleton skeleton-panel-title" />
                            <div className="lease-skeleton skeleton-row" />
                            <div className="lease-skeleton skeleton-row" />
                            <div className="lease-skeleton skeleton-row" />
                        </div>
                    ))}
                </div>
            </main>
        );
    }

    return (
        <main className="my-lease-page">
            <header className="my-lease-header">
                <div>
                    <span className="my-lease-eyebrow">TENANT PORTAL</span>
                    <h1>My Lease</h1>
                    <p>
                        View your rental agreement, lease period, and financial
                        details in one place.
                    </p>
                </div>

                <button
                    type="button"
                    className="lease-refresh-btn"
                    onClick={() => fetchLease(true)}
                    disabled={refreshing}
                    aria-label="Refresh lease details"
                >
                    <RefreshCw
                        size={16}
                        className={refreshing ? "refresh-spinning" : ""}
                    />
                    <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
                </button>
            </header>

            {error && (
                <section className="lease-error-state" role="alert">
                    <div className="lease-error-icon">
                        <XCircle size={24} />
                    </div>

                    <div className="lease-error-content">
                        <h3>Unable to load lease</h3>
                        <p>{error}</p>
                    </div>

                    <button
                        type="button"
                        onClick={() => fetchLease()}
                        disabled={loading}
                    >
                        Try again
                    </button>
                </section>
            )}

            {!error && !lease && (
                <section className="lease-empty-state">
                    <div className="lease-empty-icon">
                        <FileText size={34} />
                    </div>

                    <span className="lease-empty-eyebrow">LEASE INFORMATION</span>
                    <h2>No Active Lease</h2>
                    <p>
                        There is currently no active lease associated with your
                        tenant account. Your lease details will appear here
                        once an active lease is assigned to you.
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/tenant/property")}
                    >
                        View My Property
                        <ChevronRight size={17} />
                    </button>
                </section>
            )}

            {!error && lease && (
                <>
                    <section className="lease-overview-card">
                        <div className="lease-overview-icon">
                            <FileText size={28} />
                        </div>

                        <div className="lease-overview-main">
                            <div className="lease-overview-title-row">
                                <div className="lease-overview-heading">
                                    <span className="lease-eyebrow">
                                        CURRENT RENTAL AGREEMENT
                                    </span>
                                    <h2>{lease.propertyName || "My Property"}</h2>
                                </div>

                                <span
                                    className={`lease-status-badge ${getStatusClass(
                                        lease.status
                                    )}`}
                                >
                                    <CheckCircle2 size={14} />
                                    {getStatusLabel(lease.status)}
                                </span>
                            </div>

                            <p className="lease-overview-description">
                                Your current rental agreement and lease
                                information.
                            </p>

                            <div className="lease-overview-meta">
                                <span>
                                    <CalendarDays size={15} />
                                    {formatDate(lease.startDate)}
                                </span>

                                <span className="lease-meta-separator">→</span>

                                <span>
                                    <CalendarDays size={15} />
                                    {formatDate(lease.endDate)}
                                </span>

                                {daysRemaining !== null && (
                                    <span
                                        className={`lease-remaining ${remainingClass}`}
                                    >
                                        <Clock3 size={13} />
                                        {remainingLabel}
                                    </span>
                                )}
                            </div>
                        </div>
                    </section>

                    <section className="lease-financial-grid">
                        <article className="lease-financial-card">
                            <div className="lease-financial-icon rent">
                                <IndianRupee size={20} />
                            </div>

                            <div className="lease-financial-content">
                                <span>Monthly Rent</span>
                                <strong>{formatCurrency(lease.monthlyRent)}</strong>
                                <small>Rental amount per month</small>
                            </div>
                        </article>

                        <article className="lease-financial-card">
                            <div className="lease-financial-icon deposit">
                                <Wallet size={20} />
                            </div>

                            <div className="lease-financial-content">
                                <span>Security Deposit</span>
                                <strong>
                                    {formatCurrency(lease.securityDeposit)}
                                </strong>
                                <small>Lease security deposit</small>
                            </div>
                        </article>
                    </section>

                    <div className="lease-content-grid">
                        <section className="lease-panel">
                            <div className="lease-panel-header">
                                <div className="lease-panel-icon">
                                    <FileText size={18} />
                                </div>
                                <div>
                                    <h3>Lease Information</h3>
                                    <p>Your rental agreement details</p>
                                </div>
                            </div>

                            <div className="lease-details-list">
                                <div className="lease-detail-row">
                                    <span>Lease ID</span>
                                    <strong>#{lease.id ?? "—"}</strong>
                                </div>

                                <div className="lease-detail-row">
                                    <span>Property</span>
                                    <strong title={lease.propertyName || "—"}>
                                        {lease.propertyName || "—"}
                                    </strong>
                                </div>

                                <div className="lease-detail-row">
                                    <span>Tenant</span>
                                    <strong title={lease.tenantName || "—"}>
                                        {lease.tenantName || "—"}
                                    </strong>
                                </div>

                                <div className="lease-detail-row">
                                    <span>Lease Start</span>
                                    <strong>{formatDate(lease.startDate)}</strong>
                                </div>

                                <div className="lease-detail-row">
                                    <span>Lease End</span>
                                    <strong>{formatDate(lease.endDate)}</strong>
                                </div>

                                <div className="lease-detail-row">
                                    <span>Lease Status</span>
                                    <strong>
                                        <span
                                            className={`lease-inline-status ${getStatusClass(
                                                lease.status
                                            )}`}
                                        >
                                            {getStatusLabel(lease.status)}
                                        </span>
                                    </strong>
                                </div>
                            </div>
                        </section>

                        <section className="lease-panel">
                            <div className="lease-panel-header">
                                <div className="lease-panel-icon property">
                                    <Building2 size={18} />
                                </div>
                                <div>
                                    <h3>Rental Property</h3>
                                    <p>Property linked to this lease</p>
                                </div>
                            </div>

                            <div className="lease-property-card">
                                <div className="lease-property-icon">
                                    <Home size={22} />
                                </div>

                                <div className="lease-property-info">
                                    <span>YOUR PROPERTY</span>
                                    <strong>{lease.propertyName || "—"}</strong>
                                    <small>
                                        Property ID: {lease.propertyId ?? "—"}
                                    </small>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="lease-property-link"
                                onClick={() => navigate("/tenant/property")}
                            >
                                <span>View property details</span>
                                <ChevronRight size={16} />
                            </button>
                        </section>
                    </div>

                    <section className="lease-timeline-panel">
                        <div className="lease-panel-header">
                            <div className="lease-panel-icon timeline">
                                <CalendarDays size={18} />
                            </div>
                            <div>
                                <h3>Lease Timeline</h3>
                                <p>Progress through your current lease period</p>
                            </div>
                        </div>

                        <div className="lease-timeline">
                            <div className="timeline-date start">
                                <div className="timeline-dot">
                                    <CheckCircle2 size={14} />
                                </div>
                                <div>
                                    <span>Lease Started</span>
                                    <strong>{formatDate(lease.startDate)}</strong>
                                </div>
                            </div>

                            <div className="timeline-progress">
                                <div
                                    className="timeline-track"
                                    role="progressbar"
                                    aria-label="Lease period elapsed"
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={Math.round(progressPercentage)}
                                >
                                    <div
                                        className="timeline-fill"
                                        style={{
                                            width: `${progressPercentage}%`,
                                        }}
                                    />
                                </div>
                                <span>{Math.round(progressPercentage)}% elapsed</span>
                            </div>

                            <div className="timeline-date end">
                                <div className="timeline-dot">
                                    <CalendarDays size={14} />
                                </div>
                                <div>
                                    <span>Lease Ends</span>
                                    <strong>{formatDate(lease.endDate)}</strong>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="lease-quick-actions">
                        <div className="lease-quick-heading">
                            <div>
                                <h3>Quick Actions</h3>
                                <p>Access other sections of your tenant portal</p>
                            </div>
                        </div>

                        <div className="lease-actions-grid">
                            <button
                                type="button"
                                onClick={() => navigate("/tenant/payments")}
                            >
                                <div className="lease-action-icon payment">
                                    <IndianRupee size={18} />
                                </div>
                                <div>
                                    <strong>Payments</strong>
                                    <span>View rent and payment history</span>
                                </div>
                                <ChevronRight size={17} />
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate("/tenant/maintenance")}
                            >
                                <div className="lease-action-icon maintenance">
                                    <Building2 size={18} />
                                </div>
                                <div>
                                    <strong>Maintenance</strong>
                                    <span>View your maintenance requests</span>
                                </div>
                                <ChevronRight size={17} />
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate("/tenant/property")}
                            >
                                <div className="lease-action-icon property">
                                    <Home size={18} />
                                </div>
                                <div>
                                    <strong>My Property</strong>
                                    <span>View your property information</span>
                                </div>
                                <ChevronRight size={17} />
                            </button>
                        </div>
                    </section>

                    <div className="lease-footer-info">
                        <User size={15} />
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
        </main>
    );
};

export default MyLease;
