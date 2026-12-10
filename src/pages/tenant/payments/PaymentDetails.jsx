
import { useCallback, useEffect, useRef, useState } from "react";
import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    Clock3,
    CreditCard,
    FileText,
    Home,
    IndianRupee,
    RefreshCw,
    User,
    WalletCards,
    Wrench,
    XCircle,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { getMyPaymentById } from "../../../services/paymentService";
import "./PaymentDetails.css";

const getPaymentData = (response) => {
    if (!response) return null;

    if (response.success === false) {
        throw new Error(response.message || "Unable to fetch payment details.");
    }

    const data = response.data ?? response;

    if (data?.success === false) {
        throw new Error(data.message || "Unable to fetch payment details.");
    }

    return data?.data ?? data;
};

const normalizeStatus = (status) => String(status || "").trim().toUpperCase();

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
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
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

const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getPaymentType = (type) => {
    const normalized = String(type || "").trim().toUpperCase();

    switch (normalized) {
        case "RENT":
            return {
                label: "Rent",
                className: "payment-details-type-rent",
                description: "Monthly rental payment",
                icon: Home,
            };
        case "SECURITY_DEPOSIT":
            return {
                label: "Security Deposit",
                className: "payment-details-type-deposit",
                description: "Rental security deposit",
                icon: WalletCards,
            };
        case "MAINTENANCE":
            return {
                label: "Maintenance",
                className: "payment-details-type-maintenance",
                description: "Property maintenance payment",
                icon: Wrench,
            };
        default:
            return {
                label: normalized
                    ? normalized
                          .toLowerCase()
                          .replace(/_/g, " ")
                          .replace(/\b\w/g, (char) => char.toUpperCase())
                    : "Type unavailable",
                className: "payment-details-type-unknown",
                description: "Rental payment",
                icon: CreditCard,
            };
    }
};

const getStatus = (status) => {
    const normalized = normalizeStatus(status);

    switch (normalized) {
        case "PAID":
            return {
                label: "Paid",
                className: "payment-details-status-paid",
                icon: CheckCircle2,
                description: "This payment has been completed.",
            };
        case "PENDING":
            return {
                label: "Pending",
                className: "payment-details-status-pending",
                icon: Clock3,
                description: "This payment is awaiting completion.",
            };
        case "OVERDUE":
            return {
                label: "Overdue",
                className: "payment-details-status-overdue",
                icon: AlertCircle,
                description: "The due date has passed and this payment is outstanding.",
            };
        case "FAILED":
            return {
                label: "Failed",
                className: "payment-details-status-failed",
                icon: XCircle,
                description: "The payment attempt was unsuccessful.",
            };
        case "CANCELLED":
            return {
                label: "Cancelled",
                className: "payment-details-status-cancelled",
                icon: XCircle,
                description: "This payment has been cancelled.",
            };
        default:
            return {
                label: normalized
                    ? normalized
                          .toLowerCase()
                          .replace(/_/g, " ")
                          .replace(/\b\w/g, (char) => char.toUpperCase())
                    : "Unknown",
                className: "payment-details-status-default",
                icon: CreditCard,
                description: "Payment status information is unavailable.",
            };
    }
};

const DetailRow = ({ label, children, className = "" }) => (
    <div className={`payment-details-row ${className}`.trim()}>
        <span>{label}</span>
        <strong>{children ?? "—"}</strong>
    </div>
);

