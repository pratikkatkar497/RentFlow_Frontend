
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  AlertCircle,
  IndianRupee,
  Layers3,
  X,
} from "lucide-react";

import { getSubscriptionPurchaseHistory } from "../../../services/adminService";
import "./SubscriptionPurchases.css";

const PAGE_SIZE = 10;
const SEARCH_DELAY = 350;

function extractPurchasePage(response) {
  if (response?.success === false) {
    throw new Error(
      response.message || "Unable to load subscription purchases."
    );
  }

  let data = response?.data ?? response;

  if (data?.success === false) {
    throw new Error(
      data.message || "Unable to load subscription purchases."
    );
  }

  if (data?.data !== undefined) {
    data = data.data;
  }

  if (Array.isArray(data)) {
    return {
      content: data,
      totalElements: data.length,
      totalPages: data.length ? 1 : 0,
    };
  }

  if (Array.isArray(data?.content)) {
    return {
      content: data.content,
      totalElements: Number(data.totalElements ?? data.content.length),
      totalPages: Number(
        data.totalPages ?? (data.content.length ? 1 : 0)
      ),
    };
  }

  throw new Error("The server returned an unexpected purchase-history format.");
}

function formatCurrency(amount, currency = "INR") {
  if (amount === null || amount === undefined || amount === "") {
    return "—";
  }

  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) {
    return `${currency} ${amount}`;
  }

  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency || "INR",
      maximumFractionDigits: 2,
    }).format(numericAmount);
  } catch {
    return `${currency || "INR"} ${numericAmount.toLocaleString("en-IN")}`;
  }
}

function formatDate(value) {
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
}

function getStatusDetails(status) {
  switch (String(status || "").toUpperCase()) {
    case "PAID":
      return {
        label: "Paid",
        className: "paid",
        icon: CheckCircle2,
      };

    case "FAILED":
      return {
        label: "Failed",
        className: "failed",
        icon: XCircle,
      };

    case "CREATED":
      return {
        label: "Created",
        className: "created",
        icon: Clock3,
      };

    default:
      return {
        label: status || "Unknown",
        className: "unknown",
        icon: AlertCircle,
      };
  }
}

function PurchaseStatus({ status }) {
  const details = getStatusDetails(status);
  const StatusIcon = details.icon;

  return (
    <span className={`purchase-status ${details.className}`}>
      <StatusIcon size={14} />
      {details.label}
    </span>
  );
}

function PurchaseOwner({ purchase }) {
  return (
    <div className="purchase-owner">
      <div className="purchase-avatar">
        <UserRound size={17} />
      </div>

      <div className="purchase-owner-info">
        <strong>{purchase.ownerName || "Owner unavailable"}</strong>
        <span>{purchase.ownerEmail || "—"}</span>
      </div>
    </div>
  );
}

function PaymentIdentifiers({ purchase }) {
  return (
    <div className="purchase-payment-details">
      <span>
        <strong>Order ID</strong>
        <span>{purchase.razorpayOrderId || "—"}</span>
      </span>

      <span>
        <strong>Payment ID</strong>
        <span>{purchase.razorpayPaymentId || "—"}</span>
      </span>
    </div>
  );
}

