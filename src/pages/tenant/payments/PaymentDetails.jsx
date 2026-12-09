
import { useCallback, useEffect, useState } from "react";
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
    XCircle
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { getMyPaymentById } from "../../../services/paymentService";
import "./PaymentDetails.css";

const PaymentDetails = () => {
    const navigate = useNavigate();
    const { id } = useParams();

    const [payment, setPayment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [notFound, setNotFound] = useState(false);

    const fetchPayment = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");
            setNotFound(false);

            const response = await getMyPaymentById(id);

            if (!response?.success) {
                throw new Error(
                    response?.message || "Unable to fetch payment details."
                );
            }

            if (!response.data) {
                setNotFound(true);
                setPayment(null);
                return;
            }

            setPayment(response.data);
        } catch (err) {
            console.error("Failed to fetch tenant payment:", err);

            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You are not authorized to view this payment."
                );
            } else if (err.response?.status === 404) {
                setNotFound(true);
                setPayment(null);
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load payment details."
                );
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [id]);

    useEffect(() => {
        fetchPayment();
    }, [fetchPayment]);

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

        const parts = String(dateString).split("-");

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

    const formatDateTime = (dateTimeString) => {
        if (!dateTimeString) {
            return "—";
        }

        const date = new Date(dateTimeString);

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // Payment type helpers
    const getPaymentTypeLabel = (type) => {
        switch (String(type || "").toUpperCase()) {
            case "RENT":
                return "Rent";
            case "SECURITY_DEPOSIT":
                return "Security Deposit";
            default:
                return "Type unavailable";
        }
    };

    const getPaymentTypeClass = (type) => {
        switch (String(type || "").toUpperCase()) {
            case "RENT":
                return "payment-details-type-rent";
            case "SECURITY_DEPOSIT":
                return "payment-details-type-deposit";
            default:
                return "payment-details-type-unknown";
        }
    };

    const normalizeStatus = (status) => {
        return String(status || "").toUpperCase();
    };

    const getStatusLabel = (status) => {
        const normalized = normalizeStatus(status);

        if (!normalized) {
            return "Unknown";
        }

        return normalized
            .toLowerCase()
            .replace(/_/g, " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const getStatusClass = (status) => {
        switch (normalizeStatus(status)) {
            case "PAID":
                return "payment-details-status-paid";
            case "PENDING":
                return "payment-details-status-pending";
            case "OVERDUE":
                return "payment-details-status-overdue";
            case "FAILED":
                return "payment-details-status-failed";
            case "CANCELLED":
                return "payment-details-status-cancelled";
            default:
                return "payment-details-status-default";
        }
    };

    const getStatusIcon = (status, size = 17) => {
        switch (normalizeStatus(status)) {
            case "PAID":
                return <CheckCircle2 size={size} />;
            case "PENDING":
                return <Clock3 size={size} />;
            case "OVERDUE":
                return <AlertCircle size={size} />;
            case "FAILED":
            case "CANCELLED":
                return <XCircle size={size} />;
            default:
                return <CreditCard size={size} />;
        }
    };

    if (loading) {
        return (
            <div className="payment-details-page">
                <div className="payment-details-skeleton-header">
                    <div className="payment-details-skeleton skeleton-back"></div>
                    <div>
                        <div className="payment-details-skeleton skeleton-title"></div>
                        <div className="payment-details-skeleton skeleton-subtitle"></div>
                    </div>
                </div>

                <div className="payment-details-skeleton-hero">
                    <div className="payment-details-skeleton skeleton-payment-icon"></div>
                    <div className="payment-details-skeleton-content">
                        <div className="payment-details-skeleton skeleton-small"></div>
                        <div className="payment-details-skeleton skeleton-amount"></div>
                        <div className="payment-details-skeleton skeleton-status"></div>
                    </div>
                </div>

                <div className="payment-details-skeleton-grid">
                    <div className="payment-details-skeleton-panel">
                        <div className="payment-details-skeleton skeleton-panel-title"></div>
                        <div className="payment-details-skeleton skeleton-row"></div>
                        <div className="payment-details-skeleton skeleton-row"></div>
                        <div className="payment-details-skeleton skeleton-row"></div>
                        <div className="payment-details-skeleton skeleton-row"></div>
                    </div>

                    <div className="payment-details-skeleton-panel">
                        <div className="payment-details-skeleton skeleton-panel-title"></div>
                        <div className="payment-details-skeleton skeleton-row"></div>
                        <div className="payment-details-skeleton skeleton-row"></div>
                        <div className="payment-details-skeleton skeleton-row"></div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="payment-details-page">
            {/* HEADER */}
            <div className="payment-details-header">
                <div className="payment-details-header-left">
                    <button
                        type="button"
                        className="payment-back-btn"
                        onClick={() => navigate("/tenant/payments")}
                    >
                        <ArrowLeft size={17} />
                        <span>Back to Payments</span>
                    </button>

                    <div className="payment-details-heading">
                        <h1>Payment Details</h1>
                        <p>
                            View complete information about this payment.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    className="payment-details-refresh-btn"
                    onClick={() => fetchPayment(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={17}
                        className={
                            refreshing
                                ? "payment-details-refresh-spinning"
                                : ""
                        }
                    />
                    <span>
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </span>
                </button>
            </div>

            {/* ERROR */}
            {error && (
                <div className="payment-details-error">
                    <div className="payment-details-error-icon">
                        <XCircle size={28} />
                    </div>

                    <div>
                        <h3>Unable to load payment</h3>
                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={() => fetchPayment()}
                        >
                            Try Again
                        </button>
                    </div>
                </div>
            )}

            {/* NOT FOUND */}
            {!error && notFound && (
                <div className="payment-details-empty">
                    <div className="payment-details-empty-icon">
                        <FileText size={34} />
                    </div>

                    <h2>Payment Not Found</h2>

                    <p>
                        The payment you're looking for doesn't exist or
                        is no longer available.
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/tenant/payments")}
                    >
                        Back to Payments
                    </button>
                </div>
            )}

            {/* PAYMENT */}
            {!error && !notFound && payment && (
                <>
                    {/* PAYMENT HERO */}
                    <section className="payment-details-hero">
                        <div className="payment-details-hero-icon">
                            <IndianRupee size={29} />
                        </div>

                        <div className="payment-details-hero-content">
                            <div className="payment-details-hero-labels">
                                <span className="payment-details-eyebrow">
                                    Payment #{payment.id ?? "—"}
                                </span>

                                <span
                                    className={`payment-details-type-badge ${getPaymentTypeClass(
                                        payment.paymentType
                                    )}`}
                                >
                                    {getPaymentTypeLabel(payment.paymentType)}
                                </span>
                            </div>

                            <div className="payment-details-hero-row">
                                <h2>{formatCurrency(payment.amount)}</h2>

                                <span
                                    className={`payment-details-status ${getStatusClass(
                                        payment.status
                                    )}`}
                                >
                                    {getStatusIcon(payment.status)}
                                    {getStatusLabel(payment.status)}
                                </span>
                            </div>

                            <p>
                                {getPaymentTypeLabel(payment.paymentType)}{" "}
                                payment associated with{" "}
                                <strong>
                                    {payment.propertyName ||
                                        "your rental property"}
                                </strong>
                                .
                            </p>
                        </div>
                    </section>

                    {/* QUICK PAYMENT INFO */}
                    <section className="payment-details-summary">
                        <div className="payment-detail-summary-card">
                            <div className="payment-detail-summary-icon due">
                                <CalendarDays size={19} />
                            </div>

                            <div>
                                <span>Due Date</span>
                                <strong>{formatDate(payment.dueDate)}</strong>
                            </div>
                        </div>

                        <div className="payment-detail-summary-card">
                            <div className="payment-detail-summary-icon paid">
                                <CheckCircle2 size={19} />
                            </div>

                            <div>
                                <span>Payment Date</span>
                                <strong>{formatDate(payment.paymentDate)}</strong>
                            </div>
                        </div>

                        <div className="payment-detail-summary-card">
                            <div className="payment-detail-summary-icon method">
                                <CreditCard size={19} />
                            </div>

                            <div>
                                <span>Payment Method</span>
                                <strong>{payment.paymentMethod || "—"}</strong>
                            </div>
                        </div>

                        <div className="payment-detail-summary-card">
                            <div className="payment-detail-summary-icon lease">
                                <FileText size={19} />
                            </div>

                            <div>
                                <span>Lease</span>
                                <strong>#{payment.leaseId ?? "—"}</strong>
                            </div>
                        </div>
                    </section>

                    {/* CONTENT */}
                    <div className="payment-details-content-grid">
                        {/* PAYMENT INFORMATION */}
                        <section className="payment-details-panel">
                            <div className="payment-details-panel-header">
                                <div className="payment-details-panel-icon">
                                    <WalletCards size={18} />
                                </div>

                                <div>
                                    <h3>Payment Information</h3>
                                    <p>
                                        Details recorded for this payment.
                                    </p>
                                </div>
                            </div>

                            <div className="payment-details-list">
                                <div className="payment-details-row">
                                    <span>Payment ID</span>
                                    <strong>#{payment.id ?? "—"}</strong>
                                </div>

                                <div className="payment-details-row">
                                    <span>Payment Type</span>
                                    <strong>
                                        <span
                                            className={`payment-details-type-badge ${getPaymentTypeClass(
                                                payment.paymentType
                                            )}`}
                                        >
                                            {getPaymentTypeLabel(
                                                payment.paymentType
                                            )}
                                        </span>
                                    </strong>
                                </div>

                                <div className="payment-details-row">
                                    <span>Amount</span>
                                    <strong>
                                        {formatCurrency(payment.amount)}
                                    </strong>
                                </div>

                                <div className="payment-details-row">
                                    <span>Status</span>
                                    <strong>
                                        <span
                                            className={`payment-details-inline-status ${getStatusClass(
                                                payment.status
                                            )}`}
                                        >
                                            {getStatusIcon(payment.status, 13)}
                                            {getStatusLabel(payment.status)}
                                        </span>
                                    </strong>
                                </div>

                                <div className="payment-details-row">
                                    <span>Due Date</span>
                                    <strong>{formatDate(payment.dueDate)}</strong>
                                </div>

                                <div className="payment-details-row">
                                    <span>Payment Date</span>
                                    <strong>
                                        {formatDate(payment.paymentDate)}
                                    </strong>
                                </div>

                                <div className="payment-details-row">
                                    <span>Payment Method</span>
                                    <strong>{payment.paymentMethod || "—"}</strong>
                                </div>

                                <div className="payment-details-row">
                                    <span>Transaction Reference</span>
                                    <strong className="payment-reference">
                                        {payment.transactionReference || "—"}
                                    </strong>
                                </div>
                            </div>
                        </section>

                        {/* RENTAL INFORMATION */}
                        <section className="payment-details-panel">
                            <div className="payment-details-panel-header">
                                <div className="payment-details-panel-icon property">
                                    <Home size={18} />
                                </div>

                                <div>
                                    <h3>Rental Information</h3>
                                    <p>
                                        Property and lease associated with
                                        this payment.
                                    </p>
                                </div>
                            </div>

                            <div className="payment-property-info">
                                <div className="payment-property-icon">
                                    <Home size={22} />
                                </div>

                                <div>
                                    <span>Property</span>
                                    <strong>{payment.propertyName || "—"}</strong>
                                    <small>
                                        Property ID: {payment.propertyId ?? "—"}
                                    </small>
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
                                View My Property
                                <Home size={15} />
                            </button>
                        </section>
                    </div>

                    {/* PAYMENT TIMELINE */}
                    <section className="payment-details-timeline-panel">
                        <div className="payment-details-panel-header">
                            <div className="payment-details-panel-icon timeline">
                                <CalendarDays size={18} />
                            </div>

                            <div>
                                <h3>Payment Timeline</h3>
                                <p>
                                    Important dates associated with this
                                    payment.
                                </p>
                            </div>
                        </div>

                        <div className="payment-timeline">
                            <div className="payment-timeline-item">
                                <div className="payment-timeline-dot due">
                                    <CalendarDays size={14} />
                                </div>

                                <div>
                                    <span>
                                        {getPaymentTypeLabel(payment.paymentType)}{" "}
                                        Due
                                    </span>
                                    <strong>{formatDate(payment.dueDate)}</strong>
                                </div>
                            </div>

                            <div className="payment-timeline-line"></div>

                            <div className="payment-timeline-item">
                                <div
                                    className={`payment-timeline-dot ${
                                        normalizeStatus(payment.status) === "PAID"
                                            ? "completed"
                                            : "current"
                                    }`}
                                >
                                    {getStatusIcon(payment.status, 14)}
                                </div>

                                <div>
                                    <span>
                                        {normalizeStatus(payment.status) === "PAID"
                                            ? "Payment Completed"
                                            : "Payment Status"}
                                    </span>

                                    <strong>
                                        {payment.paymentDate
                                            ? formatDate(payment.paymentDate)
                                            : getStatusLabel(payment.status)}
                                    </strong>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* RECORD INFORMATION */}
                    <section className="payment-record-info">
                        <div>
                            <FileText size={14} />
                            <span>
                                Created: {formatDateTime(payment.createdAt)}
                            </span>
                        </div>

                        <div>
                            <RefreshCw size={14} />
                            <span>
                                Last updated: {formatDateTime(payment.updatedAt)}
                            </span>
                        </div>

                        <div>
                            <User size={14} />
                            <span>
                                Tenant:{" "}
                                <strong>
                                    {payment.tenantName || "Your account"}
                                </strong>
                            </span>
                        </div>
                    </section>
                </>
            )}
        </div>
    );
};

export default PaymentDetails;
