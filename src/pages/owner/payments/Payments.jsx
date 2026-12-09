
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    LoaderCircle,
    Search,
    X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
    getPayments,
    markPaymentAsPaid,
} from "../../../services/paymentService";
import "./Payments.css";

const localDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const unwrapPage = (response) => {
    let result = response?.data ?? response;
    result = result?.data ?? result;

    if (Array.isArray(result)) {
        return { content: result, totalPages: 1, totalElements: result.length };
    }

    if (Array.isArray(result?.content)) return result;

    return { content: [], totalPages: 0, totalElements: 0 };
};

const formatPaymentType = (type) => {
    switch (String(type || "").toUpperCase()) {
        case "SECURITY_DEPOSIT":
            return "Security Deposit";
        case "RENT":
            return "Rent";
        default:
            return type || "Payment";
    }
};

const formatCurrency = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    });

const formatDate = (value) => {
    if (!value) return "—";

    const parts = String(value).slice(0, 10).split("-");
    if (parts.length !== 3) return "—";

    const date = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
    );

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const Payments = () => {
    const navigate = useNavigate();

    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [search, setSearch] = useState("");

    const [selectedPayment, setSelectedPayment] = useState(null);
    const [recordedPaymentDate, setRecordedPaymentDate] =
        useState(localDateString());
    const [recordedPaymentMethod, setRecordedPaymentMethod] =
        useState("CASH");
    const [transactionReference, setTransactionReference] = useState("");
    const [markingId, setMarkingId] = useState(null);

    const pageSize = 10;

    const loadPayments = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await getPayments(
                page,
                pageSize,
                statusFilter === "ALL" ? "" : statusFilter
            );

            if (response?.success === false) {
                throw new Error(response.message || "Unable to load payments.");
            }

            const pageData = unwrapPage(response);
            setPayments(pageData.content || []);
            setTotalPages(Number(pageData.totalPages || 0));
            setTotalElements(Number(pageData.totalElements || 0));
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Failed to load payments."
            );
        } finally {
            setLoading(false);
        }
    }, [page, statusFilter]);

    useEffect(() => {
        loadPayments();
    }, [loadPayments]);

    const filteredPayments = useMemo(() => {
        const query = search.trim().toLowerCase();

        return payments.filter((payment) => {
            if (!query) return true;

            const values = [
                payment.id,
                payment.tenantName,
                payment.propertyName,
                payment.leaseId,
                payment.transactionReference,
                payment.status,
                formatPaymentType(payment.paymentType),
            ];

            return values.some((value) =>
                String(value ?? "").toLowerCase().includes(query)
            );
        });
    }, [payments, search]);

    const counts = useMemo(() => ({
        paid: payments.filter((item) => item.status === "PAID").length,
        pending: payments.filter((item) => item.status === "PENDING").length,
        overdue: payments.filter((item) => item.status === "OVERDUE").length,
    }), [payments]);

    const openManualPayment = (payment) => {
        setSelectedPayment(payment);
        setRecordedPaymentDate(localDateString());
        setRecordedPaymentMethod("CASH");
        setTransactionReference("");
        setError("");
        setSuccess("");
    };

    const closeManualPayment = () => {
        if (markingId !== null) return;

        setSelectedPayment(null);
        setTransactionReference("");
    };

    const handleMarkAsPaid = async (event) => {
        event.preventDefault();

        if (!selectedPayment) return;

        if (!recordedPaymentDate || !recordedPaymentMethod) {
            setError("Payment date and payment method are required.");
            return;
        }

        try {
            setMarkingId(selectedPayment.id);
            setError("");
            setSuccess("");

            const response = await markPaymentAsPaid(selectedPayment.id, {
                paymentDate: recordedPaymentDate,
                paymentMethod: recordedPaymentMethod,
                transactionReference: transactionReference.trim() || null,
            });

            if (response?.success === false) {
                throw new Error(response.message || "Unable to record payment.");
            }

            setSelectedPayment(null);
            setSuccess(
                `Payment #${selectedPayment.id} has been recorded as paid.`
            );

            await loadPayments();
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Failed to record the payment."
            );
        } finally {
            setMarkingId(null);
        }
    };

    const handleFilterChange = (event) => {
        setStatusFilter(event.target.value);
        setPage(0);
    };

    const getStatusClass = (status) => {
        switch (String(status || "").toUpperCase()) {
            case "PAID":
                return "owner-status owner-status-paid";
            case "PENDING":
                return "owner-status owner-status-pending";
            case "OVERDUE":
                return "owner-status owner-status-overdue";
            case "FAILED":
                return "owner-status owner-status-failed";
            default:
                return "owner-status";
        }
    };

    return (
        <main className="owner-payments-page">
            <header className="owner-payments-header">
                <div>
                    <span className="owner-payments-eyebrow">MANAGEMENT</span>
                    <h1>Payments</h1>
                    <p>Track rent and security-deposit payments and record offline payments.</p>
                </div>

                <button
                    type="button"
                    className="owner-primary-button"
                    onClick={() => navigate("/payments/new")}
                >
                    + Record Payment
                </button>
            </header>

            {error && (
                <div className="owner-payment-alert owner-payment-alert-error" role="alert">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                    <button type="button" onClick={() => setError("")} aria-label="Dismiss error">
                        <X size={16} />
                    </button>
                </div>
            )}

            {success && (
                <div className="owner-payment-alert owner-payment-alert-success" role="status">
                    <CheckCircle2 size={18} />
                    <span>{success}</span>
                    <button type="button" onClick={() => setSuccess("")} aria-label="Dismiss success">
                        <X size={16} />
                    </button>
                </div>
            )}

            <section className="owner-payment-stats">
                <article>
                    <span>Payments on this page</span>
                    <strong>{totalElements}</strong>
                </article>
                <article>
                    <span>Paid on this page</span>
                    <strong>{counts.paid}</strong>
                </article>
                <article>
                    <span>Pending on this page</span>
                    <strong>{counts.pending}</strong>
                </article>
                <article>
                    <span>Overdue on this page</span>
                    <strong>{counts.overdue}</strong>
                </article>
            </section>

            <section className="owner-payments-panel">
                <div className="owner-payments-toolbar">
                    <label className="owner-payment-search">
                        <Search size={17} />
                        <input
                            type="search"
                            placeholder="Search ID, tenant, property, lease or type…"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </label>

                    <select
                        className="owner-payment-filter"
                        value={statusFilter}
                        onChange={handleFilterChange}
                        aria-label="Filter by payment status"
                    >
                        <option value="ALL">All statuses</option>
                        <option value="PENDING">Pending</option>
                        <option value="OVERDUE">Overdue</option>
                        <option value="PAID">Paid</option>
                        <option value="FAILED">Failed</option>
                    </select>
                </div>

                {loading ? (
                    <div className="owner-payments-loading">
                        <LoaderCircle size={26} className="owner-spin" />
                        <span>Loading payments…</span>
                    </div>
                ) : filteredPayments.length === 0 ? (
                    <div className="owner-payments-empty">
                        <h2>No payments found</h2>
                        <p>Try another search term or status filter.</p>
                    </div>
                ) : (
                    <div className="owner-payments-table-wrap">
                        <table className="owner-payments-table">
                            <thead>
                                <tr>
                                    <th>Payment</th>
                                    <th>Tenant</th>
                                    <th>Property</th>
                                    <th>Amount</th>
                                    <th>Due date</th>
                                    <th>Type</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredPayments.map((payment) => {
                                    const payable = ["PENDING", "OVERDUE"].includes(
                                        String(payment.status || "").toUpperCase()
                                    );

                                    return (
                                        <tr key={payment.id}>
                                            <td>
                                                <strong>#{payment.id}</strong>
                                                <small>{payment.transactionReference || "No reference"}</small>
                                            </td>
                                            <td>{payment.tenantName || "—"}</td>
                                            <td>{payment.propertyName || "—"}</td>
                                            <td className="owner-payment-amount">
                                                {formatCurrency(payment.amount)}
                                            </td>
                                            <td>{formatDate(payment.dueDate)}</td>
                                            <td>{formatPaymentType(payment.paymentType)}</td>
                                            <td>
                                                <span className={getStatusClass(payment.status)}>
                                                    {payment.status || "UNKNOWN"}
                                                </span>
                                            </td>
                                            <td>
                                                <div className="owner-payment-actions">
                                                    <button
                                                        type="button"
                                                        className="owner-secondary-button"
                                                        onClick={() => navigate(`/payments/${payment.id}`)}
                                                    >
                                                        Details
                                                    </button>
                                                    {payable && (
                                                        <button
                                                            type="button"
                                                            className="owner-paid-button"
                                                            disabled={markingId === payment.id}
                                                            onClick={() => openManualPayment(payment)}
                                                        >
                                                            Mark paid
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                <footer className="owner-payments-pagination">
                    <span>
                        Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
                    </span>
                    <div>
                        <button
                            type="button"
                            className="owner-secondary-button"
                            disabled={page <= 0 || loading}
                            onClick={() => setPage((current) => Math.max(0, current - 1))}
                        >
                            <ChevronLeft size={16} />
                            Previous
                        </button>
                        <button
                            type="button"
                            className="owner-secondary-button"
                            disabled={loading || totalPages === 0 || page + 1 >= totalPages}
                            onClick={() => setPage((current) => current + 1)}
                        >
                            Next
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </footer>
            </section>

            {selectedPayment && (
                <div
                    className="owner-modal-backdrop"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            closeManualPayment();
                        }
                    }}
                >
                    <section
                        className="owner-payment-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="owner-manual-payment-title"
                    >
                        <header className="owner-modal-header">
                            <div>
                                <h2 id="owner-manual-payment-title">Record offline payment</h2>
                                <p>
                                    {formatPaymentType(selectedPayment.paymentType)}
                                    {" "}· Payment #{selectedPayment.id}
                                </p>
                            </div>
                            <button
                                type="button"
                                className="owner-modal-close"
                                onClick={closeManualPayment}
                                disabled={markingId !== null}
                                aria-label="Close dialog"
                            >
                                <X size={20} />
                            </button>
                        </header>

                        <div className="owner-modal-amount">
                            <span>Amount to record</span>
                            <strong>{formatCurrency(selectedPayment.amount)}</strong>
                        </div>

                        <form onSubmit={handleMarkAsPaid}>
                            <label className="owner-form-field">
                                <span>Payment date *</span>
                                <input
                                    type="date"
                                    required
                                    max={localDateString()}
                                    value={recordedPaymentDate}
                                    onChange={(event) => setRecordedPaymentDate(event.target.value)}
                                />
                            </label>

                            <label className="owner-form-field">
                                <span>Payment method *</span>
                                <select
                                    required
                                    value={recordedPaymentMethod}
                                    onChange={(event) => setRecordedPaymentMethod(event.target.value)}
                                >
                                    <option value="CASH">Cash</option>
                                    <option value="BANK_TRANSFER">Bank transfer</option>
                                    <option value="UPI">UPI</option>
                                    <option value="CARD">Card</option>
                                </select>
                            </label>

                            <label className="owner-form-field">
                                <span>Transaction reference (optional)</span>
                                <input
                                    type="text"
                                    maxLength={150}
                                    placeholder="Receipt number, UTR or reference"
                                    value={transactionReference}
                                    onChange={(event) => setTransactionReference(event.target.value)}
                                />
                            </label>

                            <p className="owner-manual-payment-note">
                                Only confirm this after you have received the money.
                            </p>

                            <div className="owner-modal-actions">
                                <button
                                    type="button"
                                    className="owner-secondary-button"
                                    onClick={closeManualPayment}
                                    disabled={markingId !== null}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="owner-primary-button"
                                    disabled={markingId !== null}
                                >
                                    {markingId === selectedPayment.id ? (
                                        <>
                                            <LoaderCircle size={16} className="owner-spin" />
                                            Saving…
                                        </>
                                    ) : (
                                        "Confirm payment received"
                                    )}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
        </main>
    );
};

export default Payments;
