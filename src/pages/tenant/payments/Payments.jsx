
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    CalendarDays,
    CheckCircle2,
    ChevronRight,
    Clock3,
    CreditCard,
    IndianRupee,
    RefreshCw,
    WalletCards,
    XCircle
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { getMyPayments } from "../../../services/paymentService";
import "./Payments.css";

const Payments = () => {

    const navigate = useNavigate();

    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [activeFilter, setActiveFilter] = useState("ALL");

    const fetchPayments = useCallback(async (isRefresh = false) => {

        try {

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await getMyPayments();

            if (!response?.success) {
                throw new Error(
                    response?.message || "Unable to fetch payments."
                );
            }

            /*
             * Backend may return either:
             * 1. a direct array
             * 2. paginated response containing content
             */
            const data = response.data;

            if (Array.isArray(data)) {
                setPayments(data);
            } else if (Array.isArray(data?.content)) {
                setPayments(data.content);
            } else {
                setPayments([]);
            }

        } catch (err) {

            console.error("Failed to fetch tenant payments:", err);

            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You are not authorized to view your payments."
                );
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load your payment history."
                );
            }

        } finally {

            setLoading(false);
            setRefreshing(false);
        }

    }, []);

    useEffect(() => {
        fetchPayments();
    }, [fetchPayments]);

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
                return "payment-status-paid";

            case "PENDING":
                return "payment-status-pending";

            case "OVERDUE":
                return "payment-status-overdue";

            case "FAILED":
                return "payment-status-failed";

            case "CANCELLED":
                return "payment-status-cancelled";

            default:
                return "payment-status-default";
        }
    };

    const getStatusIcon = (status, size = 14) => {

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

    const filteredPayments = useMemo(() => {

        if (activeFilter === "ALL") {
            return payments;
        }

        return payments.filter(
            (payment) =>
                normalizeStatus(payment?.status) === activeFilter
        );

    }, [payments, activeFilter]);

    const summary = useMemo(() => {

        return payments.reduce(
            (result, payment) => {

                const amount = Number(payment?.amount);

                if (Number.isNaN(amount)) {
                    return result;
                }

                result.total += amount;

                switch (normalizeStatus(payment?.status)) {

                    case "PAID":
                        result.paid += amount;
                        break;

                    case "PENDING":
                        result.pending += amount;
                        break;

                    case "OVERDUE":
                        result.overdue += amount;
                        break;

                    default:
                        break;
                }

                return result;
            },
            {
                total: 0,
                paid: 0,
                pending: 0,
                overdue: 0
            }
        );

    }, [payments]);

    const getPropertyName = (payment) => {
        return payment?.propertyName || "Rental Property";
    };

    if (loading) {
        return (
            <div className="tenant-payments-page">

                <div className="tenant-payments-header">
                    <div>
                        <div className="payments-skeleton payments-title"></div>
                        <div className="payments-skeleton payments-subtitle"></div>
                    </div>

                    <div className="payments-skeleton payments-button"></div>
                </div>

                <div className="payments-summary-grid">

                    {[1, 2, 3, 4].map((item) => (
                        <div
                            className="payments-summary-card"
                            key={item}
                        >
                            <div className="payments-skeleton payments-summary-icon"></div>
                            <div className="payments-summary-content">
                                <div className="payments-skeleton payments-small"></div>
                                <div className="payments-skeleton payments-amount"></div>
                            </div>
                        </div>
                    ))}

                </div>

                <div className="payments-skeleton payments-filter"></div>

                <div className="payments-table-card">

                    <div className="payments-skeleton payments-table-header"></div>

                    {[1, 2, 3, 4, 5].map((item) => (
                        <div
                            className="payments-skeleton payments-table-row"
                            key={item}
                        ></div>
                    ))}

                </div>

            </div>
        );
    }

    return (
        <div className="tenant-payments-page">

            {/* HEADER */}
            <div className="tenant-payments-header">

                <div>
                    <h1>My Payments</h1>
                    <p>
                        View your rent payments, due dates, and payment history.
                    </p>
                </div>

                <button
                    type="button"
                    className="payments-refresh-btn"
                    onClick={() => fetchPayments(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={17}
                        className={
                            refreshing
                                ? "payments-refresh-spinning"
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
                <div className="payments-error-state">

                    <div className="payments-error-icon">
                        <XCircle size={28} />
                    </div>

                    <div className="payments-error-content">

                        <h3>Unable to load payments</h3>

                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={() => fetchPayments()}
                        >
                            Try Again
                        </button>

                    </div>

                </div>
            )}

            {!error && (
                <>

                    {/* SUMMARY */}
                    <div className="payments-summary-grid">

                        <div className="payments-summary-card">

                            <div className="payments-summary-top">

                                <div className="payments-summary-icon total">
                                    <WalletCards size={19} />
                                </div>

                                <div>
                                    <span className="payments-summary-label">
                                        Total
                                    </span>
                                    <span className="payments-summary-caption">
                                        All payments
                                    </span>
                                </div>

                            </div>

                            <strong>
                                {formatCurrency(summary.total)}
                            </strong>

                        </div>

                        <div className="payments-summary-card">

                            <div className="payments-summary-top">

                                <div className="payments-summary-icon paid">
                                    <CheckCircle2 size={19} />
                                </div>

                                <div>
                                    <span className="payments-summary-label">
                                        Paid
                                    </span>
                                    <span className="payments-summary-caption">
                                        Completed payments
                                    </span>
                                </div>

                            </div>

                            <strong>
                                {formatCurrency(summary.paid)}
                            </strong>

                        </div>

                        <div className="payments-summary-card">

                            <div className="payments-summary-top">

                                <div className="payments-summary-icon pending">
                                    <Clock3 size={19} />
                                </div>

                                <div>
                                    <span className="payments-summary-label">
                                        Pending
                                    </span>
                                    <span className="payments-summary-caption">
                                        Awaiting payment
                                    </span>
                                </div>

                            </div>

                            <strong>
                                {formatCurrency(summary.pending)}
                            </strong>

                        </div>

                        <div className="payments-summary-card">

                            <div className="payments-summary-top">

                                <div className="payments-summary-icon overdue">
                                    <AlertCircle size={19} />
                                </div>

                                <div>
                                    <span className="payments-summary-label">
                                        Overdue
                                    </span>
                                    <span className="payments-summary-caption">
                                        Requires attention
                                    </span>
                                </div>

                            </div>

                            <strong>
                                {formatCurrency(summary.overdue)}
                            </strong>

                        </div>

                    </div>

                    {/* FILTERS */}
                    <div className="payments-toolbar">

                        <div className="payments-filter-tabs">

                            {[
                                { label: "All", value: "ALL" },
                                { label: "Paid", value: "PAID" },
                                { label: "Pending", value: "PENDING" },
                                { label: "Overdue", value: "OVERDUE" }
                            ].map((filter) => (

                                <button
                                    type="button"
                                    key={filter.value}
                                    className={
                                        activeFilter === filter.value
                                            ? "active"
                                            : ""
                                    }
                                    onClick={() =>
                                        setActiveFilter(filter.value)
                                    }
                                >
                                    {filter.label}

                                    <span>
                                        {filter.value === "ALL"
                                            ? payments.length
                                            : payments.filter(
                                                (payment) =>
                                                    normalizeStatus(
                                                        payment?.status
                                                    ) === filter.value
                                            ).length}
                                    </span>

                                </button>

                            ))}

                        </div>

                        <span className="payments-result-count">
                            {filteredPayments.length}{" "}
                            {filteredPayments.length === 1
                                ? "payment"
                                : "payments"}
                        </span>

                    </div>

                    {/* EMPTY */}
                    {filteredPayments.length === 0 && (
                        <div className="payments-empty-state">

                            <div className="payments-empty-icon">
                                <CreditCard size={34} />
                            </div>

                            <h2>
                                {payments.length === 0
                                    ? "No Payment History"
                                    : "No Payments Found"}
                            </h2>

                            <p>
                                {payments.length === 0
                                    ? "You don't have any payment records yet."
                                    : `There are no ${activeFilter.toLowerCase()} payments.`}
                            </p>

                            {activeFilter !== "ALL" && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setActiveFilter("ALL")
                                    }
                                >
                                    View All Payments
                                </button>
                            )}

                        </div>
                    )}

                    {/* DESKTOP TABLE */}
                    {filteredPayments.length > 0 && (
                        <div className="payments-table-card">

                            <div className="payments-table-wrapper">

                                <table className="payments-table">

                                    <thead>
                                        <tr>
                                            <th>Payment</th>
                                            <th>Property</th>
                                            <th>Due Date</th>
                                            <th>Payment Date</th>
                                            <th>Method</th>
                                            <th>Status</th>
                                            <th></th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {filteredPayments.map((payment) => (

                                            <tr key={payment.id}>

                                                <td>
                                                    <div className="payment-amount-cell">
                                                        <div className="payment-row-icon">
                                                            <IndianRupee size={16} />
                                                        </div>

                                                        <div>
                                                            <strong>
                                                                {formatCurrency(
                                                                    payment.amount
                                                                )}
                                                            </strong>

                                                            <span>
                                                                Payment #
                                                                {payment.id ?? "—"}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="payment-property-cell">
                                                        <strong>
                                                            {getPropertyName(
                                                                payment
                                                            )}
                                                        </strong>

                                                        <span>
                                                            Lease #
                                                            {payment.leaseId ?? "—"}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="payment-date-cell">
                                                        <CalendarDays size={15} />
                                                        <span>
                                                            {formatDate(
                                                                payment.dueDate
                                                            )}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="payment-date-cell">
                                                        <CalendarDays size={15} />
                                                        <span>
                                                            {formatDate(
                                                                payment.paymentDate
                                                            )}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td>
                                                    <span className="payment-method">
                                                        {payment.paymentMethod ||
                                                            "—"}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span
                                                        className={`payment-status-badge ${getStatusClass(
                                                            payment.status
                                                        )}`}
                                                    >
                                                        {getStatusIcon(
                                                            payment.status
                                                        )}

                                                        <span>
                                                            {getStatusLabel(
                                                                payment.status
                                                            )}
                                                        </span>
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        className="payment-view-btn"
                                                        onClick={() =>
                                                            navigate(
                                                                `/tenant/payments/${payment.id}`
                                                            )
                                                        }
                                                        aria-label={`View payment ${payment.id}`}
                                                    >
                                                        <ChevronRight size={17} />
                                                    </button>
                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        </div>
                    )}

                    {/* MOBILE PAYMENT CARDS */}
                    {filteredPayments.length > 0 && (
                        <div className="payments-mobile-list">

                            {filteredPayments.map((payment) => (

                                <button
                                    type="button"
                                    className="payment-mobile-card"
                                    key={payment.id}
                                    onClick={() =>
                                        navigate(
                                            `/tenant/payments/${payment.id}`
                                        )
                                    }
                                >

                                    <div className="payment-mobile-top">

                                        <div className="payment-mobile-icon">
                                            <IndianRupee size={18} />
                                        </div>

                                        <div className="payment-mobile-amount">
                                            <strong>
                                                {formatCurrency(payment.amount)}
                                            </strong>

                                            <span>
                                                Payment #{payment.id ?? "—"}
                                            </span>
                                        </div>

                                        <span
                                            className={`payment-status-badge ${getStatusClass(
                                                payment.status
                                            )}`}
                                        >
                                            {getStatusIcon(
                                                payment.status,
                                                13
                                            )}

                                            <span>
                                                {getStatusLabel(
                                                    payment.status
                                                )}
                                            </span>
                                        </span>

                                    </div>

                                    <div className="payment-mobile-property">
                                        <strong>
                                            {getPropertyName(payment)}
                                        </strong>

                                        <span>
                                            Lease #{payment.leaseId ?? "—"}
                                        </span>
                                    </div>

                                    <div className="payment-mobile-meta">

                                        <span>
                                            <CalendarDays size={14} />
                                            Due{" "}
                                            {formatDate(payment.dueDate)}
                                        </span>

                                        <span>
                                            <CreditCard size={14} />
                                            {payment.paymentMethod || "—"}
                                        </span>

                                    </div>

                                    <div className="payment-mobile-footer">

                                        <span>
                                            Payment date:{" "}
                                            {formatDate(payment.paymentDate)}
                                        </span>

                                        <ChevronRight size={17} />

                                    </div>

                                </button>

                            ))}

                        </div>
                    )}

                </>
            )}

        </div>
    );
};

export default Payments;

