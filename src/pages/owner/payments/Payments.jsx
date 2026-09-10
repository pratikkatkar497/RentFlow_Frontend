import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    getPayments,
    markPaymentAsPaid,
} from "../../../services/paymentService";
import "./Payments.css";

const Payments = () => {
    const navigate = useNavigate();

    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [page, setPage] = useState(0);
const [totalPages, setTotalPages] = useState(0);
const pageSize = 10;

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");

    const [markingId, setMarkingId] = useState(null);
    const [showConfirm, setShowConfirm] = useState(false);
    const [selectedPayment, setSelectedPayment] = useState(null);

 useEffect(() => {
    loadPayments();
}, [page, statusFilter]);

const loadPayments = async () => {
    try {
        setLoading(true);
        setError("");

        const response = await getPayments(
            page,
            pageSize,
            statusFilter === "ALL" ? "" : statusFilter
        );

        console.log("Payments API response:", response);

        const pageData = response?.data;

        setPayments(pageData?.content || []);
        setTotalPages(pageData?.totalPages || 0);

    } catch (err) {
        console.error("Failed to load payments:", err);

        setError(
            err.response?.data?.message ||
            "Failed to load payments."
        );
    } finally {
        setLoading(false);
    }
};

const handleStatusChange = (value) => {
    setStatusFilter(value);
    setPage(0);
};

    const filteredPayments = useMemo(() => {
        return payments.filter((payment) => {
            const searchValue = search.toLowerCase().trim();

            const matchesSearch =
                !searchValue ||
                String(payment.id || "")
                    .toLowerCase()
                    .includes(searchValue) ||
                String(payment.tenantName || "")
                    .toLowerCase()
                    .includes(searchValue) ||
                String(payment.propertyName || "")
                    .toLowerCase()
                    .includes(searchValue) ||
                String(payment.leaseId || "")
                    .toLowerCase()
                    .includes(searchValue);

            const matchesStatus =
                statusFilter === "ALL" ||
                payment.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [payments, search, statusFilter]);

    const getStatusClass = (status) => {
        switch (status) {
            case "PAID":
                return "payment-status paid";

            case "OVERDUE":
                return "payment-status overdue";

            case "PENDING":
                return "payment-status pending";

            default:
                return "payment-status";
        }
    };

    const formatDate = (date) => {
        if (!date) {
            return "-";
        }

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const formatAmount = (amount) => {
        if (amount === null || amount === undefined) {
            return "₹0";
        }

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(amount);
    };

    const handleMarkAsPaid = async () => {
        if (!selectedPayment) {
            return;
        }

        try {
            setMarkingId(selectedPayment.id);
            setError("");

            await markPaymentAsPaid(selectedPayment.id);

            setShowConfirm(false);
            setSelectedPayment(null);

            await loadPayments();
        } catch (err) {
            console.error("Failed to mark payment as paid:", err);

            setError(
                err.response?.data?.message ||
                "Failed to mark payment as paid."
            );
        } finally {
            setMarkingId(null);
        }
    };

    const openPaymentDetails = (id) => {
        navigate(`/payments/${id}`);
    };

    if (loading) {
        return (
            <div className="payments-page">
                <div className="payments-header">
                    <div>
                        <div className="payment-skeleton-title"></div>
                        <div className="payment-skeleton-subtitle"></div>
                    </div>
                </div>

                <div className="payments-skeleton-grid">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div
                            className="payment-skeleton-card"
                            key={index}
                        >
                            <div className="skeleton-line large"></div>
                            <div className="skeleton-line"></div>
                            <div className="skeleton-line"></div>
                            <div className="skeleton-line small"></div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="payments-page">

            {/* Header */}
            <div className="payments-header">
                <div>
                    <h1>Payments</h1>
                    <p>
                        Track rent payments, due dates and payment status.
                    </p>
                </div>

                <button
                    type="button"
                    className="record-payment-btn"
                    onClick={() => navigate("/payments/new")}
                >
                    + Record Payment
                </button>
            </div>

            {/* Error */}
            {error && (
                <div className="payments-error">
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={loadPayments}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Filters */}
            <div className="payments-toolbar">

                <div className="payment-search">
                    <span className="search-icon">⌕</span>

                    <input
                        type="text"
                        placeholder="Search by payment ID, tenant, property or lease..."
                        value={search}
                        onChange={(e) =>
                            setSearch(e.target.value)
                        }
                    />
                </div>

               <select
    value={statusFilter}
    onChange={(e) =>
        handleStatusChange(e.target.value)
    }
    className="payment-status-filter"
>
                    <option value="ALL">All Status</option>
                    <option value="PAID">Paid</option>
                    <option value="PENDING">Pending</option>
                    <option value="OVERDUE">Overdue</option>
                </select>

            </div>

            {/* Summary */}
            <div className="payment-summary">
                <div className="payment-summary-card">
                    <span>Total Payments</span>
                    <strong>{payments.length}</strong>
                </div>

                <div className="payment-summary-card">
                    <span>Paid</span>
                    <strong>
                        {
                            payments.filter(
                                (payment) =>
                                    payment.status === "PAID"
                            ).length
                        }
                    </strong>
                </div>

                <div className="payment-summary-card">
                    <span>Pending</span>
                    <strong>
                        {
                            payments.filter(
                                (payment) =>
                                    payment.status === "PENDING"
                            ).length
                        }
                    </strong>
                </div>

                <div className="payment-summary-card">
                    <span>Overdue</span>
                    <strong>
                        {
                            payments.filter(
                                (payment) =>
                                    payment.status === "OVERDUE"
                            ).length
                        }
                    </strong>
                </div>
            </div>

            {/* Empty State */}
            {filteredPayments.length === 0 ? (
                <div className="payments-empty">

                    <div className="payment-empty-icon">
                        ₹
                    </div>

                    <h2>
                        {payments.length === 0
                            ? "No payments found"
                            : "No matching payments"}
                    </h2>

                    <p>
                        {payments.length === 0
                            ? "Record your first payment to start tracking rental payments."
                            : "Try changing your search or status filter."}
                    </p>

                    {payments.length === 0 && (
                        <button
                            type="button"
                            className="record-payment-btn"
                            onClick={() =>
                                navigate("/payments/new")
                            }
                        >
                            + Record Payment
                        </button>
                    )}

                </div>
            ) : (

                /* Payment Table */
                <div className="payments-table-container">

                    <table className="payments-table">

                        <thead>
                            <tr>
                                <th>Payment</th>
                                <th>Tenant</th>
                                <th>Property</th>
                                <th>Lease</th>
                                <th>Amount</th>
                                <th>Due Date</th>
                                <th>Payment Date</th>
                                <th>Method</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredPayments.map((payment) => (
                                <tr key={payment.id}>

                                    <td>
                                        <button
                                            type="button"
                                            className="payment-id"
                                            onClick={() =>
                                                openPaymentDetails(
                                                    payment.id
                                                )
                                            }
                                        >
                                            #{payment.id}
                                        </button>
                                    </td>

                                    <td>
                                        <div className="tenant-cell">
                                            <div className="tenant-avatar">
                                                {payment.tenantName
                                                    ?.charAt(0)
                                                    ?.toUpperCase() || "T"}
                                            </div>

                                            <span>
                                                {payment.tenantName ||
                                                    "-"}
                                            </span>
                                        </div>
                                    </td>

                                    <td>
                                        {payment.propertyName || "-"}
                                    </td>

                                    <td>
                                        #{payment.leaseId || "-"}
                                    </td>

                                    <td className="payment-amount">
                                        {formatAmount(
                                            payment.amount
                                        )}
                                    </td>

                                    <td>
                                        {formatDate(
                                            payment.dueDate
                                        )}
                                    </td>

                                    <td>
                                        {formatDate(
                                            payment.paymentDate
                                        )}
                                    </td>

                                    <td>
                                        {payment.paymentMethod ||
                                            "-"}
                                    </td>

                                    <td>
                                        <span
                                            className={getStatusClass(
                                                payment.status
                                            )}
                                        >
                                            {payment.status ||
                                                "UNKNOWN"}
                                        </span>
                                    </td>

                                    <td>
                                        <div className="payment-actions">

                                            <button
                                                type="button"
                                                className="view-payment-btn"
                                                onClick={() =>
                                                    openPaymentDetails(
                                                        payment.id
                                                    )
                                                }
                                            >
                                                View
                                            </button>

                                            {payment.status !==
                                                "PAID" && (
                                                <button
                                                    type="button"
                                                    className="mark-paid-btn"
                                                    disabled={
                                                        markingId ===
                                                        payment.id
                                                    }
                                                    onClick={() => {
                                                        setSelectedPayment(
                                                            payment
                                                        );
                                                        setShowConfirm(
                                                            true
                                                        );
                                                    }}
                                                >
                                                    {markingId ===
                                                    payment.id
                                                        ? "..."
                                                        : "Mark Paid"}
                                                </button>
                                            )}

                                        </div>
                                    </td>

                                </tr>
                            ))}
                        </tbody>

                    </table>

                    {totalPages > 1 && (
    <div className="payments-pagination">

        <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
        >
            Previous
        </button>

        <span>
            Page {page + 1} of {totalPages}
        </span>

        <button
            type="button"
            disabled={page >= totalPages - 1}
            onClick={() => setPage(page + 1)}
        >
            Next
        </button>

    </div>
)}

                </div>
            )}

            {/* Confirmation Modal */}
            {showConfirm && selectedPayment && (
                <div className="payment-modal-overlay">

                    <div className="payment-confirm-modal">

                        <div className="payment-confirm-icon">
                            ₹
                        </div>

                        <h2>Mark Payment as Paid?</h2>

                        <p>
                            Are you sure you want to mark payment{" "}
                            <strong>
                                #{selectedPayment.id}
                            </strong>{" "}
                            of{" "}
                            <strong>
                                {formatAmount(
                                    selectedPayment.amount
                                )}
                            </strong>{" "}
                            as paid?
                        </p>

                        <div className="payment-confirm-actions">

                            <button
                                type="button"
                                className="cancel-payment-btn"
                                disabled={markingId !== null}
                                onClick={() => {
                                    setShowConfirm(false);
                                    setSelectedPayment(null);
                                }}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="confirm-paid-btn"
                                disabled={markingId !== null}
                                onClick={handleMarkAsPaid}
                            >
                                {markingId !== null
                                    ? "Processing..."
                                    : "Yes, Mark Paid"}
                            </button>

                        </div>

                    </div>

                </div>
            )}

        </div>
    );
};

export default Payments;