
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  getPaymentById,
  markPaymentAsPaid,
} from "../../../services/paymentService";
import "./PaymentDetails.css";

const PaymentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [markingPaid, setMarkingPaid] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    loadPayment();
  }, [id]);

  const loadPayment = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getPaymentById(id);

      console.log("Payment API response:", response);

      const paymentData =
        response?.data?.data || response?.data || response;

      console.log("Payment object:", paymentData);

      setPayment(paymentData);
    } catch (err) {
      console.error("Failed to load payment:", err);

      setError(
        err.response?.data?.message ||
          "Failed to load payment details."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsPaid = async () => {
    try {
      setMarkingPaid(true);
      setError("");

      await markPaymentAsPaid(id);

      setShowConfirm(false);

      await loadPayment();
    } catch (err) {
      console.error("Failed to mark payment as paid:", err);

      setError(
        err.response?.data?.message ||
          "Failed to mark payment as paid."
      );
    } finally {
      setMarkingPaid(false);
    }
  };

  const formatPaymentType = (type) => {
    switch (type) {
      case "SECURITY_DEPOSIT":
        return "Security Deposit";

      case "RENT":
        return "Rent";

      default:
        return type || "Payment";
    }
  };

  const getPaymentTypeClass = (type) => {
    return type === "SECURITY_DEPOSIT"
      ? "payment-type-badge security-deposit"
      : "payment-type-badge rent";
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

  const formatDateTime = (date) => {
    if (!date) {
      return "-";
    }

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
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

  const getStatusClass = (status) => {
    switch (status) {
      case "PAID":
        return "payment-detail-status paid";

      case "PENDING":
        return "payment-detail-status pending";

      case "OVERDUE":
        return "payment-detail-status overdue";

      case "FAILED":
        return "payment-detail-status failed";

      default:
        return "payment-detail-status";
    }
  };

  if (loading) {
    return (
      <div className="payment-details-page">
        <div className="payment-details-loading">
          <div className="payment-details-loader"></div>
          <p>Loading payment details...</p>
        </div>
      </div>
    );
  }

  if (error && !payment) {
    return (
      <div className="payment-details-page">
        <button
          type="button"
          className="payment-back-btn"
          onClick={() => navigate("/payments")}
        >
          ← Back to Payments
        </button>

        <div className="payment-details-error">
          <div className="payment-error-icon">!</div>

          <h2>Unable to load payment</h2>

          <p>{error}</p>

          <button
            type="button"
            className="payment-retry-btn"
            onClick={loadPayment}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="payment-details-page">
        <button
          type="button"
          className="payment-back-btn"
          onClick={() => navigate("/payments")}
        >
          ← Back to Payments
        </button>

        <div className="payment-details-error">
          <div className="payment-error-icon">!</div>

          <h2>Payment not found</h2>

          <p>The requested payment could not be found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="payment-details-page">
      {/* Header */}
      <div className="payment-details-header">
        <div>
          <button
            type="button"
            className="payment-back-btn"
            onClick={() => navigate("/payments")}
          >
            ← Back to Payments
          </button>

          <div className="payment-title-row">
            <div>
              <h1>Payment #{payment.id}</h1>

              <p>
                {formatPaymentType(payment.paymentType)} transaction
                details
              </p>
            </div>

            <span className={getStatusClass(payment.status)}>
              {payment.status || "UNKNOWN"}
            </span>
          </div>
        </div>

        <div className="payment-header-actions">
          {payment.status !== "PAID" && (
            <button
              type="button"
              className="payment-mark-paid-btn"
              disabled={markingPaid}
              onClick={() => setShowConfirm(true)}
            >
              ✓ Mark as Paid
            </button>
          )}

          <button
            type="button"
            className="payment-edit-btn"
            onClick={() =>
              navigate(`/payments/${payment.id}/edit`)
            }
          >
            Edit Payment
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="payment-inline-error">{error}</div>
      )}

      {/* Main Grid */}
      <div className="payment-details-grid">
        {/* Payment Overview */}
        <section className="payment-detail-card">
          <div className="payment-card-header">
            <div>
              <h2>Payment Overview</h2>
              <p>Basic payment information</p>
            </div>
          </div>

          <div className="payment-overview">
            <div className="payment-amount-box">
              <span>Payment Amount</span>

              <strong>{formatAmount(payment.amount)}</strong>

              <span
                className={getPaymentTypeClass(
                  payment.paymentType
                )}
              >
                {formatPaymentType(payment.paymentType)}
              </span>
            </div>

            <div className="payment-info-grid">
              <div className="payment-info-item">
                <span>Payment ID</span>
                <strong>#{payment.id}</strong>
              </div>

              <div className="payment-info-item">
                <span>Payment Type</span>
                <strong>
                  {formatPaymentType(payment.paymentType)}
                </strong>
              </div>

              <div className="payment-info-item">
                <span>Lease ID</span>
                <strong>#{payment.leaseId || "-"}</strong>
              </div>

              <div className="payment-info-item">
                <span>Due Date</span>
                <strong>{formatDate(payment.dueDate)}</strong>
              </div>

              <div className="payment-info-item">
                <span>Payment Date</span>
                <strong>{formatDate(payment.paymentDate)}</strong>
              </div>

              <div className="payment-info-item">
                <span>Payment Method</span>
                <strong>{payment.paymentMethod || "-"}</strong>
              </div>

              <div className="payment-info-item">
                <span>Transaction Reference</span>
                <strong>
                  {payment.transactionReference || "-"}
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* Tenant */}
        <section className="payment-detail-card">
          <div className="payment-card-header">
            <div>
              <h2>Tenant Information</h2>
              <p>Tenant associated with this payment</p>
            </div>
          </div>

          <div className="payment-person">
            <div className="payment-person-avatar">
              {payment.tenantName?.charAt(0)?.toUpperCase() ||
                "T"}
            </div>

            <div>
              <h3>{payment.tenantName || "-"}</h3>

              <span>
                Tenant ID:{" "}
                {payment.tenantId
                  ? `#${payment.tenantId}`
                  : "-"}
              </span>
            </div>
          </div>

          <div className="payment-simple-info">
            <div>
              <span>Tenant ID</span>
              <strong>#{payment.tenantId || "-"}</strong>
            </div>

            <div>
              <span>Lease ID</span>
              <strong>#{payment.leaseId || "-"}</strong>
            </div>
          </div>
        </section>

        {/* Property */}
        <section className="payment-detail-card">
          <div className="payment-card-header">
            <div>
              <h2>Property Information</h2>
              <p>Property associated with this payment</p>
            </div>
          </div>

          <div className="property-payment-info">
            <div className="property-payment-icon">🏠</div>

            <div>
              <h3>{payment.propertyName || "-"}</h3>

              <span>
                Property ID:{" "}
                {payment.propertyId
                  ? `#${payment.propertyId}`
                  : "-"}
              </span>
            </div>
          </div>

          <div className="payment-simple-info">
            <div>
              <span>Property ID</span>
              <strong>#{payment.propertyId || "-"}</strong>
            </div>

            <div>
              <span>Lease ID</span>
              <strong>#{payment.leaseId || "-"}</strong>
            </div>
          </div>
        </section>

        {/* Transaction */}
        <section className="payment-detail-card">
          <div className="payment-card-header">
            <div>
              <h2>Transaction Information</h2>
              <p>Payment transaction reference</p>
            </div>
          </div>

          <div className="transaction-details">
            <div className="transaction-row">
              <span>Transaction Reference</span>

              <strong>
                {payment.transactionReference || "Not provided"}
              </strong>
            </div>

            <div className="transaction-row">
              <span>Payment Method</span>

              <strong>
                {payment.paymentMethod || "Not provided"}
              </strong>
            </div>

            <div className="transaction-row">
              <span>Payment Date</span>

              <strong>{formatDate(payment.paymentDate)}</strong>
            </div>

            <div className="transaction-row">
              <span>Due Date</span>

              <strong>{formatDate(payment.dueDate)}</strong>
            </div>
          </div>
        </section>

        {/* Record Information */}
        <section className="payment-detail-card full-width">
          <div className="payment-card-header">
            <div>
              <h2>Record Information</h2>
              <p>Payment record timestamps</p>
            </div>
          </div>

          <div className="payment-record-grid">
            <div className="payment-detail-item">
              <span>Created At</span>
              <strong>
                {formatDateTime(payment.createdAt)}
              </strong>
            </div>

            <div className="payment-detail-item">
              <span>Updated At</span>
              <strong>
                {formatDateTime(payment.updatedAt)}
              </strong>
            </div>

            <div>
              <span>Status</span>
              <strong>{payment.status || "-"}</strong>
            </div>
          </div>
        </section>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="payment-detail-modal-overlay">
          <div className="payment-detail-confirm-modal">
            <div className="payment-confirm-success-icon">
              ✓
            </div>

            <h2>Mark Payment as Paid?</h2>

            <p>
              Are you sure you want to mark this{" "}
              <strong>
                {formatPaymentType(payment.paymentType)}
              </strong>{" "}
              payment <strong>#{payment.id}</strong> of{" "}
              <strong>{formatAmount(payment.amount)}</strong> as
              paid?
            </p>

            <div className="payment-detail-modal-actions">
              <button
                type="button"
                className="payment-modal-cancel"
                disabled={markingPaid}
                onClick={() => setShowConfirm(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="payment-modal-confirm"
                disabled={markingPaid}
                onClick={handleMarkAsPaid}
              >
                {markingPaid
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

export default PaymentDetails;
