
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    CalendarDays,
    CheckCircle2,
    ChevronRight,
    CreditCard,
    IndianRupee,
    LoaderCircle,
    RefreshCw,
    Search,
    WalletCards,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
    createRentRazorpayOrder,
    getMyPayments,
    verifyRentRazorpayPayment,
} from "../../../services/paymentService";
import "./Payments.css";

let razorpayScriptPromise = null;

const getApiMessage = (error, fallback) =>
    error?.response?.data?.message || error?.message || fallback;

const unwrapPayments = (response) => {
    let result = response?.data ?? response;
    result = result?.data ?? result;

    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.content)) return result.content;

    return [];
};

const normalizeStatus = (status) => String(status || "").toUpperCase();
const normalizeType = (type) => String(type || "").toUpperCase();

const getPaymentLabel = (payment) => {
    switch (normalizeType(payment?.paymentType)) {
        case "SECURITY_DEPOSIT":
            return "Security Deposit";
        case "MAINTENANCE":
            return "Maintenance";
        case "RENT":
            return "Rent";
        default:
            return payment?.paymentType || "Payment";
    }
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

    return Number(value).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    });
};

const formatDate = (value) => {
    if (!value) return "—";

    const parts = String(value).slice(0, 10).split("-");
    if (parts.length !== 3 || parts.some((part) => !part)) return "—";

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

const isPayable = (payment) => {
    const type = normalizeType(payment?.paymentType);
    const status = normalizeStatus(payment?.status);

    return (
        ["RENT", "SECURITY_DEPOSIT", "MAINTENANCE"].includes(type) &&
        ["PENDING", "OVERDUE"].includes(status)
    );
};

const getStatusClass = (status) => {
    switch (normalizeStatus(status)) {
        case "PAID":
            return "status-paid";
        case "PENDING":
            return "status-pending";
        case "OVERDUE":
            return "status-overdue";
        case "FAILED":
        case "CANCELLED":
            return "status-failed";
        default:
            return "status-default";
    }
};

const getPaymentActionLabel = (payment, mobile = false) => {
    const type = normalizeType(payment?.paymentType);

    if (type === "SECURITY_DEPOSIT") {
        return mobile ? "Pay Security Deposit Online" : "Pay Deposit";
    }

    if (type === "MAINTENANCE") {
        return mobile ? "Pay Maintenance Online" : "Pay Maintenance";
    }

    return mobile ? "Pay Rent Online" : "Pay Rent";
};

const loadRazorpayScript = () => {
    if (window.Razorpay) return Promise.resolve(true);

    if (razorpayScriptPromise) return razorpayScriptPromise;

    razorpayScriptPromise = new Promise((resolve) => {
        const src = "https://checkout.razorpay.com/v1/checkout.js";
        let script = document.querySelector(`script[src="${src}"]`);

        const finish = (loaded) => {
            const available = Boolean(loaded && window.Razorpay);
            resolve(available);
        };

        if (script) {
            if (script.dataset.loaded === "true" && window.Razorpay) {
                finish(true);
                return;
            }

            if (script.dataset.failed === "true") {
                finish(false);
                return;
            }

            script.addEventListener(
                "load",
                () => {
                    script.dataset.loaded = "true";
                    finish(true);
                },
                { once: true }
            );

            script.addEventListener(
                "error",
                () => {
                    script.dataset.failed = "true";
                    finish(false);
                },
                { once: true }
            );

            // Handle a script that completed before listeners were attached.
            if (script.readyState === "complete" || script.readyState === "loaded") {
                finish(Boolean(window.Razorpay));
            }

            return;
        }

        script = document.createElement("script");
        script.src = src;
        script.async = true;

        script.onload = () => {
            script.dataset.loaded = "true";
            finish(true);
        };

        script.onerror = () => {
            script.dataset.failed = "true";
            finish(false);
        };

        document.body.appendChild(script);
    }).finally(() => {
        if (!window.Razorpay) {
            razorpayScriptPromise = null;
        }
    });

    return razorpayScriptPromise;
};

const Payments = () => {
    const navigate = useNavigate();

    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [checkoutError, setCheckoutError] = useState("");
    const [checkoutMessage, setCheckoutMessage] = useState("");
    const [checkoutPaymentId, setCheckoutPaymentId] = useState(null);
    const [filter, setFilter] = useState("ALL");
    const [search, setSearch] = useState("");

    const requestIdRef = useRef(0);
    const mountedRef = useRef(false);
    const checkoutLockRef = useRef(false);

    const fetchPayments = useCallback(async (isRefresh = false) => {
        const requestId = ++requestIdRef.current;

        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await getMyPayments();

            if (requestId !== requestIdRef.current) return;

            if (response?.success === false) {
                throw new Error(response.message || "Unable to load payments.");
            }

            setPayments(unwrapPayments(response));
        } catch (err) {
            if (requestId !== requestIdRef.current) return;

            setError(getApiMessage(err, "Unable to load your payments."));
            console.error("Failed to fetch tenant payments:", err);
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        fetchPayments();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [fetchPayments]);

    const handlePayPayment = async (payment) => {
        const paymentId = payment?.id;
        const type = normalizeType(payment?.paymentType);
        const status = normalizeStatus(payment?.status);

        if (!paymentId || checkoutLockRef.current) return;

        if (!["RENT", "SECURITY_DEPOSIT", "MAINTENANCE"].includes(type)) {
            setCheckoutError(
                "Online payment is not supported for this payment type."
            );
            return;
        }

        if (!["PENDING", "OVERDUE"].includes(status)) {
            setCheckoutError("Only pending or overdue payments can be paid.");
            return;
        }

        const label = {
            RENT: "Rent",
            SECURITY_DEPOSIT: "Security deposit",
            MAINTENANCE: "Maintenance",
        }[type];

        checkoutLockRef.current = true;
        setCheckoutPaymentId(paymentId);
        setCheckoutError("");
        setCheckoutMessage("");

        const releaseCheckout = () => {
            checkoutLockRef.current = false;

            if (mountedRef.current) {
                setCheckoutPaymentId(null);
            }
        };

        try {
            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded || !window.Razorpay) {
                throw new Error(
                    "Razorpay Checkout could not be loaded. Please try again."
                );
            }

            const response = await createRentRazorpayOrder(paymentId);

            if (response?.success === false) {
                throw new Error(
                    response.message || "Could not create a payment order."
                );
            }

            const order = response?.data ?? response;

            if (
                !order?.keyId ||
                !order?.orderId ||
                !Number.isFinite(Number(order?.amount)) ||
                Number(order.amount) <= 0
            ) {
                throw new Error(
                    "The server returned invalid Razorpay order details."
                );
            }

            const checkout = new window.Razorpay({
                key: order.keyId,
                amount: Number(order.amount),
                currency: order.currency || "INR",
                name: "RentFlow",
                description: order.description || `${label} payment #${paymentId}`,
                order_id: order.orderId,
                theme: { color: "#2563eb" },
                modal: {
                    ondismiss: releaseCheckout,
                },
                handler: async (gatewayResponse) => {
                    try {
                        const verification = await verifyRentRazorpayPayment({
                            razorpayOrderId: gatewayResponse.razorpay_order_id,
                            razorpayPaymentId: gatewayResponse.razorpay_payment_id,
                            razorpaySignature: gatewayResponse.razorpay_signature,
                        });

                        if (verification?.success === false) {
                            throw new Error(
                                verification.message || "Payment verification failed."
                            );
                        }

                        if (mountedRef.current) {
                            setCheckoutMessage(
                                `${label} payment has been verified successfully.`
                            );
                        }

                        await fetchPayments(true);
                    } catch (err) {
                        if (mountedRef.current) {
                            setCheckoutError(
                                getApiMessage(
                                    err,
                                    "Payment verification is incomplete. Refresh your payment history before trying again."
                                )
                            );
                        }
                    } finally {
                        releaseCheckout();
                    }
                },
            });

            checkout.on("payment.failed", (event) => {
                if (mountedRef.current) {
                    setCheckoutError(
                        event?.error?.description ||
                            "Razorpay could not complete the payment. Please try again."
                    );
                }

                releaseCheckout();
            });

            checkout.open();
        } catch (err) {
            if (mountedRef.current) {
                setCheckoutError(
                    getApiMessage(err, "Unable to start the payment.")
                );
            }

            releaseCheckout();
        }
    };

    const visiblePayments = useMemo(() => {
        const query = search.trim().toLowerCase();

        return payments.filter((payment) => {
            const status = normalizeStatus(payment.status);
            const type = normalizeType(payment.paymentType);

            const matchesFilter =
                filter === "ALL" ||
                (filter === "DUE" &&
                    ["PENDING", "OVERDUE"].includes(status)) ||
                (filter === "PAID" && status === "PAID") ||
                (filter === "RENT" && type === "RENT") ||
                (filter === "SECURITY_DEPOSIT" &&
                    type === "SECURITY_DEPOSIT") ||
                (filter === "MAINTENANCE" && type === "MAINTENANCE");

            const searchable = [
                payment.id,
                payment.paymentType,
                payment.status,
                payment.transactionReference,
                payment.propertyName,
                payment.leaseId,
            ]
                .join(" ")
                .toLowerCase();

            return matchesFilter && (!query || searchable.includes(query));
        });
    }, [payments, filter, search]);

    const summary = useMemo(() => {
        return payments.reduce(
            (totals, payment) => {
                const status = normalizeStatus(payment.status);
                const amount = Number(payment.amount);

                if (["PENDING", "OVERDUE"].includes(status)) {
                    totals.totalDue += Number.isFinite(amount) ? amount : 0;
                }

                if (status === "PAID") {
                    totals.completed += 1;
                }

                return totals;
            },
            { totalDue: 0, completed: 0 }
        );
    }, [payments]);

    if (loading) {
        return (
            <main className="tenant-payments-page">
                <div className="tenant-payments-loading">
                    <LoaderCircle className="spin" size={30} />
                    <p>Loading your payments...</p>
                </div>
            </main>
        );
    }

    return (
        <main className="tenant-payments-page">
            <header className="tenant-payments-header">
                <div>
                    <span className="tenant-eyebrow">ACCOUNT</span>
                    <h1>My Payments</h1>
                    <p>
                        View rent, security deposits, due dates and payment
                        history.
                    </p>
                </div>

                <button
                    type="button"
                    className="tenant-refresh-button"
                    onClick={() => fetchPayments(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={16}
                        className={refreshing ? "spin" : ""}
                    />
                    <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
                </button>
            </header>

            {error && (
                <div className="tenant-alert tenant-alert-error" role="alert">
                    <AlertCircle size={18} />
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => fetchPayments()}
                        disabled={loading}
                    >
                        Retry
                    </button>
                </div>
            )}

            {checkoutError && (
                <div className="tenant-alert tenant-alert-error" role="alert">
                    <AlertCircle size={18} />
                    <span>{checkoutError}</span>
                    <button
                        type="button"
                        onClick={() => setCheckoutError("")}
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {checkoutMessage && (
                <div className="tenant-alert tenant-alert-success" role="status">
                    <CheckCircle2 size={18} />
                    <span>{checkoutMessage}</span>
                    <button
                        type="button"
                        onClick={() => setCheckoutMessage("")}
                    >
                        Dismiss
                    </button>
                </div>
            )}

            <section className="tenant-payment-summary">
                <article className="tenant-summary-card">
                    <div className="tenant-summary-icon blue">
                        <WalletCards size={21} />
                    </div>
                    <div>
                        <span>Payments recorded</span>
                        <strong>{payments.length}</strong>
                    </div>
                </article>

                <article className="tenant-summary-card">
                    <div className="tenant-summary-icon amber">
                        <CalendarDays size={21} />
                    </div>
                    <div>
                        <span>Total outstanding</span>
                        <strong>{formatCurrency(summary.totalDue)}</strong>
                    </div>
                </article>

                <article className="tenant-summary-card">
                    <div className="tenant-summary-icon green">
                        <CheckCircle2 size={21} />
                    </div>
                    <div>
                        <span>Payments completed</span>
                        <strong>{summary.completed}</strong>
                    </div>
                </article>
            </section>

            <section className="tenant-payments-panel">
                <div className="tenant-payments-toolbar">
                    <div className="tenant-payment-search">
                        <Search size={17} />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search payment type, ID or reference..."
                            aria-label="Search payments"
                        />
                    </div>

                    <select
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                        aria-label="Filter payments"
                    >
                        <option value="ALL">All payments</option>
                        <option value="DUE">Pending and overdue</option>
                        <option value="PAID">Paid</option>
                        <option value="RENT">Rent only</option>
                        <option value="SECURITY_DEPOSIT">
                            Security deposits
                        </option>
                        <option value="MAINTENANCE">Maintenance</option>
                    </select>
                </div>

                {visiblePayments.length === 0 ? (
                    <div className="tenant-payments-empty">
                        <div className="tenant-empty-icon">
                            <CreditCard size={30} />
                        </div>
                        <h2>
                            {payments.length === 0
                                ? "No payments yet"
                                : "No matching payments"}
                        </h2>
                        <p>
                            {payments.length === 0
                                ? "Your rent, security deposit and other payment records will appear here."
                                : "Try changing your search or payment filter."}
                        </p>
                        {(search || filter !== "ALL") && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch("");
                                    setFilter("ALL");
                                }}
                            >
                                Clear filters
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="tenant-payments-table-wrap">
                            <table className="tenant-payments-table">
                                <thead>
                                    <tr>
                                        <th>Payment</th>
                                        <th>Amount</th>
                                        <th>Due date</th>
                                        <th>Paid date</th>
                                        <th>Status</th>
                                        <th>Transaction</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {visiblePayments.map((payment) => {
                                        const status = normalizeStatus(
                                            payment.status
                                        );

                                        return (
                                            <tr key={payment.id}>
                                                <td>
                                                    <strong>
                                                        {getPaymentLabel(payment)}
                                                    </strong>
                                                    <small>
                                                        Payment #{payment.id}
                                                    </small>
                                                </td>

                                                <td className="tenant-amount">
                                                    {formatCurrency(payment.amount)}
                                                </td>

                                                <td>{formatDate(payment.dueDate)}</td>
                                                <td>
                                                    {formatDate(payment.paymentDate)}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`tenant-status ${getStatusClass(
                                                            status
                                                        )}`}
                                                    >
                                                        {status || "UNKNOWN"}
                                                    </span>
                                                </td>

                                                <td className="tenant-transaction">
                                                    {payment.transactionReference ||
                                                        "—"}
                                                </td>

                                                <td>
                                                    {isPayable(payment) ? (
                                                        <button
                                                            type="button"
                                                            className="tenant-pay-button"
                                                            disabled={
                                                                checkoutPaymentId !== null
                                                            }
                                                            onClick={() =>
                                                                handlePayPayment(
                                                                    payment
                                                                )
                                                            }
                                                        >
                                                            {checkoutPaymentId ===
                                                            payment.id ? (
                                                                <>
                                                                    <LoaderCircle
                                                                        size={15}
                                                                        className="spin"
                                                                    />
                                                                    Processing...
                                                                </>
                                                            ) : (
                                                                getPaymentActionLabel(
                                                                    payment
                                                                )
                                                            )}
                                                        </button>
                                                    ) : (
                                                        <span className="tenant-no-action">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className="tenant-payment-cards">
                            {visiblePayments.map((payment) => {
                                const status = normalizeStatus(payment.status);

                                return (
                                    <article
                                        className="tenant-payment-card"
                                        key={payment.id}
                                    >
                                        <div className="tenant-payment-card-top">
                                            <div>
                                                <span className="tenant-card-label">
                                                    {getPaymentLabel(payment)}
                                                </span>
                                                <strong>Payment #{payment.id}</strong>
                                            </div>

                                            <span
                                                className={`tenant-status ${getStatusClass(
                                                    status
                                                )}`}
                                            >
                                                {status || "UNKNOWN"}
                                            </span>
                                        </div>

                                        <div className="tenant-card-amount">
                                            {formatCurrency(payment.amount)}
                                        </div>

                                        <div className="tenant-card-details">
                                            <div>
                                                <span>Due date</span>
                                                <strong>
                                                    {formatDate(payment.dueDate)}
                                                </strong>
                                            </div>
                                            <div>
                                                <span>Paid date</span>
                                                <strong>
                                                    {formatDate(payment.paymentDate)}
                                                </strong>
                                            </div>
                                        </div>

                                        {payment.transactionReference && (
                                            <p className="tenant-card-reference">
                                                Transaction reference:{" "}
                                                {payment.transactionReference}
                                            </p>
                                        )}

                                        {isPayable(payment) && (
                                            <button
                                                type="button"
                                                className="tenant-pay-button tenant-pay-button-full"
                                                disabled={
                                                    checkoutPaymentId !== null
                                                }
                                                onClick={() =>
                                                    handlePayPayment(payment)
                                                }
                                            >
                                                {checkoutPaymentId ===
                                                payment.id ? (
                                                    <>
                                                        <LoaderCircle
                                                            size={15}
                                                            className="spin"
                                                        />
                                                        Processing...
                                                    </>
                                                ) : (
                                                    getPaymentActionLabel(
                                                        payment,
                                                        true
                                                    )
                                                )}
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            className="tenant-payment-details-link"
                                            onClick={() =>
                                                navigate(
                                                    `/tenant/payments/${payment.id}`
                                                )
                                            }
                                        >
                                            View payment details
                                            <ChevronRight size={15} />
                                        </button>
                                    </article>
                                );
                            })}
                        </div>
                    </>
                )}
            </section>

            <p className="tenant-payment-footnote">
                <CheckCircle2 size={15} />
                Payments are marked as paid only after the backend verifies the
                Razorpay transaction.
            </p>
        </main>
    );
};

export default Payments;
