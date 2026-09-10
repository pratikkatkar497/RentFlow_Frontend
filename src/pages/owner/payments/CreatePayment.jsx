
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { createPayment } from "../../../services/paymentService";
import { getLeases } from "../../../services/leaseService";

import "./CreatePayment.css";

const CreatePayment = () => {
    const navigate = useNavigate();

    const [leases, setLeases] = useState([]);
    const [selectedLease, setSelectedLease] = useState(null);

    const [loadingLeases, setLoadingLeases] = useState(true);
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

    // =========================================================
    // Load Active Leases
    // =========================================================

    useEffect(() => {
        loadLeases();
    }, []);

    const loadLeases = async () => {
        try {
            setLoadingLeases(true);
            setError("");

            const response = await getLeases(0, 100, "ACTIVE");

            const pageData = response?.data;

            setLeases(pageData?.content || []);
        } catch (err) {
            console.error("Failed to load leases:", err);

            setError(
                err.response?.data?.message ||
                "Failed to load active leases."
            );
        } finally {
            setLoadingLeases(false);
        }
    };

    // =========================================================
    // Handle Lease Selection
    // =========================================================

    const handleLeaseChange = (event) => {
        const leaseId = event.target.value;

        if (!leaseId) {
            setSelectedLease(null);

            setFormData({
                ...formData,
                leaseId: "",
                amount: "",
            });

            return;
        }

        const lease = leases.find(
            (item) => String(item.id) === String(leaseId)
        );

        setSelectedLease(lease || null);

        setFormData({
            ...formData,
            leaseId: leaseId,
            amount: lease?.monthlyRent || "",
        });
    };

    // =========================================================
    // Handle Input
    // =========================================================

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // =========================================================
    // Validation
    // =========================================================

    const validateForm = () => {
        if (!formData.leaseId) {
            return "Please select a lease.";
        }

        if (!formData.amount || Number(formData.amount) <= 0) {
            return "Amount must be greater than zero.";
        }

        if (!formData.dueDate) {
            return "Please select a due date.";
        }

        if (!formData.paymentDate) {
            return "Please select the payment date.";
        }

        if (formData.paymentDate > formData.dueDate) {
            return "Payment date cannot be after the due date.";
        }

        if (!formData.paymentMethod) {
            return "Please select a payment method.";
        }

        return "";
    };

    // =========================================================
    // Submit
    // =========================================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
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

            await createPayment(paymentData);

            navigate("/payments");
        } catch (err) {
            console.error("Failed to create payment:", err);

            setError(
                err.response?.data?.message ||
                "Failed to record payment."
            );
        } finally {
            setSaving(false);
        }
    };

    // =========================================================
    // Loading
    // =========================================================

    if (loadingLeases) {
        return (
            <div className="create-payment-page">
                <div className="create-payment-header">
                    <div>
                        <h1>Record Payment</h1>
                        <p>Record a rent payment received from a tenant.</p>
                    </div>
                </div>

                <div className="create-payment-form-section">
                    <div className="payment-loading">
                        Loading active leases...
                    </div>
                </div>
            </div>
        );
    }

    // =========================================================
    // UI
    // =========================================================

    return (
        <div className="create-payment-page">

            {/* Header */}
            <div className="create-payment-header">

                <div>
                    <button
                        type="button"
                        className="back-payment-btn"
                        onClick={() => navigate("/payments")}
                    >
                        ← Back to Payments
                    </button>

                    <h1>Record Payment</h1>

                    <p>
                        Record a rent payment received from a tenant.
                    </p>
                </div>

            </div>

            {/* Error */}
            {error && (
                <div className="create-payment-error">
                    <span>⚠</span>
                    <p>{error}</p>
                </div>
            )}

            {/* No Leases */}
            {leases.length === 0 ? (
                <div className="create-payment-form-section">
                    <div className="payment-empty-state">
                        <div className="payment-empty-icon">📄</div>

                        <h2>No Active Leases</h2>

                        <p>
                            You need an active lease before recording
                            a payment.
                        </p>

                        <button
                            type="button"
                            className="secondary-payment-btn"
                            onClick={() => navigate("/leases")}
                        >
                            View Leases
                        </button>
                    </div>
                </div>
            ) : (

                <form
                    className="create-payment-form-section"
                    onSubmit={handleSubmit}
                >

                    <div className="payment-section-header">
                        <div>
                            <h2>Payment Information</h2>
                            <p>
                                Select the lease and enter payment details.
                            </p>
                        </div>
                    </div>

                    {/* Lease */}
                    <div className="payment-form-grid">

                        <div className="payment-form-group full-width">

                            <label htmlFor="leaseId">
                                Lease <span>*</span>
                            </label>

                            <select
                                id="leaseId"
                                name="leaseId"
                                value={formData.leaseId}
                                onChange={handleLeaseChange}
                                disabled={saving}
                                required
                            >
                                <option value="">
                                    Select an active lease
                                </option>

                                {leases.map((lease) => (
                                    <option
                                        key={lease.id}
                                        value={lease.id}
                                    >
                                        Lease #{lease.id} —{" "}
                                        {lease.propertyName} —{" "}
                                        {lease.tenantName} — ₹
                                        {Number(
                                            lease.monthlyRent || 0
                                        ).toLocaleString("en-IN")}
                                    </option>
                                ))}
                            </select>

                        </div>

                        {/* Selected Lease Summary */}
                        {selectedLease && (
                            <div className="selected-lease-card full-width">

                                <div className="selected-lease-header">
                                    <div>
                                        <span className="selected-lease-label">
                                            Selected Lease
                                        </span>

                                        <h3>
                                            Lease #{selectedLease.id}
                                        </h3>
                                    </div>

                                    <span className="selected-lease-status">
                                        {selectedLease.status}
                                    </span>
                                </div>

                                <div className="selected-lease-grid">

                                    <div>
                                        <span>Property</span>
                                        <strong>
                                            {selectedLease.propertyName || "-"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Tenant</span>
                                        <strong>
                                            {selectedLease.tenantName || "-"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Monthly Rent</span>
                                        <strong>
                                            ₹
                                            {Number(
                                                selectedLease.monthlyRent || 0
                                            ).toLocaleString("en-IN")}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Lease Period</span>
                                        <strong>
                                            {selectedLease.startDate || "-"}
                                            {" → "}
                                            {selectedLease.endDate || "-"}
                                        </strong>
                                    </div>

                                </div>

                            </div>
                        )}

                        {/* Amount */}
                        <div className="payment-form-group">

                            <label htmlFor="amount">
                                Amount <span>*</span>
                            </label>

                            <div className="amount-input-wrapper">
                                <span>₹</span>

                                <input
                                    type="number"
                                    id="amount"
                                    name="amount"
                                    value={formData.amount}
                                    onChange={handleChange}
                                    min="1"
                                    step="0.01"
                                    placeholder="Enter amount"
                                    disabled={saving}
                                    required
                                />
                            </div>

                            <small>
                                Defaulted to the selected lease's monthly rent.
                            </small>

                        </div>

                        {/* Due Date */}
                        <div className="payment-form-group">

                            <label htmlFor="dueDate">
                                Due Date <span>*</span>
                            </label>

                            <input
                                type="date"
                                id="dueDate"
                                name="dueDate"
                                value={formData.dueDate}
                                onChange={handleChange}
                                disabled={saving}
                                required
                            />

                        </div>

                        {/* Payment Date */}
                        <div className="payment-form-group">

                            <label htmlFor="paymentDate">
                                Payment Date <span>*</span>
                            </label>

                            <input
                                type="date"
                                id="paymentDate"
                                name="paymentDate"
                                value={formData.paymentDate}
                                onChange={handleChange}
                                disabled={saving}
                                required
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
                                disabled={saving}
                                required
                            >
                                <option value="">
                                    Select payment method
                                </option>

                                <option value="CASH">
                                    Cash
                                </option>

                                <option value="UPI">
                                    UPI
                                </option>

                                <option value="BANK_TRANSFER">
                                    Bank Transfer
                                </option>

                                <option value="CARD">
                                    Card
                                </option>

                                <option value="CHEQUE">
                                    Cheque
                                </option>

                            </select>

                        </div>

                        {/* Transaction Reference */}
                        <div className="payment-form-group full-width">

                            <label htmlFor="transactionReference">
                                Transaction Reference
                            </label>

                            <input
                                type="text"
                                id="transactionReference"
                                name="transactionReference"
                                value={formData.transactionReference}
                                onChange={handleChange}
                                placeholder="e.g. UPI-20260908-001"
                                maxLength="100"
                                disabled={saving}
                            />

                            <small>
                                Optional. Recommended for UPI and bank
                                transfers.
                            </small>

                        </div>

                    </div>

                    {/* Actions */}
                    <div className="create-payment-actions">

                        <button
                            type="button"
                            className="cancel-payment-btn"
                            onClick={() => navigate("/payments")}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="save-payment-btn"
                            disabled={saving}
                        >
                            {saving
                                ? "Recording..."
                                : "Record Payment"}
                        </button>

                    </div>

                </form>
            )}

        </div>
    );
};

export default CreatePayment;