function SubscriptionPurchases() {
  const [purchases, setPurchases] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("ALL");

  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);

  const loadPurchases = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError("");

    try {
      const response = await getSubscriptionPurchaseHistory({
        page: currentPage,
        size: PAGE_SIZE,
        status: status === "ALL" ? undefined : status,
        search: debouncedSearch || undefined,
      });

      const result = extractPurchasePage(response);

      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      const safeTotalPages = Math.max(0, result.totalPages);
      const safeTotalElements = Math.max(0, result.totalElements);

      setPurchases(result.content);
      setTotalPages(safeTotalPages);
      setTotalElements(safeTotalElements);

      // Keep the selected page valid if the result set becomes smaller.
      if (safeTotalPages > 0 && currentPage >= safeTotalPages) {
        setCurrentPage(safeTotalPages - 1);
      } else if (safeTotalPages === 0 && currentPage !== 0) {
        setCurrentPage(0);
      }
    } catch (requestError) {
      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      setError(
        requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to load subscription purchase history."
      );
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [currentPage, status, debouncedSearch]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, SEARCH_DELAY);

    return () => window.clearTimeout(timeoutId);
  }, [search]);

  useEffect(() => {
    loadPurchases();
  }, [loadPurchases]);

  const handleSearchChange = (value) => {
    setSearch(value);
    setCurrentPage(0);
  };

  const handleClearSearch = () => {
    setSearch("");
    setDebouncedSearch("");
    setCurrentPage(0);
  };

  const handleStatusChange = (event) => {
    setStatus(event.target.value);
    setCurrentPage(0);
  };

  const handleRefresh = () => {
    if (!loading) {
      loadPurchases();
    }
  };

  const handlePreviousPage = () => {
    setCurrentPage((previous) => Math.max(0, previous - 1));
  };

  const handleNextPage = () => {
    setCurrentPage((previous) =>
      Math.min(totalPages - 1, previous + 1)
    );
  };

  const showingFrom =
    totalElements === 0 ? 0 : currentPage * PAGE_SIZE + 1;

  const showingTo = Math.min(
    currentPage * PAGE_SIZE + purchases.length,
    totalElements
  );

  const pageLabel = useMemo(
    () => (totalPages === 0 ? 0 : currentPage + 1),
    [currentPage, totalPages]
  );

  return (
    <main className="subscription-purchases-page">
      <header className="subscription-purchases-header">
        <div className="subscription-purchases-heading">
          <span className="subscription-purchases-eyebrow">
            SUPER ADMIN / SUBSCRIPTIONS
          </span>

          <div className="subscription-purchases-title">
            <div className="subscription-purchases-title-icon">
              <CreditCard size={23} />
            </div>

            <div>
              <h1>Subscription Purchases</h1>
              <p>
                Monitor plan purchases and payment transactions across
                RentFlow organizations.
              </p>
            </div>
          </div>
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
        <article className="subscription-purchases-summary-card">
          <div className="summary-icon summary-icon-blue">
            <Receipt size={21} />
          </div>

          <div>
            <span>Total Transactions</span>
            <strong>{totalElements.toLocaleString("en-IN")}</strong>
            <small>Matching the selected filters</small>
          </div>
        </article>

        <article className="subscription-purchases-summary-card">
          <div className="summary-icon summary-icon-purple">
            <Layers3 size={21} />
          </div>

          <div>
            <span>Records on This Page</span>
            <strong>{purchases.length}</strong>
            <small>
              Page {pageLabel} of {totalPages}
            </small>
          </div>
        </article>
      </section>

      <section className="subscription-purchases-panel">
        <div className="subscription-purchases-panel-header">
          <div>
            <h2>Transaction history</h2>
            <p>
              Review owner, organization, plan, payment status, and
              Razorpay references.
            </p>
          </div>

          <span className="subscription-purchases-record-count">
            {totalElements.toLocaleString("en-IN")} records
          </span>
        </div>

        <div className="subscription-purchases-toolbar">
          <div className="subscription-purchases-search">
            <Search size={17} />

            <input
              type="search"
              placeholder="Search owner, email, organization or plan..."
              value={search}
              onChange={(event) =>
                handleSearchChange(event.target.value)
              }
              aria-label="Search subscription purchases"
            />

            {search && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="subscription-purchases-clear-search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <label className="subscription-purchases-status-filter">
            <span>Status</span>
            <select
              value={status}
              onChange={handleStatusChange}
              aria-label="Filter by payment status"
            >
              <option value="ALL">All statuses</option>
              <option value="PAID">Paid</option>
              <option value="CREATED">Created</option>
              <option value="FAILED">Failed</option>
            </select>
          </label>
        </div>

        {error && (
          <div className="subscription-purchases-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>

            <button
              type="button"
              onClick={loadPurchases}
              disabled={loading}
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="subscription-purchases-state">
            <RefreshCw size={25} className="spinning" />
            <h3>Loading purchase history</h3>
            <p>Retrieving subscription transactions...</p>
          </div>
        ) : error ? (
          <div className="subscription-purchases-state">
            <AlertCircle size={30} />
            <h3>Unable to load transactions</h3>
            <p>Check your connection and try again.</p>
            <button
              type="button"
              className="subscription-purchases-retry"
              onClick={loadPurchases}
            >
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        ) : purchases.length === 0 ? (
          <div className="subscription-purchases-state">
            <div className="subscription-purchases-empty-icon">
              <Receipt size={27} />
            </div>
            <h3>No purchases found</h3>
            <p>
              No subscription transactions match the current search or
              status filter.
            </p>

            {(search || status !== "ALL") && (
              <button
                type="button"
                className="subscription-purchases-reset"
                onClick={() => {
                  setSearch("");
                  setDebouncedSearch("");
                  setStatus("ALL");
                  setCurrentPage(0);
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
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
                    <th>Payment References</th>
                  </tr>
                </thead>

                <tbody>
                  {purchases.map((purchase) => (
                    <tr key={purchase.paymentOrderId}>
                      <td>
                        <PurchaseOwner purchase={purchase} />
                      </td>

                      <td>
                        <div className="purchase-organization">
                          <Building2 size={15} />
                          <span>{purchase.organizationName || "—"}</span>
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
                        <PurchaseStatus status={purchase.status} />
                      </td>

                      <td>
                        <div className="purchase-date">
                          <CalendarDays size={14} />
                          <span>{formatDate(purchase.createdAt)}</span>
                        </div>
                      </td>

                      <td>
                        <div className="purchase-date">
                          <CalendarDays size={14} />
                          <span>{formatDate(purchase.paidAt)}</span>
                        </div>
                      </td>

                      <td>
                        <PaymentIdentifiers purchase={purchase} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="subscription-purchases-mobile-list">
              {purchases.map((purchase) => (
                <article
                  className="subscription-purchase-mobile-card"
                  key={purchase.paymentOrderId}
                >
                  <div className="purchase-mobile-top">
                    <PurchaseOwner purchase={purchase} />
                    <PurchaseStatus status={purchase.status} />
                  </div>

                  <div className="purchase-mobile-amount">
                    <strong>
                      {formatCurrency(purchase.amount, purchase.currency)}
                    </strong>
                    <span>{purchase.planName || "Plan unavailable"}</span>
                  </div>

                  <div className="purchase-mobile-details">
                    <div>
                      <Building2 size={15} />
                      <span>Organization</span>
                      <strong>{purchase.organizationName || "—"}</strong>
                    </div>

                    <div>
                      <CalendarDays size={15} />
                      <span>Purchased</span>
                      <strong>{formatDate(purchase.createdAt)}</strong>
                    </div>

                    <div>
                      <CheckCircle2 size={15} />
                      <span>Paid date</span>
                      <strong>{formatDate(purchase.paidAt)}</strong>
                    </div>
                  </div>

                  <PaymentIdentifiers purchase={purchase} />
                </article>
              ))}
            </div>

            <footer className="subscription-purchases-pagination">
              <span className="subscription-purchases-pagination-info">
                Showing <strong>{showingFrom}–{showingTo}</strong> of{" "}
                <strong>{totalElements}</strong> transactions
              </span>

              <div className="subscription-purchases-pagination-controls">
                <span>
                  Page <strong>{pageLabel}</strong> of{" "}
                  <strong>{totalPages}</strong>
                </span>

                <button
                  type="button"
                  onClick={handlePreviousPage}
                  disabled={currentPage === 0 || loading}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={17} />
                </button>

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
        )}
      </section>

      <p className="subscription-purchases-footnote">
        Purchase timestamps may be unavailable for older transactions
        created before purchase-history tracking was introduced.
      </p>
    </main>
  );
}

export default SubscriptionPurchases;
