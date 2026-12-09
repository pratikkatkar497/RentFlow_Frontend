
import { useCallback, useEffect, useState } from "react";
import {
    CreditCard,
    RefreshCw,
    Search,
    ChevronLeft,
    ChevronRight,
    Receipt,
    Building2,
    UserRound,
    CalendarDays,
    CheckCircle2,
    Clock3,
    XCircle,
} from "lucide-react";

import { getSubscriptionPurchaseHistory } from "../../../services/adminService";
import "./SubscriptionPurchases.css";

const PAGE_SIZE = 10;

function SubscriptionPurchases() {
    const [purchases, setPurchases] = useState([]);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("ALL");
    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadPurchases = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await getSubscriptionPurchaseHistory({
                page: currentPage,
                size: PAGE_SIZE,
                status: status === "ALL" ? undefined : status,
                search: search.trim() || undefined,
            });

            if (response?.success && response?.data) {
                const result = response.data;

                setPurchases(
                    Array.isArray(result.content) ? result.content : []
                );
                setTotalPages(result.totalPages || 0);
                setTotalElements(result.totalElements || 0);
            } else {
                setPurchases([]);
                setTotalPages(0);
                setTotalElements(0);
                setError(
                    response?.message ||
                        "Unable to load subscription purchases."
                );
            }
        } catch (err) {
            setPurchases([]);
            setTotalPages(0);
            setTotalElements(0);
            setError(
                err?.response?.data?.message ||
                    err?.message ||
                    "Unable to load subscription purchase history."
            );
        } finally {
            setLoading(false);
        }
    }, [currentPage, status, search]);

    useEffect(() => {
        loadPurchases();
    }, [loadPurchases]);

    const handleSearch = (value) => {
        setSearch(value);
        setCurrentPage(0);
    };

    const handleStatusChange = (value) => {
        setStatus(value);
        setCurrentPage(0);
    };

    const formatCurrency = (amount, currency) => {
        if (amount === null || amount === undefined) return "—";

        try {
            return new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: currency || "INR",
                maximumFractionDigits: 2,
            }).format(amount);
        } catch {
            return `${currency || "INR"} ${amount}`;
        }
    };

    const formatDate = (value) => {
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

    const getStatusIcon = (value) => {
        switch (value) {
            case "PAID":
                return <CheckCircle2 size={14} />;

            case "FAILED":
                return <XCircle size={14} />;

            case "CREATED":
                return <Clock3 size={14} />;

            default:
                return null;
        }
    };

    const getStatusClass = (value) => {
        switch (value) {
            case "PAID":
                return "paid";

            case "FAILED":
                return "failed";

            case "CREATED":
                return "created";

            default:
                return "unknown";
        }
    };

    const handlePreviousPage = () => {
        setCurrentPage((previous) => Math.max(previous - 1, 0));
    };

    const handleNextPage = () => {
        setCurrentPage((previous) =>
            Math.min(previous + 1, totalPages - 1)
        );
    };

    const handleRefresh = () => {
        if (!loading) {
            loadPurchases();
        }
    };

    return (
        <main className="subscription-purchases-page">
            <header className="subscription-purchases-header">
                <div>
                    <div className="subscription-purchases-title">
                        <CreditCard size={26} />
                        <h1>Subscription Purchases</h1>
                    </div>

                    <p>
                        View subscription transactions and purchase history
                        across all RentFlow organizations.
                    </p>
                </div>

                <button
                    type="button"
                    className="subscription-purchases-refresh"
                    onClick={handleRefresh}
                    disabled={loading}
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "spinning" : ""}
                    />
                    {loading ? "Loading..." : "Refresh"}
                </button>
            </header>

            <section className="subscription-purchases-summary">
                <div className="subscription-purchases-summary-card">
                    <div className="summary-icon">
                        <Receipt size={21} />
                    </div>

                    <div>
                        <span>Total Transactions</span>
                        <strong>{totalElements}</strong>
                    </div>
                </div>

                <div className="subscription-purchases-summary-card">
                    <div className="summary-icon">
                        <CreditCard size={21} />
                    </div>

                    <div>
                        <span>Current Page Records</span>
                        <strong>{purchases.length}</strong>
                    </div>
                </div>
            </section>

            <section className="subscription-purchases-panel">
                <div className="subscription-purchases-toolbar">
                    <div className="subscription-purchases-search">
                        <Search size={18} />

                        <input
                            type="text"
                            placeholder="Search owner, email, organization or plan..."
                            value={search}
                            onChange={(event) =>
                                handleSearch(event.target.value)
                            }
                        />
                    </div>

                    <select
                        value={status}
                        onChange={(event) =>
                            handleStatusChange(event.target.value)
                        }
                        aria-label="Filter by payment status"
                    >
                        <option value="ALL">All Statuses</option>
                        <option value="PAID">Paid</option>
                        <option value="CREATED">Created</option>
                        <option value="FAILED">Failed</option>
                    </select>
                </div>

                {error && (
                    <div className="subscription-purchases-error">
                        <span>{error}</span>

                        <button
                            type="button"
                            onClick={loadPurchases}
                        >
                            Retry
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="subscription-purchases-state">
                        <RefreshCw size={24} className="spinning" />
                        <p>Loading subscription purchases...</p>
                    </div>
                ) : !error && purchases.length === 0 ? (
                    <div className="subscription-purchases-state">
                        <Receipt size={34} />
                        <h3>No purchases found</h3>
                        <p>
                            No subscription transactions match your search.
                        </p>
                    </div>
                ) : !error ? (
                    <>
                        <div className="subscription-purchases-table-wrapper">
                            <table className="subscription-purchases-table">
                                <thead>
                                    <tr>
                                        <th>Owner</th>
                                        <th>Organization</th>
                                        <th>Plan</th>
                                        <th>Amount</th>
                                        <th>Status</th>
                                        <th>Purchase Date</th>
                                        <th>Paid Date</th>
                                        <th>Payment Details</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {purchases.map((purchase) => (
                                        <tr key={purchase.paymentOrderId}>
                                            <td>
                                                <div className="purchase-owner">
                                                    <div className="purchase-avatar">
                                                        <UserRound size={17} />
                                                    </div>

                                                    <div>
                                                        <strong>
                                                            {purchase.ownerName || "—"}
                                                        </strong>
                                                        <span>
                                                            {purchase.ownerEmail || "—"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="purchase-organization">
                                                    <Building2 size={15} />
                                                    <span>
                                                        {purchase.organizationName || "—"}
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                <span className="purchase-plan">
                                                    {purchase.planName || "—"}
                                                </span>
                                            </td>

                                            <td className="purchase-amount">
                                                {formatCurrency(
                                                    purchase.amount,
                                                    purchase.currency
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={`purchase-status ${getStatusClass(
                                                        purchase.status
                                                    )}`}
                                                >
                                                    {getStatusIcon(purchase.status)}
                                                    {purchase.status || "UNKNOWN"}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="purchase-date">
                                                    <CalendarDays size={14} />
                                                    <span>
                                                        {formatDate(purchase.createdAt)}
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="purchase-date">
                                                    <CalendarDays size={14} />
                                                    <span>
                                                        {formatDate(purchase.paidAt)}
                                                    </span>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="purchase-payment-details">
                                                    <span>
                                                        <strong>Order:</strong>{" "}
                                                        {purchase.razorpayOrderId || "—"}
                                                    </span>

                                                    <span>
                                                        <strong>Payment:</strong>{" "}
                                                        {purchase.razorpayPaymentId || "—"}
                                                    </span>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <footer className="subscription-purchases-pagination">
                            <span>
                                Showing {purchases.length > 0
                                    ? currentPage * PAGE_SIZE + 1
                                    : 0}
                                {" - "}
                                {currentPage * PAGE_SIZE + purchases.length}
                                {" of "}
                                {totalElements} transactions
                            </span>

                            <div>
                                <button
                                    type="button"
                                    onClick={handlePreviousPage}
                                    disabled={currentPage === 0 || loading}
                                    aria-label="Previous page"
                                >
                                    <ChevronLeft size={17} />
                                </button>

                                <span>
                                    Page {totalPages === 0 ? 0 : currentPage + 1}
                                    {" of "}
                                    {totalPages}
                                </span>

                                <button
                                    type="button"
                                    onClick={handleNextPage}
                                    disabled={
                                        currentPage >= totalPages - 1 ||
                                        loading ||
                                        totalPages === 0
                                    }
                                    aria-label="Next page"
                                >
                                    <ChevronRight size={17} />
                                </button>
                            </div>
                        </footer>
                    </>
                ) : null}
            </section>
        </main>
    );
}

export default SubscriptionPurchases;
