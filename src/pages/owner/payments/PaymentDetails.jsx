
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  FileText,
  Hash,
  LoaderCircle,
  Receipt,
  RefreshCw,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import {
  getPaymentById,
  markPaymentAsPaid,
} from "../../../services/paymentService";
import "./PaymentDetails.css";

const localDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const unwrapPayment = (response) => {
  let result = response;

  for (let index = 0; index < 3; index += 1) {
    if (!result || typeof result !== "object") break;

    if (result.id !== undefined || result.paymentId !== undefined) {
      return result;
    }

    if (result.data && typeof result.data === "object") {
      result = result.data;
      continue;
    }

    if (result.payment && typeof result.payment === "object") {
      result = result.payment;
      continue;
    }

    break;
  }

  return result;
};

const formatPaymentType = (type) => {
  if (type === "SECURITY_DEPOSIT") return "Security Deposit";
  if (type === "RENT") return "Rent";
  return type || "Payment";
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);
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

const formatAmount = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const PaymentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const requestIdRef = useRef(0);
  const submittingRef = useRef(false);

  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingPaid, setMarkingPaid] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [paymentDate, setPaymentDate] = useState(localDateString);
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [transactionReference, setTransactionReference] = useState("");

  const loadPayment = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      setLoading(true);
      setError("");

      const response = await getPaymentById(id);
      const paymentData = unwrapPayment(response);

      if (!paymentData || typeof paymentData !== "object") {
        throw new Error("The payment response was empty or invalid.");
      }

      if (requestId === requestIdRef.current) {
        setPayment(paymentData);
      }
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setError(getErrorMessage(err, "Failed to load payment details."));
        setPayment(null);
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    loadPayment();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadPayment]);

  const openMarkPaidDialog = () => {
    setPaymentDate(localDateString());
    setPaymentMethod("CASH");
    setTransactionReference("");
    setError("");
    setShowConfirm(true);
  };

  const closeMarkPaidDialog = () => {
    if (markingPaid) return;
    setShowConfirm(false);
  };

  const handleMarkAsPaid = async (event) => {
    event.preventDefault();

    if (submittingRef.current || !payment) return;

    if (!paymentDate) {
      setError("Please select the date on which payment was received.");
      return;
    }

    if (!paymentMethod) {
      setError("Please select a payment method.");
      return;
    }

    submittingRef.current = true;
    setMarkingPaid(true);
    setError("");

    try {
      const response = await markPaymentAsPaid(id, {
        paymentDate,
        paymentMethod,
        transactionReference: transactionReference.trim() || null,
      });

      if (response?.success === false) {
        throw new Error(response.message || "Unable to record payment.");
      }

      setShowConfirm(false);
      await loadPayment();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to mark payment as paid."));
    } finally {
      submittingRef.current = false;
      setMarkingPaid(false);
    }
  };

  const statusClass = (status) => {
    const normalized = String(status || "").toLowerCase();

    if (normalized === "paid") return "payment-detail-status is-paid";
    if (normalized === "pending") return "payment-detail-status is-pending";
    if (normalized === "overdue") return "payment-detail-status is-overdue";
    if (normalized === "failed") return "payment-detail-status is-failed";

    return "payment-detail-status";
  };

  const typeClass =
    payment?.paymentType === "SECURITY_DEPOSIT"
      ? "payment-type-badge is-deposit"
      : "payment-type-badge is-rent";

  if (loading) {
    return (
      <main className="payment-details-page">
        <div className="payment-details-state">
          <LoaderCircle className="payment-state-spinner" size={34} />
          <h2>Loading payment details</h2>
          <p>Please wait while we retrieve the payment record.</p>
        </div>
      </main>
    );
  }

  if (!payment) {
    return (
      <main className="payment-details-page">
        <button
          type="button"
          className="payment-back-btn"
          onClick={() => navigate("/payments")}
        >
          <ArrowLeft size={17} />
          Back to Payments
        </button>

        <section className="payment-details-state payment-details-error-state">
          <div className="payment-state-icon">
            <Receipt size={26} />
          </div>
          <h2>Unable to load payment</h2>
          <p>{error || "The requested payment could not be found."}</p>
          <div className="payment-state-actions">
            <button
              type="button"
              className="payment-primary-btn"
              onClick={loadPayment}
            >
              <RefreshCw size={16} />
              Try again
            </button>
            <button
              type="button"
              className="payment-secondary-btn"
              onClick={() => navigate("/payments")}
            >
              Back to Payments
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="payment-details-page">
      <div className="payment-details-container">
        <header className="payment-details-header">
          <div className="payment-header-main">
            <button
              type="button"
              className="payment-back-btn"
              onClick={() => navigate("/payments")}
            >
              <ArrowLeft size={17} />
              Back to Payments
            </button>

            <div className="payment-heading">
              <div className="payment-heading-icon">
                <Receipt size={23} />
              </div>
              <div className="payment-heading-copy">
                <div className="payment-eyebrow">PAYMENT RECORD</div>
                <h1>Payment #{payment.id ?? id}</h1>
                <p>
                  {formatPaymentType(payment.paymentType)} transaction details
                </p>
              </div>
              <span className={statusClass(payment.status)}>
                <span className="payment-status-dot" />
                {payment.status || "UNKNOWN"}
              </span>
            </div>
          </div>

          <div className="payment-header-actions">
            {payment.status !== "PAID" && (
              <button
                type="button"
                className="payment-mark-paid-btn"
                onClick={openMarkPaidDialog}
                disabled={markingPaid}
              >
                <CheckCircle2 size={17} />
                Mark as Paid
              </button>
            )}

            <button
              type="button"
              className="payment-edit-btn"
              onClick={() => navigate(`/payments/${payment.id}/edit`)}
            >
              Edit Payment
            </button>
          </div>
        </header>

        {error && (
          <div className="payment-inline-error" role="alert">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <section className="payment-hero-card">
          <div className="payment-hero-content">
            <div className="payment-hero-label">
              <Wallet size={17} />
              Payment amount
            </div>
            <div className="payment-hero-amount">
              {formatAmount(payment.amount)}
            </div>
            <span className={typeClass}>
              {formatPaymentType(payment.paymentType)}
            </span>
          </div>

          <div className="payment-hero-meta">
            <div className="payment-hero-meta-item">
              <span>Payment ID</span>
              <strong>#{payment.id ?? id}</strong>
            </div>
            <div className="payment-hero-meta-item">
              <span>Due date</span>
              <strong>{formatDate(payment.dueDate)}</strong>
            </div>
            <div className="payment-hero-meta-item">
              <span>Payment date</span>
              <strong>{formatDate(payment.paymentDate)}</strong>
            </div>
          </div>
        </section>

        <div className="payment-details-grid">
          <section className="payment-detail-card">
            <div className="payment-card-header">
              <div className="payment-card-icon">
                <FileText size={18} />
              </div>
              <div>
                <h2>Payment Overview</h2>
                <p>Core details of this payment record</p>
              </div>
            </div>

            <div className="payment-info-grid">
              <div className="payment-info-item">
                <span><Hash size={14} /> Payment ID</span>
                <strong>#{payment.id ?? id}</strong>
              </div>
              <div className="payment-info-item">
                <span><Receipt size={14} /> Payment Type</span>
                <strong>{formatPaymentType(payment.paymentType)}</strong>
              </div>
              <div className="payment-info-item">
                <span><Hash size={14} /> Lease ID</span>
                <strong>{payment.leaseId ? `#${payment.leaseId}` : "—"}</strong>
              </div>
              <div className="payment-info-item">
                <span><CalendarDays size={14} /> Due Date</span>
                <strong>{formatDate(payment.dueDate)}</strong>
              </div>
              <div className="payment-info-item">
                <span><CalendarDays size={14} /> Payment Date</span>
                <strong>{formatDate(payment.paymentDate)}</strong>
              </div>
              <div className="payment-info-item">
                <span><CreditCard size={14} /> Payment Method</span>
                <strong>{payment.paymentMethod || "—"}</strong>
              </div>
              <div className="payment-info-item payment-info-full">
                <span><Hash size={14} /> Transaction Reference</span>
                <strong className="payment-reference-value">
                  {payment.transactionReference || "Not provided"}
                </strong>
              </div>
            </div>
          </section>

          <section className="payment-detail-card">
            <div className="payment-card-header">
              <div className="payment-card-icon">
                <UserRound size={18} />
              </div>
              <div>
                <h2>Tenant Information</h2>
                <p>Tenant linked to this payment</p>
              </div>
            </div>

            <div className="payment-entity-summary">
              <div className="payment-entity-avatar">
                {(payment.tenantName || "T").charAt(0).toUpperCase()}
              </div>
              <div className="payment-entity-copy">
                <h3>{payment.tenantName || "Tenant information unavailable"}</h3>
                <span>
                  {payment.tenantId ? `Tenant #${payment.tenantId}` : "Tenant"}
                </span>
              </div>
            </div>

            <div className="payment-simple-info">
              <div>
                <span>Tenant ID</span>
                <strong>{payment.tenantId ? `#${payment.tenantId}` : "—"}</strong>
              </div>
              <div>
                <span>Lease ID</span>
                <strong>{payment.leaseId ? `#${payment.leaseId}` : "—"}</strong>
              </div>
            </div>
          </section>

          <section className="payment-detail-card">
            <div className="payment-card-header">
              <div className="payment-card-icon">
                <Building2 size={18} />
              </div>
              <div>
                <h2>Property Information</h2>
                <p>Property associated with this payment</p>
              </div>
            </div>

            <div className="payment-entity-summary">
              <div className="payment-entity-avatar property-avatar">
                <Building2 size={22} />
              </div>
              <div className="payment-entity-copy">
                <h3>{payment.propertyName || "Property information unavailable"}</h3>
                <span>
                  {payment.propertyId ? `Property #${payment.propertyId}` : "Property"}
                </span>
              </div>
            </div>

            <div className="payment-simple-info">
              <div>
                <span>Property ID</span>
                <strong>{payment.propertyId ? `#${payment.propertyId}` : "—"}</strong>
              </div>
              <div>
                <span>Lease ID</span>
                <strong>{payment.leaseId ? `#${payment.leaseId}` : "—"}</strong>
              </div>
            </div>
          </section>

          <section className="payment-detail-card">
            <div className="payment-card-header">
              <div className="payment-card-icon">
                <CreditCard size={18} />
              </div>
              <div>
                <h2>Transaction Information</h2>
                <p>Recorded payment information</p>
              </div>
            </div>

            <div className="payment-transaction-list">
              <div>
                <span>Transaction reference</span>
                <strong>{payment.transactionReference || "Not provided"}</strong>
              </div>
              <div>
                <span>Payment method</span>
                <strong>{payment.paymentMethod || "Not provided"}</strong>
              </div>
              <div>
                <span>Payment date</span>
                <strong>{formatDate(payment.paymentDate)}</strong>
              </div>
              <div>
                <span>Due date</span>
                <strong>{formatDate(payment.dueDate)}</strong>
              </div>
            </div>
          </section>

          <section className="payment-detail-card payment-record-card">
            <div className="payment-card-header">
              <div className="payment-card-icon">
                <Clock3 size={18} />
              </div>
              <div>
                <h2>Record Information</h2>
                <p>Creation and latest update timestamps</p>
              </div>
            </div>

            <div className="payment-record-grid">
              <div>
                <span>Created at</span>
                <strong>{formatDateTime(payment.createdAt)}</strong>
              </div>
              <div>
                <span>Last updated</span>
                <strong>{formatDateTime(payment.updatedAt)}</strong>
              </div>
              <div>
                <span>Current status</span>
                <strong>{payment.status || "—"}</strong>
              </div>
            </div>
          </section>
        </div>
      </div>

      {showConfirm && (
        <div
          className="payment-modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeMarkPaidDialog();
          }}
        >
          <section
            className="payment-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-confirm-title"
          >
            <header className="payment-modal-header">
              <div className="payment-modal-icon">
                <CheckCircle2 size={23} />
              </div>
              <button
                type="button"
                className="payment-modal-close"
                onClick={closeMarkPaidDialog}
                disabled={markingPaid}
                aria-label="Close dialog"
              >
                <X size={19} />
              </button>
            </header>

            <h2 id="payment-confirm-title">Record payment received</h2>
            <p className="payment-modal-description">
              Confirm the details below only after you have received the money.
            </p>

            <div className="payment-modal-summary">
              <span>
                {formatPaymentType(payment.paymentType)} · Payment #{payment.id}
              </span>
              <strong>{formatAmount(payment.amount)}</strong>
            </div>

            <form onSubmit={handleMarkAsPaid}>
              <label className="payment-modal-field">
                <span>Payment date <em>*</em></span>
                <input
                  type="date"
                  required
                  max={localDateString()}
                  value={paymentDate}
                  onChange={(event) => setPaymentDate(event.target.value)}
                />
              </label>

              <label className="payment-modal-field">
                <span>Payment method <em>*</em></span>
                <select
                  required
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                >
                  <option value="CASH">Cash</option>
                  <option value="BANK_TRANSFER">Bank transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="CARD">Card</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="ONLINE">Online</option>
                </select>
              </label>

              <label className="payment-modal-field">
                <span>Transaction reference <small>(optional)</small></span>
                <input
                  type="text"
                  maxLength={150}
                  placeholder="Receipt number, UTR or reference"
                  value={transactionReference}
                  onChange={(event) => setTransactionReference(event.target.value)}
                />
              </label>

              {error && (
                <div className="payment-modal-error" role="alert">{error}</div>
              )}

              <div className="payment-modal-actions">
                <button
                  type="button"
                  className="payment-secondary-btn"
                  onClick={closeMarkPaidDialog}
                  disabled={markingPaid}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="payment-primary-btn"
                  disabled={markingPaid}
                >
                  {markingPaid ? (
                    <>
                      <LoaderCircle size={17} className="payment-button-spinner" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} />
                      Confirm payment received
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

export default PaymentDetails;
