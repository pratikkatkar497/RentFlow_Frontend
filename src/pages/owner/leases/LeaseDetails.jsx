
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    AlertCircle,
    ArrowLeft,
    Ban,
    Building2,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Edit3,
    FileText,
    IndianRupee,
    LoaderCircle,
    MapPin,
    RefreshCw,
    ShieldCheck,
    UserRound,
    X,
} from "lucide-react";

import {
    getLeaseById,
    activateLease,
    terminateLease,
} from "../../../services/leaseService";

import "./LeaseDetails.css";

const getErrorMessage = (error, fallback) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback;

const normalizeLease = (response) => {
    let data = response?.data ?? response;

    if (data?.data && typeof data.data === "object") {
        data = data.data;
    }

    return data && typeof data === "object" ? data : null;
};

const formatCurrency = (value) => {
    if (value === null || value === undefined || value === "") {
        return "—";
    }

    const amount = Number(value);

    if (!Number.isFinite(amount)) return "—";

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(amount);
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

const calculateDuration = (startDate, endDate) => {
    if (!startDate || !endDate) return "—";

    const start = new Date(`${startDate}`.slice(0, 10));
    const end = new Date(`${endDate}`.slice(0, 10));

    if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        end <= start
    ) {
        return "—";
    }

    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();

    if (days < 0) {
        months -= 1;
        const previousMonthDays = new Date(
            end.getFullYear(),
            end.getMonth(),
            0
        ).getDate();
        days += previousMonthDays;
    }

    if (months < 0) {
        years -= 1;
        months += 12;
    }

    const totalMonths = years * 12 + months;
    const parts = [];

    if (totalMonths > 0) {
        parts.push(
            `${totalMonths} ${totalMonths === 1 ? "month" : "months"}`
        );
    }

    if (days > 0) {
        parts.push(`${days} ${days === 1 ? "day" : "days"}`);
    }

    return parts.length > 0 ? parts.join(" ") : "Less than a day";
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

const DetailItem = ({ label, value, emphasis = false }) => (
    <div className="lease-info-item">
        <span>{label}</span>
        <strong className={emphasis ? "lease-info-emphasis" : ""}>
            {value === null || value === undefined || value === ""
                ? "—"
                : value}
        </strong>
    </div>
);

const DetailCard = ({ title, icon: Icon, children, className = "" }) => (
    <section className={`lease-info-card ${className}`}>
        <div className="lease-card-header">
            <span className="lease-card-icon">
                <Icon size={18} />
            </span>
            <h2>{title}</h2>
        </div>

        <div className="lease-info-content">{children}</div>
    </section>
);

const LeaseDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const requestIdRef = useRef(0);
    const actionInProgressRef = useRef(false);

    const [lease, setLease] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState(false);
    const [actionError, setActionError] = useState("");
    const [showTerminateConfirm, setShowTerminateConfirm] = useState(false);

    const loadLease = useCallback(async ({ silent = false } = {}) => {
        const requestId = ++requestIdRef.current;

        try {
            if (!silent) {
                setLoading(true);
            }

            setError("");
            setActionError("");

            const response = await getLeaseById(id);

            if (requestId !== requestIdRef.current) return;

            const result = normalizeLease(response);

            if (!result || result.id === undefined) {
                setLease(null);
                setError("The requested lease could not be found.");
                return;
            }

            setLease(result);
        } catch (err) {
            if (requestId !== requestIdRef.current) return;

            setError(
                getErrorMessage(err, "Failed to load lease details.")
            );

            if (!silent) {
                setLease(null);
            }
        } finally {
            if (requestId === requestIdRef.current && !silent) {
                setLoading(false);
            }
        }
    }, [id]);

    useEffect(() => {
        setLease(null);
        setShowTerminateConfirm(false);
        loadLease();

        return () => {
            requestIdRef.current += 1;
        };
    }, [id, loadLease]);

    const duration = useMemo(
        () => calculateDuration(lease?.startDate, lease?.endDate),
        [lease?.startDate, lease?.endDate]
    );

    const handleActivate = async () => {
        if (!lease || actionInProgressRef.current) return;

        try {
            actionInProgressRef.current = true;
            setActionLoading(true);
            setActionError("");

            await activateLease(id);

            await loadLease({ silent: true });
        } catch (err) {
            setActionError(
                getErrorMessage(err, "Failed to activate lease.")
            );
        } finally {
            actionInProgressRef.current = false;
            setActionLoading(false);
        }
    };

    const handleTerminate = async () => {
        if (!lease || actionInProgressRef.current) return;

        try {
            actionInProgressRef.current = true;
            setActionLoading(true);
            setActionError("");

            await terminateLease(id);

            setShowTerminateConfirm(false);

            await loadLease({ silent: true });
        } catch (err) {
            setActionError(
                getErrorMessage(err, "Failed to terminate lease.")
            );
        } finally {
            actionInProgressRef.current = false;
            setActionLoading(false);
        }
    };

    const closeTerminateConfirm = () => {
        if (actionLoading) return;
        setShowTerminateConfirm(false);
    };

    const propertyName =
        lease?.propertyName ||
        lease?.property?.propertyName ||
        lease?.property?.name;

    const tenantName =
        lease?.tenantName ||
        lease?.tenant?.name ||
        [
            lease?.tenant?.firstName,
            lease?.tenant?.lastName,
        ].filter(Boolean).join(" ");

    const propertyId = lease?.propertyId ?? lease?.property?.id;
    const tenantId = lease?.tenantId ?? lease?.tenant?.id;
    const unitId = lease?.unitId ?? lease?.unit?.id;
    const unitNumber =
        lease?.unitNumber ??
        lease?.unit?.unitNumber ??
        lease?.unit?.number;

    const propertyAddress =
        lease?.propertyAddress ||
        lease?.property?.address;

    if (loading) {
        return (
            <div className="lease-details-page">
                <div className="lease-details-state">
                    <LoaderCircle
                        size={30}
                        className="lease-state-spinner"
                    />
                    <h2>Loading lease details</h2>
                    <p>Please wait while we retrieve the agreement.</p>
                </div>
            </div>
        );
    }

    if (error && !lease) {
        return (
            <div className="lease-details-page">
                <div className="lease-details-state">
                    <div className="lease-state-icon error-state-icon">
                        <AlertCircle size={27} />
                    </div>

                    <h2>Unable to load lease</h2>
                    <p>{error}</p>

                    <div className="lease-state-actions">
                        <button
                            type="button"
                            className="lease-retry-btn"
                            onClick={() => loadLease()}
                        >
                            <RefreshCw size={16} />
                            Try again
                        </button>

                        <button
                            type="button"
                            className="lease-state-back-btn"
                            onClick={() => navigate("/leases")}
                        >
                            <ArrowLeft size={16} />
                            Back to Leases
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (!lease) {
        return (
            <div className="lease-details-page">
                <div className="lease-details-state">
                    <div className="lease-state-icon">
                        <FileText size={27} />
                    </div>

                    <h2>Lease not found</h2>
                    <p>The requested lease could not be found.</p>

                    <button
                        type="button"
                        className="lease-state-back-btn"
                        onClick={() => navigate("/leases")}
                    >
                        <ArrowLeft size={16} />
                        Back to Leases
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="lease-details-page">
            <div className="lease-details-container">
                <header className="lease-details-header">
                    <div className="lease-header-main">
                        <button
                            type="button"
                            className="lease-back-btn"
                            onClick={() => navigate("/leases")}
                        >
                            <ArrowLeft size={17} />
                            Back to Leases
                        </button>

                        <div className="lease-title-row">
                            <div className="lease-title-icon">
                                <FileText size={23} />
                            </div>

                            <div className="lease-title-content">
                                <div className="lease-title-line">
                                    <h1>Lease #{lease.id}</h1>

                                    <span
                                        className={`lease-status ${getStatusClass(
                                            lease.status
                                        )}`}
                                    >
                                        <span className="lease-status-dot" />
                                        {lease.status || "UNKNOWN"}
                                    </span>
                                </div>

                                <p>
                                    Review the rental agreement and its details.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="lease-header-actions">
                        {lease.status !== "TERMINATED" && (
                            <button
                                type="button"
                                className="lease-edit-btn"
                                onClick={() =>
                                    navigate(`/leases/${lease.id}/edit`)
                                }
                                disabled={actionLoading}
                            >
                                <Edit3 size={16} />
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
                                {actionLoading ? (
                                    <LoaderCircle
                                        size={16}
                                        className="lease-button-spinner"
                                    />
                                ) : (
                                    <CheckCircle2 size={16} />
                                )}
                                {actionLoading ? "Activating..." : "Activate Lease"}
                            </button>
                        )}

                        {lease.status === "ACTIVE" && (
                            <button
                                type="button"
                                className="lease-terminate-btn"
                                onClick={() => setShowTerminateConfirm(true)}
                                disabled={actionLoading}
                            >
                                <Ban size={16} />
                                Terminate Lease
                            </button>
                        )}
                    </div>
                </header>

                {error && (
                    <div className="lease-inline-error" role="alert">
                        <AlertCircle size={17} />
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={() => loadLease({ silent: true })}
                            aria-label="Refresh lease details"
                        >
                            <RefreshCw size={15} />
                        </button>
                    </div>
                )}

                {actionError && (
                    <div className="lease-inline-error" role="alert">
                        <AlertCircle size={17} />
                        <span>{actionError}</span>
                    </div>
                )}

                <section className="lease-overview">
                    <div className="lease-overview-heading">
                        <div>
                            <span className="lease-overview-eyebrow">
                                AGREEMENT OVERVIEW
                            </span>
                            <h2>Lease summary</h2>
                        </div>

                        <span className="lease-overview-id">
                            <FileText size={15} />
                            #{lease.id}
                        </span>
                    </div>

                    <div className="lease-overview-grid">
                        <div className="lease-overview-item">
                            <span className="overview-icon blue-overview-icon">
                                <IndianRupee size={18} />
                            </span>
                            <div>
                                <span>Monthly Rent</span>
                                <strong>
                                    {formatCurrency(lease.monthlyRent)}
                                </strong>
                            </div>
                        </div>

                        <div className="lease-overview-item">
                            <span className="overview-icon green-overview-icon">
                                <ShieldCheck size={18} />
                            </span>
                            <div>
                                <span>Security Deposit</span>
                                <strong>
                                    {formatCurrency(lease.securityDeposit)}
                                </strong>
                            </div>
                        </div>

                        <div className="lease-overview-item">
                            <span className="overview-icon purple-overview-icon">
                                <CalendarDays size={18} />
                            </span>
                            <div>
                                <span>Lease Duration</span>
                                <strong>{duration}</strong>
                            </div>
                        </div>

                        <div className="lease-overview-item">
                            <span className="overview-icon amber-overview-icon">
                                <Clock3 size={18} />
                            </span>
                            <div>
                                <span>Lease Period</span>
                                <strong>
                                    {formatDate(lease.startDate)}
                                    {" – "}
                                    {formatDate(lease.endDate)}
                                </strong>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="lease-details-grid">
                    <DetailCard
                        title="Property Information"
                        icon={Building2}
                    >
                        <DetailItem
                            label="Property"
                            value={propertyName}
                            emphasis
                        />
                        <DetailItem
                            label="Property ID"
                            value={propertyId}
                        />

                        {(unitNumber !== undefined || unitId !== undefined) && (
                            <DetailItem
                                label="Unit"
                                value={
                                    unitNumber !== undefined
                                        ? unitNumber
                                        : `#${unitId}`
                                }
                            />
                        )}

                        {propertyAddress && (
                            <div className="lease-address-item">
                                <span>
                                    <MapPin size={15} />
                                    Address
                                </span>
                                <strong>{propertyAddress}</strong>
                            </div>
                        )}
                    </DetailCard>

                    <DetailCard
                        title="Tenant Information"
                        icon={UserRound}
                    >
                        <DetailItem
                            label="Tenant"
                            value={tenantName}
                            emphasis
                        />
                        <DetailItem
                            label="Tenant ID"
                            value={tenantId}
                        />

                        {lease.tenant?.email && (
                            <DetailItem
                                label="Email"
                                value={lease.tenant.email}
                            />
                        )}

                        {lease.tenant?.phone && (
                            <DetailItem
                                label="Phone"
                                value={lease.tenant.phone}
                            />
                        )}
                    </DetailCard>

                    <DetailCard
                        title="Financial Details"
                        icon={IndianRupee}
                    >
                        <DetailItem
                            label="Monthly Rent"
                            value={formatCurrency(lease.monthlyRent)}
                            emphasis
                        />
                        <DetailItem
                            label="Security Deposit"
                            value={formatCurrency(lease.securityDeposit)}
                            emphasis
                        />
                    </DetailCard>

                    <DetailCard
                        title="Lease Period"
                        icon={CalendarDays}
                    >
                        <DetailItem
                            label="Start Date"
                            value={formatDate(lease.startDate)}
                        />
                        <DetailItem
                            label="End Date"
                            value={formatDate(lease.endDate)}
                        />
                        <DetailItem
                            label="Duration"
                            value={duration}
                            emphasis
                        />
                        <DetailItem
                            label="Current Status"
                            value={lease.status || "—"}
                        />
                    </DetailCard>
                </div>

                {lease.status === "TERMINATED" && (
                    <div className="lease-terminated-notice">
                        <CheckCircle2 size={18} />
                        <div>
                            <strong>This lease has been terminated</strong>
                            <p>
                                This agreement is no longer active. The unit
                                availability is managed by the lease workflow.
                            </p>
                        </div>
                    </div>
                )}

                {showTerminateConfirm && (
                    <div
                        className="lease-modal-overlay"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                closeTerminateConfirm();
                            }
                        }}
                    >
                        <div
                            className="lease-confirm-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="lease-terminate-title"
                        >
                            <button
                                type="button"
                                className="lease-modal-close"
                                onClick={closeTerminateConfirm}
                                disabled={actionLoading}
                                aria-label="Close confirmation"
                            >
                                <X size={19} />
                            </button>

                            <div className="lease-modal-icon">
                                <AlertCircle size={24} />
                            </div>

                            <h2 id="lease-terminate-title">
                                Terminate this lease?
                            </h2>

                            <p>
                                Are you sure you want to terminate Lease #{lease.id}?
                                This will mark the lease as terminated and make
                                its assigned unit available again through the
                                existing termination workflow.
                            </p>

                            <div className="lease-modal-warning">
                                <AlertCircle size={16} />
                                <span>
                                    This action changes the lease status and
                                    unit availability.
                                </span>
                            </div>

                            <div className="lease-modal-actions">
                                <button
                                    type="button"
                                    className="lease-modal-cancel"
                                    onClick={closeTerminateConfirm}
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
                                    {actionLoading ? (
                                        <>
                                            <LoaderCircle
                                                size={16}
                                                className="lease-button-spinner"
                                            />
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
        </div>
    );
};

export default LeaseDetails;
