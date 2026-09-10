
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getPaymentById,
    updatePayment,
} from "../../../services/paymentService";
import "./CreatePayment.css";

const EditPayment = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [payment, setPayment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        leaseId: "",
        amount: "",
        dueDate: "",
        paymentDate: "",
        paymentMethod: "",
        transactionReference: "",
    });

    useEffect(() => {
        loadPayment();
    }, [id]);

    const loadPayment = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getPaymentById(id);

            const paymentData =
                response?.data?.data ||
                response?.data ||
                response;

            setPayment(paymentData);

            setFormData({
                leaseId: paymentData?.leaseId || "",
                amount: paymentData?.amount || "",
                dueDate: paymentData?.dueDate || "",
                paymentDate: paymentData?.paymentDate || "",
                paymentMethod: paymentData?.paymentMethod || "",
                transactionReference:
                    paymentData?.transactionReference || "",
            });
        } catch (err) {
            console.error("Failed to load payment:", err);

            setError(
                err?.response?.data?.message ||
                "Failed to load payment details. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        if (error) {
            setError("");
        }
    };

    const validateForm = () => {
        if (!formData.amount) {
            setError("Amount is required.");
            return false;
        }

        if (Number(formData.amount) <= 0) {
            setError("Amount must be greater than 0.");
            return false;
        }

        if (!formData.dueDate) {
            setError("Due date is required.");
            return false;
        }

        if (!formData.paymentDate) {
            setError("Payment date is required.");
            return false;
        }

        if (formData.paymentDate > formData.dueDate) {
            setError("Payment date cannot be after the due date.");
            return false;
        }

        if (!formData.paymentMethod) {
            setError("Payment method is required.");
            return false;
        }

        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        try {
            setSaving(true);
            setError("");

            const paymentData = {
                leaseId: Number(formData.leaseId),
                amount: Number(formData.amount),
                dueDate: formData.dueDate,
                paymentDate: formData.paymentDate,
                paymentMethod: formData.paymentMethod,
                transactionReference:
                    formData.transactionReference.trim() || null,
            };

            await updatePayment(id, paymentData);

            navigate(`/payments/${id}`);
        } catch (err) {
            console.error("Failed to update payment:", err);

            setError(
                err?.response?.data?.message ||
                "Failed to update payment. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="create-payment-page">
                <div className="payment-loading">
                    <div className="payment-loading-spinner"></div>
                    <p>Loading payment details...</p>
                </div>
            </div>
        );
    }

    if (!payment) {
        return (
            <div className="create-payment-page">
                <div className="payment-empty-state">
                    <div className="payment-empty-icon">!</div>

                    <h2>Payment Not Found</h2>

                    <p>
                        The payment you are trying to edit could not be
                        found.
                    </p>

                    <button
                        type="button"
                        className="secondary-payment-btn"
                        onClick={() => navigate("/payments")}
                    >
                        Back to Payments
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="create-payment-page">

            <div className="create-payment-header">
                <div>
                    <button
                        type="button"
                        className="back-payment-btn"
                        onClick={() => navigate(`/payments/${id}`)}
                    >
                        ← Back to Payment
                    </button>

                    <h1>Edit Payment</h1>

                    <p>
                        Update payment information for Payment #{payment.id}
                    </p>
                </div>
            </div>

            {error && (
                <div className="create-payment-error">
                    <span>⚠</span>
                    <p>{error}</p>
                </div>
            )}

            <form
                className="create-payment-form-section"
                onSubmit={handleSubmit}
            >

                <div className="payment-section-header">
                    <div>
                        <h2>Payment Information</h2>
                        <p>
                            Update the payment details below.
                        </p>
                    </div>
                </div>

                <div className="payment-form-grid">

                    {/* Payment ID */}
                    <div className="payment-form-group">
                        <label>Payment ID</label>

                        <input
                            type="text"
                            value={`#${payment.id}`}
                            disabled
                        />
                    </div>

                    {/* Lease */}
                    <div className="payment-form-group">
                        <label>Lease</label>

                        <input
                            type="text"
                            value={`Lease #${payment.leaseId} - ${
                                payment.propertyName || "Property"
                            }`}
                            disabled
                        />

                        <small>
                            Lease cannot be changed after payment creation.
                        </small>
                    </div>

                    {/* Tenant */}
                    <div className="payment-form-group">
                        <label>Tenant</label>

                        <input
                            type="text"
                            value={payment.tenantName || "-"}
                            disabled
                        />
                    </div>

                    {/* Property */}
                    <div className="payment-form-group">
                        <label>Property</label>

                        <input
                            type="text"
                            value={payment.propertyName || "-"}
                            disabled
                        />
                    </div>

                    {/* Amount */}
                    <div className="payment-form-group">
                        <label htmlFor="amount">
                            Amount <span>*</span>
                        </label>

                        <div className="amount-input-wrapper">
                            <span>₹</span>

                            <input
                                id="amount"
                                type="number"
                                name="amount"
                                min="1"
                                step="0.01"
                                value={formData.amount}
                                onChange={handleChange}
                                placeholder="Enter amount"
                            />
                        </div>
                    </div>

                    {/* Due Date */}
                    <div className="payment-form-group">
                        <label htmlFor="dueDate">
                            Due Date <span>*</span>
                        </label>

                        <input
                            id="dueDate"
                            type="date"
                            name="dueDate"
                            value={formData.dueDate}
                            onChange={handleChange}
                        />
                    </div>

                    {/* Payment Date */}
                    <div className="payment-form-group">
                        <label htmlFor="paymentDate">
                            Payment Date <span>*</span>
                        </label>

                        <input
                            id="paymentDate"
                            type="date"
                            name="paymentDate"
                            value={formData.paymentDate}
                            onChange={handleChange}
                        />
                    </div>

                    {/* Payment Method */}
                    <div className="payment-form-group">
                        <label htmlFor="paymentMethod">
                            Payment Method <span>*</span>
                        </label>

                        <select
                            id="paymentMethod"
                            name="paymentMethod"
                            value={formData.paymentMethod}
                            onChange={handleChange}
                        >
                            <option value="">
                                Select payment method
                            </option>

                            <option value="CASH">Cash</option>
                            <option value="BANK_TRANSFER">
                                Bank Transfer
                            </option>
                            <option value="UPI">UPI</option>
                            <option value="CARD">Card</option>
                            <option value="CHEQUE">Cheque</option>
                            <option value="ONLINE">Online</option>
                        </select>
                    </div>

                    {/* Transaction Reference */}
                    <div className="payment-form-group full-width">
                        <label htmlFor="transactionReference">
                            Transaction Reference
                        </label>

                        <input
                            id="transactionReference"
                            type="text"
                            name="transactionReference"
                            value={formData.transactionReference}
                            onChange={handleChange}
                            placeholder="Enter transaction/reference number"
                            maxLength="100"
                        />

                        <small>
                            Optional. Useful for UPI, bank transfer,
                            card, or cheque payments.
                        </small>
                    </div>

                </div>

                {/* Existing Status */}
                <div className="selected-lease-card">
                    <div className="selected-lease-header">
                        <div>
                            <span className="selected-lease-label">
                                Current Payment Status
                            </span>

                            <strong>
                                {payment.status || "-"}
                            </strong>
                        </div>

                        <span
                            className={`selected-lease-status ${
                                payment.status
                                    ? payment.status.toLowerCase()
                                    : ""
                            }`}
                        >
                            {payment.status || "-"}
                        </span>
                    </div>

                    <div className="selected-lease-grid">

                        <div>
                            <span>Payment ID</span>
                            <strong>#{payment.id}</strong>
                        </div>

                        <div>
                            <span>Lease</span>
                            <strong>
                                #{payment.leaseId}
                            </strong>
                        </div>

                        <div>
                            <span>Tenant</span>
                            <strong>
                                {payment.tenantName || "-"}
                            </strong>
                        </div>

                        <div>
                            <span>Property</span>
                            <strong>
                                {payment.propertyName || "-"}
                            </strong>
                        </div>

                    </div>
                </div>

                <div className="create-payment-actions">

                    <button
                        type="button"
                        className="cancel-payment-btn"
                        onClick={() => navigate(`/payments/${id}`)}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="save-payment-btn"
                        disabled={saving}
                    >
                        {saving ? "Updating..." : "Update Payment"}
                    </button>

                </div>

            </form>
        </div>
    );
};

export default EditPayment;

