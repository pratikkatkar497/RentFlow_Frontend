
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Home,
  FileText,
  CreditCard,
  CalendarDays,
  Wrench,
  Bell,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock,
  IndianRupee,
} from "lucide-react";

import { getTenantDashboard } from "../../../services/dashboardService";
import { getMyPayments } from "../../../services/paymentService";
import "./TenantDashboard.css";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const isRequestCancelled = (error, signal) =>
  signal?.aborted ||
  error?.name === "AbortError" ||
  error?.code === "ERR_CANCELED";

const getPaymentRecords = (response) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(response?.content)) return response.content;

  return [];
};

const findNextPaymentRecord = (response, dashboard) => {
  const records = getPaymentRecords(response);

  const unpaidPayments = records
    .filter((payment) => {
      if (!payment?.dueDate) return false;
      if (String(payment.status).toUpperCase() === "PAID") return false;

      if (
        dashboard.leaseId &&
        payment.leaseId &&
        String(payment.leaseId) !== String(dashboard.leaseId)
      ) {
        return false;
      }

      return true;
    })
    .sort((a, b) => {
      const dateComparison = String(a.dueDate).localeCompare(
        String(b.dueDate)
      );

      if (dateComparison !== 0) return dateComparison;

      const aMatches =
        String(a.amount) === String(dashboard.nextPaymentAmount) &&
        String(a.status).toUpperCase() ===
          String(dashboard.nextPaymentStatus).toUpperCase();

      const bMatches =
        String(b.amount) === String(dashboard.nextPaymentAmount) &&
        String(b.status).toUpperCase() ===
          String(dashboard.nextPaymentStatus).toUpperCase();

      return Number(bMatches) - Number(aMatches);
    });

  const matchingPayment = unpaidPayments.find((payment) => {
    const dateMatches =
      String(payment.dueDate) === String(dashboard.nextDueDate);

    const amountMatches =
      dashboard.nextPaymentAmount == null ||
      Number(payment.amount) === Number(dashboard.nextPaymentAmount);

    const statusMatches =
      !dashboard.nextPaymentStatus ||
      String(payment.status).toUpperCase() ===
        String(dashboard.nextPaymentStatus).toUpperCase();

    return dateMatches && amountMatches && statusMatches;
  });

  return matchingPayment || unpaidPayments[0] || null;
};