const PaymentDetails = () => {
    const navigate = useNavigate();
    const { id } = useParams();

    const [payment, setPayment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [notFound, setNotFound] = useState(false);

    const requestIdRef = useRef(0);
    const mountedRef = useRef(false);

    const fetchPayment = useCallback(
        async (isRefresh = false) => {
            const requestId = ++requestIdRef.current;

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");
            setNotFound(false);

            try {
                const response = await getMyPaymentById(id);
                const data = getPaymentData(response);

                if (!mountedRef.current || requestId !== requestIdRef.current) {
                    return;
                }

                if (!data || typeof data !== "object" || data.id == null) {
                    setPayment(null);
                    setNotFound(true);
                    return;
                }

                setPayment(data);
            } catch (err) {
                if (!mountedRef.current || requestId !== requestIdRef.current) {
                    return;
                }

                const statusCode = err.response?.status;

                if (statusCode === 404) {
                    setPayment(null);
                    setNotFound(true);
                } else if (statusCode === 401) {
                    setError("Your session has expired. Please log in again.");
                } else if (statusCode === 403) {
                    setError("You are not authorized to view this payment.");
                } else {
                    setError(
                        err.response?.data?.message ||
                            err.message ||
                            "Unable to load payment details. Please try again."
                    );
                }
            } finally {
                if (mountedRef.current && requestId === requestIdRef.current) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        },
        [id]
    );

    useEffect(() => {
        mountedRef.current = true;
        fetchPayment();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [fetchPayment]);

    const handleBack = () => navigate("/tenant/payments");

    if (loading) {
        return (
            <main className="payment-details-page">
                <div className="payment-details-skeleton-header">
                    <div className="payment-details-skeleton skeleton-back" />
                    <div className="payment-details-skeleton-heading">
                        <div className="payment-details-skeleton skeleton-title" />
                        <div className="payment-details-skeleton skeleton-subtitle" />
                    </div>
                </div>

                <div className="payment-details-skeleton-hero">
                    <div className="payment-details-skeleton skeleton-payment-icon" />
                    <div className="payment-details-skeleton-content">
                        <div className="payment-details-skeleton skeleton-small" />
                        <div className="payment-details-skeleton skeleton-amount" />
                        <div className="payment-details-skeleton skeleton-status" />
                    </div>
                </div>

                <div className="payment-details-skeleton-grid">
                    {[1, 2].map((item) => (
                        <div className="payment-details-skeleton-panel" key={item}>
                            <div className="payment-details-skeleton skeleton-panel-title" />
                            {[1, 2, 3, 4].map((row) => (
                                <div
                                    className="payment-details-skeleton skeleton-row"
                                    key={row}
                                />
                            ))}
                        </div>
                    ))}
                </div>
            </main>
        );
    }

    if (error || notFound) {
        return (
            <main className="payment-details-page">
                <div className="payment-details-header">
                    <button
                        type="button"
                        className="payment-back-btn"
                        onClick={handleBack}
                    >
                        <ArrowLeft size={17} />
                        <span>Back to Payments</span>
                    </button>
                </div>

                <section
                    className={`payment-details-feedback ${
                        notFound ? "is-empty" : "is-error"
                    }`}
                >
                    <div className="payment-details-feedback-icon">
                        {notFound ? <FileText size={30} /> : <AlertCircle size={30} />}
                    </div>

                    <h2>{notFound ? "Payment Not Found" : "Unable to Load Payment"}</h2>
                    <p>
                        {notFound
                            ? "This payment may no longer be available, or it may not belong to your account."
                            : error}
                    </p>

                    <div className="payment-details-feedback-actions">
                        {!notFound && (
                            <button
                                type="button"
                                className="payment-primary-btn"
                                onClick={() => fetchPayment()}
                            >
                                <RefreshCw size={16} />
                                Try Again
                            </button>
                        )}
                        <button
                            type="button"
                            className="payment-secondary-btn"
                            onClick={handleBack}
                        >
                            Back to Payments
                        </button>
                    </div>
                </section>
            </main>
        );
    }

    if (!payment) return null;

    const paymentType = getPaymentType(payment.paymentType);
    const status = getStatus(payment.status);
    const StatusIcon = status.icon;
    const TypeIcon = paymentType.icon;
    const isPaid = normalizeStatus(payment.status) === "PAID";

    return (
        <main className="payment-details-page">
            <header className="payment-details-header">
                <div className="payment-details-header-left">
                    <button
                        type="button"
                        className="payment-back-btn"
                        onClick={handleBack}
                    >
                        <ArrowLeft size={17} />
                        <span>Back to Payments</span>
                    </button>

                    <div className="payment-details-heading">
                        <span className="payment-details-overline">
                            PAYMENT RECORD
                        </span>
                        <h1>Payment Details</h1>
                        <p>Review the details and status of your payment.</p>
                    </div>
                </div>

                <button
                    type="button"
                    className="payment-details-refresh-btn"
                    onClick={() => fetchPayment(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={16}
                        className={refreshing ? "payment-details-refresh-spinning" : ""}
                    />
                    <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
                </button>
            </header>

            <section className="payment-details-hero">
                <div className="payment-details-hero-icon">
                    <IndianRupee size={27} />
                </div>

                <div className="payment-details-hero-content">
                    <div className="payment-details-hero-labels">
                        <span className="payment-details-eyebrow">
                            Payment #{payment.id ?? "—"}
                        </span>
                        <span className={`payment-details-type-badge ${paymentType.className}`}>
                            <TypeIcon size={13} />
                            {paymentType.label}
                        </span>
                    </div>

                    <div className="payment-details-hero-row">
                        <h2>{formatCurrency(payment.amount)}</h2>
                        <span className={`payment-details-status ${status.className}`}>
                            <StatusIcon size={16} />
                            {status.label}
                        </span>
                    </div>

                    <p>
                        {paymentType.description}{" "}
                        {payment.propertyName
                            ? <>for <strong>{payment.propertyName}</strong>.</>
                            : "recorded in your rental account."}
                    </p>
                </div>
            </section>

            <section className="payment-details-summary">
                <article className="payment-detail-summary-card">
                    <div className="payment-detail-summary-icon due">
                        <CalendarDays size={19} />
                    </div>
                    <div>
                        <span>Due Date</span>
                        <strong>{formatDate(payment.dueDate)}</strong>
                    </div>
                </article>

                <article className="payment-detail-summary-card">
                    <div className="payment-detail-summary-icon paid">
                        <CheckCircle2 size={19} />
                    </div>
                    <div>
                        <span>Payment Date</span>
                        <strong>{formatDate(payment.paymentDate)}</strong>
                    </div>
                </article>

                <article className="payment-detail-summary-card">
                    <div className="payment-detail-summary-icon method">
                        <CreditCard size={19} />
                    </div>
                    <div>
                        <span>Payment Method</span>
                        <strong>{payment.paymentMethod || "—"}</strong>
                    </div>
                </article>

                <article className="payment-detail-summary-card">
                    <div className="payment-detail-summary-icon lease">
                        <FileText size={19} />
                    </div>
                    <div>
                        <span>Lease</span>
                        <strong>#{payment.leaseId ?? "—"}</strong>
                    </div>
                </article>
            </section>

            <div className="payment-details-content-grid">
                <section className="payment-details-panel">
                    <div className="payment-details-panel-header">
                        <div className="payment-details-panel-icon">
                            <WalletCards size={19} />
                        </div>
                        <div>
                            <h3>Payment Information</h3>
                            <p>Details recorded for this transaction.</p>
                        </div>
                    </div>

                    <div className="payment-details-list">
                        <DetailRow label="Payment ID">#{payment.id ?? "—"}</DetailRow>
                        <DetailRow label="Payment Type">
                            <span className={`payment-details-type-badge ${paymentType.className}`}>
                                {paymentType.label}
                            </span>
                        </DetailRow>
                        <DetailRow label="Amount">
                            <span className="payment-details-amount">
                                {formatCurrency(payment.amount)}
                            </span>
                        </DetailRow>
                        <DetailRow label="Status">
                            <span className={`payment-details-inline-status ${status.className}`}>
                                <StatusIcon size={14} />
                                {status.label}
                            </span>
                        </DetailRow>
                        <DetailRow label="Due Date">{formatDate(payment.dueDate)}</DetailRow>
                        <DetailRow label="Payment Date">
                            {formatDate(payment.paymentDate)}
                        </DetailRow>
                        <DetailRow label="Payment Method">
                            {payment.paymentMethod || "—"}
                        </DetailRow>
                        <DetailRow label="Transaction Reference" className="reference-row">
                            <span className="payment-reference">
                                {payment.transactionReference || "—"}
                            </span>
                        </DetailRow>
                    </div>
                </section>

                <section className="payment-details-panel">
                    <div className="payment-details-panel-header">
                        <div className="payment-details-panel-icon property">
                            <Home size={19} />
                        </div>
                        <div>
                            <h3>Rental Information</h3>
                            <p>Property and lease linked to this payment.</p>
                        </div>
                    </div>

                    <div className="payment-property-info">
                        <div className="payment-property-icon">
                            <Home size={22} />
                        </div>
                        <div className="payment-property-copy">
                            <span>Property</span>
                            <strong>{payment.propertyName || "—"}</strong>
                            <small>Property ID: {payment.propertyId ?? "—"}</small>
                        </div>
                    </div>

                    <div className="payment-rental-rows">
                        <div>
                            <span>Lease ID</span>
                            <strong>#{payment.leaseId ?? "—"}</strong>
                        </div>
                        <div>
                            <span>Tenant</span>
                            <strong>{payment.tenantName || "—"}</strong>
                        </div>
                        <div>
                            <span>Tenant ID</span>
                            <strong>{payment.tenantId ?? "—"}</strong>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="payment-property-link"
                        onClick={() => navigate("/tenant/property")}
                    >
                        <span>View My Property</span>
                        <Home size={15} />
                    </button>
                </section>
            </div>

            <section className="payment-details-timeline-panel">
                <div className="payment-details-panel-header">
                    <div className="payment-details-panel-icon timeline">
                        <CalendarDays size={19} />
                    </div>
                    <div>
                        <h3>Payment Timeline</h3>
                        <p>Important dates and current payment progress.</p>
                    </div>
                </div>

                <div className="payment-timeline">
                    <div className="payment-timeline-item">
                        <div className="payment-timeline-dot due">
                            <CalendarDays size={14} />
                        </div>
                        <div>
                            <span>{paymentType.label} Due</span>
                            <strong>{formatDate(payment.dueDate)}</strong>
                        </div>
                    </div>

                    <div className={`payment-timeline-line ${isPaid ? "completed" : ""}`} />

                    <div className="payment-timeline-item">
                        <div className={`payment-timeline-dot ${isPaid ? "completed" : "current"}`}>
                            <StatusIcon size={14} />
                        </div>
                        <div>
                            <span>{isPaid ? "Payment Completed" : "Current Status"}</span>
                            <strong>
                                {payment.paymentDate
                                    ? formatDate(payment.paymentDate)
                                    : status.label}
                            </strong>
                        </div>
                    </div>
                </div>

                <p className="payment-timeline-note">{status.description}</p>
            </section>

            <section className="payment-record-info">
                <div>
                    <FileText size={15} />
                    <span>Created: {formatDateTime(payment.createdAt)}</span>
                </div>
                <div>
                    <RefreshCw size={15} />
                    <span>Last updated: {formatDateTime(payment.updatedAt)}</span>
                </div>
                <div>
                    <User size={15} />
                    <span>
                        Tenant: <strong>{payment.tenantName || "Your account"}</strong>
                    </span>
                </div>
            </section>
        </main>
    );
};

export default PaymentDetails;
