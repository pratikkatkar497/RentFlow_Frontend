
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";
import {
    AlertCircle,
    ArrowDownRight,
    ArrowUpRight,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock3,
    CreditCard,
    IndianRupee,
    LoaderCircle,
    Plus,
    Search,
    Wallet,
    X
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
    getPayments,
    markPaymentAsPaid
} from "../../../services/paymentService";

import "./Payments.css";

const PAGE_SIZE = 10;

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
        return {
            content: result,
            totalPages: result.length ? 1 : 0,
            totalElements: result.length
        };
    }

    if (Array.isArray(result?.content)) {
        return result;
    }

    return {
        content: [],
        totalPages: 0,
        totalElements: 0
    };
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

const formatCurrency = (value) => {
    const amount = Number(value);

    if (!Number.isFinite(amount)) {
        return "—";
    }

    return amount.toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    });
};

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
        year: "numeric"
    });
};

const normalizeStatus = (status) =>
    String(status || "UNKNOWN").toUpperCase();

const getErrorMessage = (error, fallback) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback;

const Payments = () => {
    const navigate = useNavigate();

    const requestIdRef = useRef(0);
    const submittingRef = useRef(false);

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
    const [transactionReference, setTransactionReference] =
        useState("");
    const [markingId, setMarkingId] = useState(null);

    const loadPayments = useCallback(async () => {
        const requestId = ++requestIdRef.current;

        setLoading(true);
        setError("");

        try {
            const response = await getPayments(
                page,
                PAGE_SIZE,
                statusFilter === "ALL" ? "" : statusFilter
            );

            if (requestId !== requestIdRef.current) {
                return;
            }

            if (response?.success === false) {
                throw new Error(
                    response.message || "Unable to load payments."
                );
            }

            const pageData = unwrapPage(response);

            setPayments(pageData.content || []);
            setTotalPages(Number(pageData.totalPages || 0));
            setTotalElements(Number(pageData.totalElements || 0));
        } catch (err) {
            if (requestId !== requestIdRef.current) {
                return;
            }

            setError(
                getErrorMessage(err, "Failed to load payments.")
            );
            setPayments([]);
            setTotalPages(0);
            setTotalElements(0);
        } finally {
            if (requestId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, [page, statusFilter]);

    useEffect(() => {
        loadPayments();

        return () => {
            requestIdRef.current += 1;
        };
    }, [loadPayments]);

    const filteredPayments = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return payments;

        return payments.filter((payment) => {
            const searchableValues = [
                payment.id,
                payment.tenantName,
                payment.propertyName,
                payment.leaseId,
                payment.transactionReference,
                payment.status,
                payment.paymentMethod,
                formatPaymentType(payment.paymentType)
            ];

            return searchableValues.some((value) =>
                String(value ?? "").toLowerCase().includes(query)
            );
        });
    }, [payments, search]);

    const counts = useMemo(() => {
        return payments.reduce(
            (result, payment) => {
                const status = normalizeStatus(payment.status);

                if (status === "PAID") result.paid += 1;
                if (status === "PENDING") result.pending += 1;
                if (status === "OVERDUE") result.overdue += 1;

                return result;
            },
            {
                paid: 0,
                pending: 0,
                overdue: 0
            }
        );
    }, [payments]);

    const openManualPayment = (payment) => {
        if (submittingRef.current) return;

        setSelectedPayment(payment);
        setRecordedPaymentDate(localDateString());
        setRecordedPaymentMethod("CASH");
        setTransactionReference("");
        setError("");
        setSuccess("");
    };

    const closeManualPayment = () => {
        if (submittingRef.current) return;

        setSelectedPayment(null);
        setTransactionReference("");
    };

    const handleMarkAsPaid = async (event) => {
        event.preventDefault();

        if (!selectedPayment || submittingRef.current) {
            return;
        }

        if (!recordedPaymentDate || !recordedPaymentMethod) {
            setError("Payment date and payment method are required.");
            return;
        }

        if (recordedPaymentDate > localDateString()) {
            setError("Payment date cannot be in the future.");
            return;
        }

        submittingRef.current = true;
        setMarkingId(selectedPayment.id);
        setError("");
        setSuccess("");

        try {
            const response = await markPaymentAsPaid(
                selectedPayment.id,
                {
                    paymentDate: recordedPaymentDate,
                    paymentMethod: recordedPaymentMethod,
                    transactionReference:
                        transactionReference.trim() || null
                }
            );

            if (response?.success === false) {
                throw new Error(
                    response.message || "Unable to record payment."
                );
            }

            const paidPaymentId = selectedPayment.id;

            setSelectedPayment(null);
            setTransactionReference("");
            setSuccess(
                `Payment #${paidPaymentId} has been recorded as paid.`
            );

            await loadPayments();
        } catch (err) {
            setError(
                getErrorMessage(err, "Failed to record the payment.")
            );
        } finally {
            submittingRef.current = false;
            setMarkingId(null);
        }
    };

    const handleFilterChange = (event) => {
        setStatusFilter(event.target.value);
        setPage(0);
        setSearch("");
    };

    const getStatusClass = (status) => {
        switch (normalizeStatus(status)) {
            case "PAID":
                return "owner-status owner-status-paid";
            case "PENDING":
                return "owner-status owner-status-pending";
            case "OVERDUE":
                return "owner-status owner-status-overdue";
            case "FAILED":
                return "owner-status owner-status-failed";
            case "CANCELLED":
                return "owner-status owner-status-cancelled";
            default:
                return "owner-status";
        }
    };

    const getPaymentTypeClass = (type) =>
        String(type || "").toUpperCase() === "SECURITY_DEPOSIT"
            ? "owner-payment-type owner-payment-type-deposit"
            : "owner-payment-type owner-payment-type-rent";

    const clearSearch = () => setSearch("");

    const hasPayments = payments.length > 0;
    const hasSearch = Boolean(search.trim());

    return (
        <main className="owner-payments-page">
            <div className="owner-payments-container">
                <header className="owner-payments-header">
                    <div className="owner-payments-heading">
                        <span className="owner-payments-eyebrow">
                            FINANCIAL MANAGEMENT
                        </span>
                        <h1>Payments</h1>
                        <p>
                            Monitor rent collections, security deposits
                            and offline payment records.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="owner-primary-button owner-record-payment-button"
                        onClick={() => navigate("/payments/new")}
                    >
                        <Plus size={18} />
                        Record Payment
                    </button>
                </header>

                {error && (
                    <div
                        className="owner-payment-alert owner-payment-alert-error"
                        role="alert"
                    >
                        <AlertCircle size={19} />
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={() => setError("")}
                            aria-label="Dismiss error"
                        >
                            <X size={17} />
                        </button>
                    </div>
                )}

                {success && (
                    <div
                        className="owner-payment-alert owner-payment-alert-success"
                        role="status"
                    >
                        <CheckCircle2 size={19} />
                        <span>{success}</span>
                        <button
                            type="button"
                            onClick={() => setSuccess("")}
                            aria-label="Dismiss success"
                        >
                            <X size={17} />
                        </button>
                    </div>
                )}

                <section
                    className="owner-payment-stats"
                    aria-label="Payment summary for current page"
                >
                    <article className="owner-payment-stat-card owner-stat-total">
                        <div className="owner-stat-icon">
                            <Wallet size={19} />
                        </div>
                        <div className="owner-stat-content">
                            <span>Total payments</span>
                            <strong>{totalElements.toLocaleString("en-IN")}</strong>
                            <small>Across all pages</small>
                        </div>
                    </article>

                    <article className="owner-payment-stat-card owner-stat-paid">
                        <div className="owner-stat-icon">
                            <ArrowUpRight size={19} />
                        </div>
                        <div className="owner-stat-content">
                            <span>Paid on this page</span>
                            <strong>{counts.paid}</strong>
                            <small>Recorded successfully</small>
                        </div>
                    </article>

                    <article className="owner-payment-stat-card owner-stat-pending">
                        <div className="owner-stat-icon">
                            <Clock3 size={19} />
                        </div>
                        <div className="owner-stat-content">
                            <span>Pending on this page</span>
                            <strong>{counts.pending}</strong>
                            <small>Awaiting collection</small>
                        </div>
                    </article>

                    <article className="owner-payment-stat-card owner-stat-overdue">
                        <div className="owner-stat-icon">
                            <ArrowDownRight size={19} />
                        </div>
                        <div className="owner-stat-content">
                            <span>Overdue on this page</span>
                            <strong>{counts.overdue}</strong>
                            <small>Past due date</small>
                        </div>
                    </article>
                </section>

                <section className="owner-payments-panel">
                    <div className="owner-payments-panel-header">
                        <div>
                            <h2>Payment records</h2>
                            <p>
                                View and manage rent and security-deposit
                                transactions.
                            </p>
                        </div>

                        <div className="owner-payment-record-count">
                            {hasPayments
                                ? `${payments.length} records loaded`
                                : "Payment records"}
                        </div>
                    </div>

                    <div className="owner-payments-toolbar">
                        <label className="owner-payment-search">
                            <Search size={18} />
                            <input
                                type="search"
                                placeholder="Search payment, tenant, property or reference..."
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                aria-label="Search current payment page"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={clearSearch}
                                    aria-label="Clear search"
                                >
                                    <X size={16} />
                                </button>
                            )}
                        </label>

                        <label className="owner-payment-filter-wrap">
                            <span>Status</span>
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
                        </label>
                    </div>

                    {loading ? (
                        <div className="owner-payments-loading">
                            <LoaderCircle
                                size={29}
                                className="owner-spin"
                            />
                            <strong>Loading payments</strong>
                            <span>Retrieving your payment records...</span>
                        </div>
                    ) : filteredPayments.length === 0 ? (
                        <div className="owner-payments-empty">
                            <div className="owner-empty-icon">
                                {hasSearch ? (
                                    <Search size={25} />
                                ) : (
                                    <CreditCard size={25} />
                                )}
                            </div>
                            <h2>
                                {hasSearch
                                    ? "No matching payments"
                                    : "No payments found"}
                            </h2>
                            <p>
                                {hasSearch
                                    ? "Try a different search term to find a payment on this page."
                                    : statusFilter !== "ALL"
                                        ? "There are no payments with this status on the selected page."
                                        : "Payment records will appear here when they are created."}
                            </p>

                            {hasSearch ? (
                                <button
                                    type="button"
                                    className="owner-secondary-button"
                                    onClick={clearSearch}
                                >
                                    Clear search
                                </button>
                            ) : statusFilter !== "ALL" ? (
                                <button
                                    type="button"
                                    className="owner-secondary-button"
                                    onClick={() =>
                                        setStatusFilter("ALL")
                                    }
                                >
                                    View all statuses
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="owner-primary-button"
                                    onClick={() =>
                                        navigate("/payments/new")
                                    }
                                >
                                    <Plus size={16} />
                                    Record Payment
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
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
                                            const status = normalizeStatus(
                                                payment.status
                                            );

                                            const payable = [
                                                "PENDING",
                                                "OVERDUE"
                                            ].includes(status);

                                            return (
                                                <tr key={payment.id}>
                                                    <td>
                                                        <div className="owner-payment-id">
                                                            <strong>
                                                                #{payment.id}
                                                            </strong>
                                                            <small>
                                                                {payment.transactionReference ||
                                                                    "No reference"}
                                                            </small>
                                                        </div>
                                                    </td>

                                                    <td>
                                                        <span className="owner-table-primary">
                                                            {payment.tenantName ||
                                                                "—"}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <span className="owner-table-primary">
                                                            {payment.propertyName ||
                                                                "—"}
                                                        </span>
                                                    </td>

                                                    <td className="owner-payment-amount">
                                                        {formatCurrency(
                                                            payment.amount
                                                        )}
                                                    </td>

                                                    <td>
                                                        {formatDate(
                                                            payment.dueDate
                                                        )}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={getPaymentTypeClass(
                                                                payment.paymentType
                                                            )}
                                                        >
                                                            {formatPaymentType(
                                                                payment.paymentType
                                                            )}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={getStatusClass(
                                                                payment.status
                                                            )}
                                                        >
                                                            {status.replace(
                                                                /_/g,
                                                                " "
                                                            )}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <div className="owner-payment-actions">
                                                            <button
                                                                type="button"
                                                                className="owner-secondary-button owner-details-button"
                                                                onClick={() =>
                                                                    navigate(
                                                                        `/payments/${payment.id}`
                                                                    )
                                                                }
                                                            >
                                                                Details
                                                            </button>

                                                            {payable && (
                                                                <button
                                                                    type="button"
                                                                    className="owner-paid-button"
                                                                    disabled={
                                                                        markingId ===
                                                                        payment.id
                                                                    }
                                                                    onClick={() =>
                                                                        openManualPayment(
                                                                            payment
                                                                        )
                                                                    }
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

                            <div className="owner-payments-mobile-list">
                                {filteredPayments.map((payment) => {
                                    const status = normalizeStatus(
                                        payment.status
                                    );

                                    const payable = [
                                        "PENDING",
                                        "OVERDUE"
                                    ].includes(status);

                                    return (
                                        <article
                                            className="owner-payment-mobile-card"
                                            key={payment.id}
                                        >
                                            <div className="owner-mobile-card-top">
                                                <div>
                                                    <span className="owner-mobile-payment-label">
                                                        PAYMENT
                                                    </span>
                                                    <strong>
                                                        #{payment.id}
                                                    </strong>
                                                </div>
                                                <span
                                                    className={getStatusClass(
                                                        payment.status
                                                    )}
                                                >
                                                    {status.replace(/_/g, " ")}
                                                </span>
                                            </div>

                                            <div className="owner-mobile-amount">
                                                {formatCurrency(payment.amount)}
                                            </div>

                                            <div className="owner-mobile-details">
                                                <div>
                                                    <span>Tenant</span>
                                                    <strong>
                                                        {payment.tenantName ||
                                                            "—"}
                                                    </strong>
                                                </div>
                                                <div>
                                                    <span>Property</span>
                                                    <strong>
                                                        {payment.propertyName ||
                                                            "—"}
                                                    </strong>
                                                </div>
                                                <div>
                                                    <span>Due date</span>
                                                    <strong>
                                                        {formatDate(
                                                            payment.dueDate
                                                        )}
                                                    </strong>
                                                </div>
                                                <div>
                                                    <span>Payment type</span>
                                                    <strong>
                                                        {formatPaymentType(
                                                            payment.paymentType
                                                        )}
                                                    </strong>
                                                </div>
                                            </div>

                                            <div className="owner-mobile-card-actions">
                                                <button
                                                    type="button"
                                                    className="owner-secondary-button"
                                                    onClick={() =>
                                                        navigate(
                                                            `/payments/${payment.id}`
                                                        )
                                                    }
                                                >
                                                    View details
                                                </button>

                                                {payable && (
                                                    <button
                                                        type="button"
                                                        className="owner-paid-button"
                                                        disabled={
                                                            markingId ===
                                                            payment.id
                                                        }
                                                        onClick={() =>
                                                            openManualPayment(
                                                                payment
                                                            )
                                                        }
                                                    >
                                                        Mark paid
                                                    </button>
                                                )}
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </>
                    )}

                    <footer className="owner-payments-pagination">
                        <div className="owner-pagination-info">
                            <strong>
                                Page {totalPages === 0 ? 0 : page + 1}
                            </strong>
                            <span>of {totalPages}</span>
                            <span className="owner-pagination-total">
                                {totalElements.toLocaleString("en-IN")} total
                                records
                            </span>
                        </div>

                        <div className="owner-pagination-actions">
                            <button
                                type="button"
                                className="owner-secondary-button"
                                disabled={page <= 0 || loading}
                                onClick={() =>
                                    setPage((current) =>
                                        Math.max(0, current - 1)
                                    )
                                }
                            >
                                <ChevronLeft size={16} />
                                Previous
                            </button>

                            <button
                                type="button"
                                className="owner-secondary-button"
                                disabled={
                                    loading ||
                                    totalPages === 0 ||
                                    page + 1 >= totalPages
                                }
                                onClick={() =>
                                    setPage((current) => current + 1)
                                }
                            >
                                Next
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </footer>
                </section>
            </div>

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
                                <span className="owner-modal-eyebrow">
                                    OFFLINE COLLECTION
                                </span>
                                <h2 id="owner-manual-payment-title">
                                    Record payment
                                </h2>
                                <p>
                                    {formatPaymentType(
                                        selectedPayment.paymentType
                                    )}
                                    {" · "}
                                    Payment #{selectedPayment.id}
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
                            <div className="owner-modal-amount-icon">
                                <IndianRupee size={20} />
                            </div>
                            <div>
                                <span>Amount received</span>
                                <strong>
                                    {formatCurrency(selectedPayment.amount)}
                                </strong>
                            </div>
                        </div>

                        {error && (
                            <div
                                className="owner-modal-error"
                                role="alert"
                            >
                                <AlertCircle size={16} />
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleMarkAsPaid}>
                            <label className="owner-form-field">
                                <span>Payment date *</span>
                                <input
                                    type="date"
                                    required
                                    max={localDateString()}
                                    value={recordedPaymentDate}
                                    onChange={(event) => {
                                        setRecordedPaymentDate(
                                            event.target.value
                                        );
                                        setError("");
                                    }}
                                />
                            </label>

                            <label className="owner-form-field">
                                <span>Payment method *</span>
                                <select
                                    required
                                    value={recordedPaymentMethod}
                                    onChange={(event) => {
                                        setRecordedPaymentMethod(
                                            event.target.value
                                        );
                                        setError("");
                                    }}
                                >
                                    <option value="CASH">Cash</option>
                                    <option value="BANK_TRANSFER">
                                        Bank transfer
                                    </option>
                                    <option value="UPI">UPI</option>
                                    <option value="CARD">Card</option>
                                </select>
                            </label>

                            <label className="owner-form-field">
                                <span>
                                    Transaction reference{" "}
                                    <small>(Optional)</small>
                                </span>
                                <input
                                    type="text"
                                    maxLength={150}
                                    placeholder="Receipt number, UTR or reference"
                                    value={transactionReference}
                                    onChange={(event) =>
                                        setTransactionReference(
                                            event.target.value
                                        )
                                    }
                                />
                            </label>

                            <div className="owner-manual-payment-note">
                                <AlertCircle size={16} />
                                <p>
                                    Only confirm this after you have actually
                                    received the payment from the tenant.
                                </p>
                            </div>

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
                                            <LoaderCircle
                                                size={17}
                                                className="owner-spin"
                                            />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 size={17} />
                                            Confirm payment
                                        </>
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