const TenantDashboard = () => {
  const navigate = useNavigate();

  const requestControllerRef = useRef(null);
  const dashboardRef = useRef(null);

  const [dashboard, setDashboard] = useState(null);
  const [nextPaymentRecord, setNextPaymentRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    // Cancel any previous dashboard/payment requests.
    requestControllerRef.current?.abort();

    const controller = new AbortController();
    requestControllerRef.current = controller;
    const { signal } = controller;

    const isCurrentRequest = () =>
      !signal.aborted && requestControllerRef.current === controller;

    // Keep the last successful dashboard visible during background refresh.
    if (!dashboardRef.current) {
      setLoading(true);
    }

    setError("");

    try {
      // Both APIs are independent, so request them in parallel.
      const [dashboardResult, paymentResult] = await Promise.allSettled([
        getTenantDashboard({ signal }),
        getMyPayments({ signal }),
      ]);

      if (!isCurrentRequest()) return;

      if (dashboardResult.status === "rejected") {
        throw dashboardResult.reason;
      }

      const dashboardResponse = dashboardResult.value;
      const dashboardData =
        dashboardResponse?.data ?? dashboardResponse;

      if (!dashboardData || typeof dashboardData !== "object") {
        throw new Error("Invalid dashboard response received.");
      }

      dashboardRef.current = dashboardData;
      setDashboard(dashboardData);

      if (paymentResult.status === "fulfilled") {
        setNextPaymentRecord(
          findNextPaymentRecord(paymentResult.value, dashboardData)
        );
      } else if (
        !isRequestCancelled(paymentResult.reason, signal)
      ) {
        // Payment details are supplementary. Keep the dashboard usable
        // even if the payment list cannot be loaded.
        console.error(
          "Unable to load tenant payment details:",
          paymentResult.reason
        );
        setNextPaymentRecord(null);
      }
    } catch (err) {
      if (!isCurrentRequest() || isRequestCancelled(err, signal)) {
        return;
      }

      console.error("Tenant dashboard error:", err);

      // Do not replace existing dashboard content if a refresh fails.
      if (dashboardRef.current) return;

      if (err?.response?.status === 401) {
        setError("Your session has expired. Please login again.");
      } else if (err?.response?.status === 403) {
        setError(
          "You don't have permission to access the tenant dashboard."
        );
      } else {
        setError(
          err?.response?.data?.message ||
            err?.response?.data?.error ||
            err?.message ||
            "Unable to load your dashboard."
        );
      }
    } finally {
      if (isCurrentRequest()) {
        setLoading(false);
        requestControllerRef.current = null;
      }
    }
  }, []);

  useEffect(() => {
    loadDashboard();

    return () => {
      requestControllerRef.current?.abort();
      requestControllerRef.current = null;
    };
  }, [loadDashboard]);

  const formatCurrency = (amount) => {
    if (amount === null || amount === undefined || amount === "") {
      return "—";
    }

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount)) return "—";

    return currencyFormatter.format(numericAmount);
  };

  const formatDate = (date) => {
    if (!date) return "—";

    if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const [year, month, day] = date.split("-").map(Number);
      return dateFormatter.format(new Date(year, month - 1, day));
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return dateFormatter.format(parsedDate);
  };

  const getDaysRemaining = (date) => {
    if (!date) return null;

    let endDate;

    if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const [year, month, day] = date.split("-").map(Number);
      endDate = new Date(year, month - 1, day);
    } else {
      endDate = new Date(date);
    }

    if (Number.isNaN(endDate.getTime())) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);

    return Math.round(
      (endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
  };

  const getLeaseStatus = (date) => {
    const daysRemaining = getDaysRemaining(date);

    if (daysRemaining === null) {
      return { label: "No active lease", className: "status-neutral" };
    }

    if (daysRemaining < 0) {
      return { label: "Expired", className: "status-overdue" };
    }

    if (daysRemaining === 0) {
      return { label: "Expires today", className: "status-overdue" };
    }

    if (daysRemaining === 1) {
      return { label: "1 day remaining", className: "status-pending" };
    }

    return {
      label: `${daysRemaining} days remaining`,
      className: "status-paid",
    };
  };

  const getPaymentTypeLabel = (type) => {
    switch (String(type || "").toUpperCase()) {
      case "SECURITY_DEPOSIT":
        return "Security Deposit";
      case "RENT":
        return "Rent";
      default:
        return "Payment type unavailable";
    }
  };

  const getPaymentTypeClass = (type) =>
    String(type || "").toUpperCase() === "SECURITY_DEPOSIT"
      ? "dashboard-payment-type security-deposit"
      : "dashboard-payment-type rent";

  const getPaymentStatusClass = (status) => {
    switch (String(status || "").toUpperCase()) {
      case "PAID":
        return "status-paid";
      case "PENDING":
        return "status-pending";
      case "OVERDUE":
      case "FAILED":
        return "status-overdue";
      default:
        return "status-neutral";
    }
  };

  const getPaymentStatusIcon = (status) => {
    switch (String(status || "").toUpperCase()) {
      case "PAID":
        return <CheckCircle size={16} />;
      case "OVERDUE":
      case "FAILED":
        return <AlertCircle size={16} />;
      default:
        return <Clock size={16} />;
    }
  };

  const getPaymentStatusLabel = (status) => {
    switch (String(status || "").toUpperCase()) {
      case "PAID":
        return "Paid";
      case "PENDING":
        return "Pending";
      case "OVERDUE":
        return "Overdue";
      case "FAILED":
        return "Failed";
      default:
        return "No payment due";
    }
  };

  if (loading) {
    return (
      <div className="tenant-dashboard">
        <div className="dashboard-skeleton-header">
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-subtitle" />
        </div>

        <div className="dashboard-skeleton-grid">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="dashboard-skeleton-card">
              <div className="skeleton skeleton-icon" />
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-value" />
            </div>
          ))}
        </div>

        <div className="dashboard-skeleton-large">
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-content" />
          <div className="skeleton skeleton-content" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="tenant-dashboard">
        <div className="dashboard-error">
          <div className="error-icon">
            <AlertCircle size={28} />
          </div>

          <h2>Unable to load dashboard</h2>
          <p>{error}</p>

          <button
            type="button"
            className="retry-button"
            onClick={loadDashboard}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="tenant-dashboard">
        <div className="dashboard-empty">
          <Home size={42} />
          <h2>No dashboard information available</h2>
          <p>
            Your property and lease information will appear here once
            available.
          </p>

          <button
            type="button"
            className="retry-button"
            onClick={loadDashboard}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>
    );
  }

  const hasActiveLease = Boolean(dashboard.leaseId);
  const hasProperty = Boolean(dashboard.propertyId);

  const hasNextPayment = Boolean(
    dashboard.nextPaymentStatus ||
      dashboard.nextDueDate ||
      (dashboard.nextPaymentAmount !== null &&
        dashboard.nextPaymentAmount !== undefined)
  );

  const daysRemaining = getDaysRemaining(dashboard.leaseEndDate);
  const leaseStatus = getLeaseStatus(dashboard.leaseEndDate);
  const tenantName = dashboard.tenantName?.trim() || "Tenant";
  const nextPaymentType = nextPaymentRecord?.paymentType;

  return (
    <div className="tenant-dashboard">
      <header className="tenant-dashboard-header">
        <div>
          <p className="dashboard-eyebrow">Tenant Dashboard</p>
          <h1>Welcome back, {tenantName}</h1>
          <p className="dashboard-subtitle">
            Here's an overview of your rental.
          </p>
        </div>

        <button
          type="button"
          className="dashboard-refresh"
          onClick={loadDashboard}
          disabled={loading}
          title="Refresh dashboard"
        >
          <RefreshCw
            size={17}
            className={loading ? "refresh-spinning" : ""}
          />
          Refresh
        </button>
      </header>

      {!hasActiveLease && (
        <section className="dashboard-no-lease">
          <div className="dashboard-no-lease-icon">
            <Home size={24} />
          </div>
          <div>
            <h2>No active lease</h2>
            <p>
              Your property, lease and payment information will appear here
              once an active lease is available.
            </p>
          </div>
        </section>
      )}

      <section className="tenant-summary-grid">
        <article className="tenant-summary-card">
          <div className="summary-card-top">
            <div className="summary-icon rent-icon">
              <IndianRupee size={19} />
            </div>
            <div className="summary-heading">
              <span className="summary-label">Monthly Rent</span>
              <span className="summary-caption">Rental amount</span>
            </div>
          </div>
          <div className="summary-value">
            {hasActiveLease ? formatCurrency(dashboard.monthlyRent) : "—"}
          </div>
          <p className="summary-description">
            {hasActiveLease ? "Your monthly rental amount" : "No active lease"}
          </p>
        </article>

        <article className="tenant-summary-card">
          <div className="summary-card-top">
            <div className="summary-icon payment-icon">
              <CreditCard size={19} />
            </div>
            <div className="summary-heading">
              <span className="summary-label">Next Payment</span>
              <span className="summary-caption">Upcoming payment</span>
            </div>
          </div>

          <div
            className={`summary-value ${
              !hasNextPayment ? "summary-value-muted" : ""
            }`}
          >
            {hasNextPayment
              ? formatCurrency(dashboard.nextPaymentAmount)
              : "No payment due"}
          </div>

          {hasNextPayment && (
            <span className={getPaymentTypeClass(nextPaymentType)}>
              {getPaymentTypeLabel(nextPaymentType)}
            </span>
          )}

          <p className="summary-description">
            {dashboard.nextDueDate
              ? `Due ${formatDate(dashboard.nextDueDate)}`
              : "No upcoming payment"}
          </p>
        </article>

        <article className="tenant-summary-card">
          <div className="summary-card-top">
            <div className="summary-icon status-icon">
              {getPaymentStatusIcon(dashboard.nextPaymentStatus)}
            </div>
            <div className="summary-heading">
              <span className="summary-label">Payment Status</span>
              <span className="summary-caption">Current status</span>
            </div>
          </div>

          <div className="summary-status-container">
            <span
              className={`payment-status ${getPaymentStatusClass(
                dashboard.nextPaymentStatus
              )}`}
            >
              {getPaymentStatusIcon(dashboard.nextPaymentStatus)}
              <span>{getPaymentStatusLabel(dashboard.nextPaymentStatus)}</span>
            </span>
          </div>

          <p className="summary-description">
            {hasNextPayment
              ? "Current payment status"
              : "You're all caught up"}
          </p>
        </article>

        <article className="tenant-summary-card">
          <div className="summary-card-top">
            <div className="summary-icon lease-icon">
              <FileText size={19} />
            </div>
            <div className="summary-heading">
              <span className="summary-label">Lease</span>
              <span className="summary-caption">Lease validity</span>
            </div>
          </div>

          <div className="lease-summary-value">
            {!hasActiveLease
              ? "—"
              : daysRemaining === null
                ? "—"
                : daysRemaining < 0
                  ? "Expired"
                  : daysRemaining === 0
                    ? "Today"
                    : daysRemaining === 1
                      ? "1 day"
                      : `${daysRemaining} days`}
          </div>

          <p className="summary-description">
            {!hasActiveLease
              ? "No active lease"
              : dashboard.leaseEndDate
                ? `Ends ${formatDate(dashboard.leaseEndDate)}`
                : "Lease end date unavailable"}
          </p>
        </article>
      </section>

      <section className="tenant-dashboard-content">
        <article className="dashboard-panel">
          <div className="panel-header">
            <div>
              <p className="panel-eyebrow">PROPERTY</p>
              <h2>My Property</h2>
            </div>
            <Home size={21} />
          </div>

          {hasProperty ? (
            <>
              <div className="property-content">
                <div className="property-icon">
                  <Home size={26} />
                </div>
                <div className="property-info">
                  <h3>{dashboard.propertyName || "Property"}</h3>
                  <p>Property ID: #{dashboard.propertyId}</p>
                </div>
              </div>

              <button
                type="button"
                className="panel-action"
                onClick={() => navigate("/tenant/property")}
              >
                View Property
                <ArrowRight size={16} />
              </button>
            </>
          ) : (
            <div className="panel-empty">
              <Home size={28} />
              <h3>No property assigned</h3>
              <p>
                Your property details will appear here when an active lease is
                assigned to you.
              </p>
            </div>
          )}
        </article>

        <article className="dashboard-panel">
          <div className="panel-header">
            <div>
              <p className="panel-eyebrow">LEASE</p>
              <h2>My Lease</h2>
            </div>
            <FileText size={21} />
          </div>

          {hasActiveLease ? (
            <>
              <div className="lease-details">
                <div className="lease-detail">
                  <span>
                    <CalendarDays size={15} />
                    Start Date
                  </span>
                  <strong>{formatDate(dashboard.leaseStartDate)}</strong>
                </div>

                <div className="lease-detail">
                  <span>
                    <CalendarDays size={15} />
                    End Date
                  </span>
                  <strong>{formatDate(dashboard.leaseEndDate)}</strong>
                </div>

                <div className="lease-detail">
                  <span>
                    <IndianRupee size={15} />
                    Monthly Rent
                  </span>
                  <strong>{formatCurrency(dashboard.monthlyRent)}</strong>
                </div>
              </div>

              <div className="lease-status-row">
                <span>Lease Status</span>
                <span className={`payment-status ${leaseStatus.className}`}>
                  {leaseStatus.label}
                </span>
              </div>

              <button
                type="button"
                className="panel-action"
                onClick={() => navigate("/tenant/lease")}
              >
                View Lease
                <ArrowRight size={16} />
              </button>
            </>
          ) : (
            <div className="panel-empty">
              <FileText size={28} />
              <h3>No active lease</h3>
              <p>
                Your lease details will appear here once an active lease is
                assigned to you.
              </p>
            </div>
          )}
        </article>
      </section>

      <section className="payment-overview-panel">
        <div className="payment-overview-left">
          <div className="payment-overview-icon">
            <CreditCard size={25} />
          </div>

          <div>
            <p className="panel-eyebrow">NEXT PAYMENT</p>

            <h2>
              {hasNextPayment
                ? formatCurrency(dashboard.nextPaymentAmount)
                : "No payment due"}
            </h2>

            {hasNextPayment && (
              <span className={getPaymentTypeClass(nextPaymentType)}>
                {getPaymentTypeLabel(nextPaymentType)}
              </span>
            )}

            {dashboard.nextDueDate && (
              <p>
                Due on <strong>{formatDate(dashboard.nextDueDate)}</strong>
              </p>
            )}
          </div>
        </div>

        <div className="payment-overview-right">
          {hasNextPayment ? (
            <span
              className={`payment-status ${getPaymentStatusClass(
                dashboard.nextPaymentStatus
              )}`}
            >
              {getPaymentStatusIcon(dashboard.nextPaymentStatus)}
              {getPaymentStatusLabel(dashboard.nextPaymentStatus)}
            </span>
          ) : (
            <span className="payment-status status-paid">
              <CheckCircle size={16} />
              No payment due
            </span>
          )}

          <button
            type="button"
            className="primary-action"
            onClick={() => navigate("/tenant/payments")}
          >
            View Payments
            <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <section className="quick-actions-section">
        <div className="section-heading">
          <div>
            <p className="panel-eyebrow">QUICK ACTIONS</p>
            <h2>What would you like to do?</h2>
          </div>
        </div>

        <div className="quick-actions-grid">
          <button
            type="button"
            className="quick-action"
            onClick={() => navigate("/tenant/property")}
          >
            <div className="quick-action-icon">
              <Home size={21} />
            </div>
            <div>
              <strong>View Property</strong>
              <span>See your property details</span>
            </div>
            <ArrowRight size={17} />
          </button>

          <button
            type="button"
            className="quick-action"
            onClick={() => navigate("/tenant/lease")}
          >
            <div className="quick-action-icon">
              <FileText size={21} />
            </div>
            <div>
              <strong>View Lease</strong>
              <span>Check your lease details</span>
            </div>
            <ArrowRight size={17} />
          </button>

          <button
            type="button"
            className="quick-action"
            onClick={() => navigate("/tenant/payments")}
          >
            <div className="quick-action-icon">
              <CreditCard size={21} />
            </div>
            <div>
              <strong>My Payments</strong>
              <span>View payment history</span>
            </div>
            <ArrowRight size={17} />
          </button>

          <button
            type="button"
            className="quick-action"
            onClick={() => navigate("/tenant/maintenance/new")}
          >
            <div className="quick-action-icon">
              <Wrench size={21} />
            </div>
            <div>
              <strong>Report Issue</strong>
              <span>Create maintenance request</span>
            </div>
            <ArrowRight size={17} />
          </button>

          <button
            type="button"
            className="quick-action"
            onClick={() => navigate("/tenant/maintenance")}
          >
            <div className="quick-action-icon">
              <Wrench size={21} />
            </div>
            <div>
              <strong>My Requests</strong>
              <span>Track maintenance requests</span>
            </div>
            <ArrowRight size={17} />
          </button>

          <button
            type="button"
            className="quick-action"
            onClick={() => navigate("/tenant/notifications")}
          >
            <div className="quick-action-icon">
              <Bell size={21} />
            </div>
            <div>
              <strong>Notifications</strong>
              <span>View important updates</span>
            </div>
            <ArrowRight size={17} />
          </button>
        </div>
      </section>
    </div>
  );
};

export default TenantDashboard;
