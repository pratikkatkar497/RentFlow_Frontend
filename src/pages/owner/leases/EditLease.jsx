
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, CheckCircle2, Home, IndianRupee, Loader2, RefreshCw, UserRound } from "lucide-react";

import {
    getLeaseById,
    updateLease
} from "../../../services/leaseService";

import "./EditLease.css";

const INITIAL_FORM = {
    monthlyRent: "",
    securityDeposit: "",
    startDate: "",
    endDate: ""
};

const getErrorMessage = (error, fallback) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback;

const toDateInputValue = (value) => {
    if (!value) return "";

    // Keep date-only values unchanged to avoid timezone shifts.
    if (typeof value === "string") {
        const match = value.match(/^\d{4}-\d{2}-\d{2}/);
        if (match) return match[0];
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const formatCurrency = (value) => {
    const amount = Number(value);

    if (!Number.isFinite(amount)) return "—";

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
};

const EditLease = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [lease, setLease] = useState(null);
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [validationErrors, setValidationErrors] = useState({});

    const requestVersionRef = useRef(0);
    const submittingRef = useRef(false);

    const loadLease = useCallback(async () => {
        const requestVersion = ++requestVersionRef.current;

        try {
            setLoading(true);
            setError("");

            const response = await getLeaseById(id);
            const leaseData = response?.data || response;

            if (
                requestVersion !== requestVersionRef.current
            ) {
                return;
            }

            if (!leaseData || typeof leaseData !== "object") {
                setLease(null);
                setError("The requested lease could not be found.");
                return;
            }

            setLease(leaseData);
            setFormData({
                monthlyRent: leaseData.monthlyRent ?? "",
                securityDeposit: leaseData.securityDeposit ?? "",
                startDate: toDateInputValue(leaseData.startDate),
                endDate: toDateInputValue(leaseData.endDate)
            });
            setValidationErrors({});
        } catch (err) {
            if (requestVersion !== requestVersionRef.current) {
                return;
            }

            setLease(null);
            setError(getErrorMessage(err, "Failed to load lease."));
        } finally {
            if (requestVersion === requestVersionRef.current) {
                setLoading(false);
            }
        }
    }, [id]);

    useEffect(() => {
        loadLease();

        return () => {
            requestVersionRef.current += 1;
        };
    }, [loadLease]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

        setValidationErrors((previous) => ({
            ...previous,
            [name]: ""
        }));

        setError("");
    };

    const validateForm = () => {
        const errors = {};
        const rent = Number(formData.monthlyRent);
        const deposit = Number(formData.securityDeposit);

        if (formData.monthlyRent === "") {
            errors.monthlyRent = "Monthly rent is required.";
        } else if (!Number.isFinite(rent) || rent <= 0) {
            errors.monthlyRent =
                "Enter a valid monthly rent greater than zero.";
        }

        if (formData.securityDeposit === "") {
            errors.securityDeposit =
                "Security deposit is required.";
        } else if (!Number.isFinite(deposit) || deposit < 0) {
            errors.securityDeposit =
                "Enter a valid deposit amount of zero or more.";
        }

        if (!formData.startDate) {
            errors.startDate = "Start date is required.";
        }

        if (!formData.endDate) {
            errors.endDate = "End date is required.";
        } else if (
            formData.startDate &&
            formData.endDate <= formData.startDate
        ) {
            errors.endDate = "End date must be after start date.";
        }

        setValidationErrors(errors);

        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submittingRef.current || !validateForm()) {
            return;
        }

        submittingRef.current = true;
        setSubmitting(true);
        setError("");

        try {
            const requestData = {
                monthlyRent: Number(formData.monthlyRent),
                securityDeposit: Number(formData.securityDeposit),
                startDate: formData.startDate,
                endDate: formData.endDate
            };

            await updateLease(id, requestData);
            navigate(`/leases/${id}`);
        } catch (err) {
            setError(
                getErrorMessage(err, "Failed to update lease.")
            );
        } finally {
            submittingRef.current = false;
            setSubmitting(false);
        }
    };

    const handleCancel = () => {
        if (!submitting) {
            navigate(`/leases/${id}`);
        }
    };

    if (loading) {
        return (
            <div className="edit-lease-page">
                <div className="edit-lease-state-card">
                    <Loader2 className="edit-lease-state-icon spinning" />
                    <h2>Loading lease details</h2>
                    <p>Please wait while we retrieve the lease information.</p>
                </div>
            </div>
        );
    }

    if (!lease) {
        return (
            <div className="edit-lease-page">
                <div className="edit-lease-state-card">
                    <div className="edit-lease-state-icon-wrap error">
                        <Home />
                    </div>
                    <h2>Lease not found</h2>
                    <p>
                        {error || "The requested lease could not be found."}
                    </p>

                    <div className="edit-lease-state-actions">
                        <button
                            type="button"
                            className="edit-save-btn"
                            onClick={loadLease}
                        >
                            <RefreshCw size={16} />
                            Try again
                        </button>
                        <button
                            type="button"
                            className="edit-cancel-btn"
                            onClick={() => navigate("/leases")}
                        >
                            Back to Leases
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (lease.status === "TERMINATED") {
        return (
            <div className="edit-lease-page">
                <div className="edit-lease-state-card">
                    <div className="edit-lease-state-icon-wrap warning">
                        <CheckCircle2 />
                    </div>
                    <h2>Lease cannot be edited</h2>
                    <p>
                        This lease has been terminated. Terminated leases
                        cannot be modified.
                    </p>
                    <button
                        type="button"
                        className="edit-save-btn"
                        onClick={() => navigate(`/leases/${id}`)}
                    >
                        <ArrowLeft size={16} />
                        Back to Lease
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="edit-lease-page">
            <div className="edit-lease-container">
                <header className="edit-lease-header">
                    <button
                        type="button"
                        className="edit-lease-back-btn"
                        onClick={handleCancel}
                        disabled={submitting}
                    >
                        <ArrowLeft size={17} />
                        Back to Lease
                    </button>

                    <div className="edit-lease-title-row">
                        <div>
                            <div className="edit-lease-eyebrow">
                                LEASE MANAGEMENT
                            </div>
                            <h1>Edit Lease <span>#{lease.id}</span></h1>
                            <p>
                                Update the rental amount, security deposit
                                and agreement period.
                            </p>
                        </div>

                        <div className="edit-lease-status">
                            <span className="edit-status-dot" />
                            {lease.status || "—"}
                        </div>
                    </div>
                </header>

                {error && (
                    <div className="edit-lease-error" role="alert">
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={() => setError("")}
                            aria-label="Dismiss error"
                        >
                            ×
                        </button>
                    </div>
                )}

                <form
                    className="edit-lease-form"
                    onSubmit={handleSubmit}
                    noValidate
                >
                    <section className="edit-lease-section">
                        <div className="edit-section-heading">
                            <div className="edit-section-icon">
                                <Home size={19} />
                            </div>
                            <div>
                                <h2>Lease information</h2>
                                <p>
                                    Review the property and tenant linked
                                    to this lease.
                                </p>
                            </div>
                        </div>

                        <div className="edit-readonly-grid">
                            <div className="edit-readonly-item">
                                <span>PROPERTY</span>
                                <strong>
                                    {lease.propertyName || "—"}
                                </strong>
                                {lease.propertyId != null && (
                                    <small>
                                        Property ID: {lease.propertyId}
                                    </small>
                                )}
                            </div>

                            <div className="edit-readonly-item">
                                <span>TENANT</span>
                                <strong>
                                    <UserRound size={15} />
                                    {lease.tenantName || "—"}
                                </strong>
                                {lease.tenantId != null && (
                                    <small>
                                        Tenant ID: {lease.tenantId}
                                    </small>
                                )}
                            </div>

                            <div className="edit-readonly-item">
                                <span>LEASE STATUS</span>
                                <strong className="edit-readonly-status">
                                    <span className="edit-status-dot" />
                                    {lease.status || "—"}
                                </strong>
                                <small>
                                    Property and tenant details are read-only.
                                </small>
                            </div>
                        </div>
                    </section>

                    <section className="edit-lease-section">
                        <div className="edit-section-heading">
                            <div className="edit-section-icon">
                                <IndianRupee size={19} />
                            </div>
                            <div>
                                <h2>Financial details</h2>
                                <p>
                                    Set the agreed rent and refundable
                                    security deposit.
                                </p>
                            </div>
                        </div>

                        <div className="edit-form-grid">
                            <div className="edit-form-group">
                                <label htmlFor="monthlyRent">
                                    Monthly rent <span>*</span>
                                </label>
                                <div className="edit-input-prefix">
                                    <span>₹</span>
                                    <input
                                        id="monthlyRent"
                                        name="monthlyRent"
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        inputMode="decimal"
                                        placeholder="Enter monthly rent"
                                        value={formData.monthlyRent}
                                        onChange={handleChange}
                                        aria-invalid={Boolean(
                                            validationErrors.monthlyRent
                                        )}
                                        aria-describedby={
                                            validationErrors.monthlyRent
                                                ? "monthlyRent-error"
                                                : undefined
                                        }
                                        required
                                    />
                                </div>
                                {validationErrors.monthlyRent && (
                                    <small
                                        id="monthlyRent-error"
                                        className="edit-field-error"
                                    >
                                        {validationErrors.monthlyRent}
                                    </small>
                                )}
                                <small className="edit-field-hint">
                                    Current: {formatCurrency(lease.monthlyRent)}
                                </small>
                            </div>

                            <div className="edit-form-group">
                                <label htmlFor="securityDeposit">
                                    Security deposit <span>*</span>
                                </label>
                                <div className="edit-input-prefix">
                                    <span>₹</span>
                                    <input
                                        id="securityDeposit"
                                        name="securityDeposit"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        inputMode="decimal"
                                        placeholder="Enter security deposit"
                                        value={formData.securityDeposit}
                                        onChange={handleChange}
                                        aria-invalid={Boolean(
                                            validationErrors.securityDeposit
                                        )}
                                        aria-describedby={
                                            validationErrors.securityDeposit
                                                ? "securityDeposit-error"
                                                : undefined
                                        }
                                        required
                                    />
                                </div>
                                {validationErrors.securityDeposit && (
                                    <small
                                        id="securityDeposit-error"
                                        className="edit-field-error"
                                    >
                                        {validationErrors.securityDeposit}
                                    </small>
                                )}
                                <small className="edit-field-hint">
                                    Current:{" "}
                                    {formatCurrency(lease.securityDeposit)}
                                </small>
                            </div>
                        </div>
                    </section>

                    <section className="edit-lease-section">
                        <div className="edit-section-heading">
                            <div className="edit-section-icon">
                                <CalendarDays size={19} />
                            </div>
                            <div>
                                <h2>Lease period</h2>
                                <p>
                                    Update the agreement's start and end dates.
                                </p>
                            </div>
                        </div>

                        <div className="edit-form-grid">
                            <div className="edit-form-group">
                                <label htmlFor="startDate">
                                    Start date <span>*</span>
                                </label>
                                <input
                                    id="startDate"
                                    name="startDate"
                                    type="date"
                                    value={formData.startDate}
                                    onChange={handleChange}
                                    aria-invalid={Boolean(
                                        validationErrors.startDate
                                    )}
                                    aria-describedby={
                                        validationErrors.startDate
                                            ? "startDate-error"
                                            : undefined
                                    }
                                    required
                                />
                                {validationErrors.startDate && (
                                    <small
                                        id="startDate-error"
                                        className="edit-field-error"
                                    >
                                        {validationErrors.startDate}
                                    </small>
                                )}
                            </div>

                            <div className="edit-form-group">
                                <label htmlFor="endDate">
                                    End date <span>*</span>
                                </label>
                                <input
                                    id="endDate"
                                    name="endDate"
                                    type="date"
                                    min={formData.startDate || undefined}
                                    value={formData.endDate}
                                    onChange={handleChange}
                                    aria-invalid={Boolean(
                                        validationErrors.endDate
                                    )}
                                    aria-describedby={
                                        validationErrors.endDate
                                            ? "endDate-error"
                                            : undefined
                                    }
                                    required
                                />
                                {validationErrors.endDate && (
                                    <small
                                        id="endDate-error"
                                        className="edit-field-error"
                                    >
                                        {validationErrors.endDate}
                                    </small>
                                )}
                            </div>
                        </div>
                    </section>

                    <div className="edit-lease-footer">
                        <div className="edit-lease-footer-note">
                            <CheckCircle2 size={17} />
                            <span>
                                Review your changes before saving.
                            </span>
                        </div>

                        <div className="edit-lease-actions">
                            <button
                                type="button"
                                className="edit-cancel-btn"
                                onClick={handleCancel}
                                disabled={submitting}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="edit-save-btn"
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <>
                                        <Loader2
                                            size={17}
                                            className="spinning"
                                        />
                                        Saving changes...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 size={17} />
                                        Save changes
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditLease;
