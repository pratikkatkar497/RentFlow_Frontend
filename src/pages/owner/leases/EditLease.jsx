import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    getLeaseById,
    updateLease
} from "../../../services/leaseService";

import "./EditLease.css";

const EditLease = () => {

    const { id } = useParams();
    const navigate = useNavigate();

    const [lease, setLease] = useState(null);

    const [formData, setFormData] = useState({
        monthlyRent: "",
        securityDeposit: "",
        startDate: "",
        endDate: ""
    });

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [validationErrors, setValidationErrors] = useState({});

    useEffect(() => {
        loadLease();
    }, [id]);

    const loadLease = async () => {

        try {

            setLoading(true);
            setError("");

            const response = await getLeaseById(id);

            console.log("Edit lease response:", response);

            const leaseData = response?.data || response;

            setLease(leaseData);

            setFormData({
                monthlyRent: leaseData?.monthlyRent ?? "",
                securityDeposit: leaseData?.securityDeposit ?? "",
                startDate: leaseData?.startDate ?? "",
                endDate: leaseData?.endDate ?? ""
            });

        } catch (err) {

            console.error("Failed to load lease:", err);

            setError(
                err.response?.data?.message ||
                "Failed to load lease."
            );

        } finally {

            setLoading(false);
        }
    };

    const handleChange = (e) => {

        const { name, value } = e.target;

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

        if (!formData.monthlyRent) {

            errors.monthlyRent =
                "Monthly rent is required.";

        } else if (Number(formData.monthlyRent) <= 0) {

            errors.monthlyRent =
                "Monthly rent must be greater than zero.";
        }

        if (formData.securityDeposit === "") {

            errors.securityDeposit =
                "Security deposit is required.";

        } else if (
            Number(formData.securityDeposit) < 0
        ) {

            errors.securityDeposit =
                "Security deposit cannot be negative.";
        }

        if (!formData.startDate) {

            errors.startDate =
                "Start date is required.";
        }

        if (!formData.endDate) {

            errors.endDate =
                "End date is required.";
        }

        if (
            formData.startDate &&
            formData.endDate &&
            formData.endDate <= formData.startDate
        ) {

            errors.endDate =
                "End date must be after start date.";
        }

        setValidationErrors(errors);

        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        try {

            setSubmitting(true);
            setError("");

            const requestData = {
                monthlyRent: Number(formData.monthlyRent),
                securityDeposit:
                    Number(formData.securityDeposit),
                startDate: formData.startDate,
                endDate: formData.endDate
            };

            console.log(
                "Update lease request:",
                requestData
            );

            await updateLease(id, requestData);

            navigate(`/leases/${id}`);

        } catch (err) {

            console.error(
                "Failed to update lease:",
                err
            );

            setError(
                err.response?.data?.message ||
                "Failed to update lease."
            );

        } finally {

            setSubmitting(false);
        }
    };

    const handleCancel = () => {
        navigate(`/leases/${id}`);
    };

    if (loading) {

        return (
            <div className="edit-lease-page">

                <div className="edit-lease-loading">
                    Loading lease...
                </div>

            </div>
        );
    }

    if (!lease) {

        return (
            <div className="edit-lease-page">

                <div className="edit-lease-error-card">

                    <h2>Lease not found</h2>

                    <p>
                        {error ||
                            "The requested lease could not be found."}
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/leases")}
                    >
                        ← Back to Leases
                    </button>

                </div>

            </div>
        );
    }

    if (lease.status === "TERMINATED") {

        return (
            <div className="edit-lease-page">

                <div className="edit-lease-error-card">

                    <h2>Lease Cannot Be Edited</h2>

                    <p>
                        Terminated leases cannot be modified.
                    </p>

                    <button
                        type="button"
                        onClick={() =>
                            navigate(`/leases/${id}`)
                        }
                    >
                        ← Back to Lease
                    </button>

                </div>

            </div>
        );
    }

    return (
        <div className="edit-lease-page">

            <div className="edit-lease-header">

                <div>

                    <button
                        type="button"
                        className="edit-lease-back-btn"
                        onClick={handleCancel}
                    >
                        ← Back to Lease
                    </button>

                    <h1>
                        Edit Lease #{lease.id}
                    </h1>

                    <p>
                        Update the financial details and lease
                        period.
                    </p>

                </div>

            </div>

            {error && (
                <div className="edit-lease-error">
                    {error}
                </div>
            )}

            <form
                className="edit-lease-form"
                onSubmit={handleSubmit}
            >

                {/* Lease Information */}

                <div className="edit-lease-section">

                    <div className="edit-section-heading">

                        <h2>Lease Information</h2>

                        <p>
                            Property and tenant information cannot
                            be changed from this screen.
                        </p>

                    </div>

                    <div className="edit-readonly-grid">

                        <div className="edit-readonly-item">

                            <span>Property</span>

                            <strong>
                                {lease.propertyName || "—"}
                            </strong>

                        </div>

                        <div className="edit-readonly-item">

                            <span>Tenant</span>

                            <strong>
                                {lease.tenantName || "—"}
                            </strong>

                        </div>

                        <div className="edit-readonly-item">

                            <span>Status</span>

                            <strong>
                                {lease.status || "—"}
                            </strong>

                        </div>

                    </div>

                </div>

                {/* Financial Details */}

                <div className="edit-lease-section">

                    <div className="edit-section-heading">

                        <h2>Financial Details</h2>

                        <p>
                            Update the agreed rental amounts.
                        </p>

                    </div>

                    <div className="edit-form-grid">

                        <div className="edit-form-group">

                            <label htmlFor="monthlyRent">
                                Monthly Rent
                                <span>*</span>
                            </label>

                            <div className="edit-input-prefix">

                                <span>₹</span>

                                <input
                                    id="monthlyRent"
                                    name="monthlyRent"
                                    type="number"
                                    min="1"
                                    step="0.01"
                                    value={formData.monthlyRent}
                                    onChange={handleChange}
                                />

                            </div>

                            {validationErrors.monthlyRent && (
                                <small className="edit-field-error">
                                    {
                                        validationErrors.monthlyRent
                                    }
                                </small>
                            )}

                        </div>

                        <div className="edit-form-group">

                            <label htmlFor="securityDeposit">
                                Security Deposit
                                <span>*</span>
                            </label>

                            <div className="edit-input-prefix">

                                <span>₹</span>

                                <input
                                    id="securityDeposit"
                                    name="securityDeposit"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={
                                        formData.securityDeposit
                                    }
                                    onChange={handleChange}
                                />

                            </div>

                            {validationErrors.securityDeposit && (
                                <small className="edit-field-error">
                                    {
                                        validationErrors.securityDeposit
                                    }
                                </small>
                            )}

                        </div>

                    </div>

                </div>

                {/* Lease Period */}

                <div className="edit-lease-section">

                    <div className="edit-section-heading">

                        <h2>Lease Period</h2>

                        <p>
                            Update the agreement start and end
                            dates.
                        </p>

                    </div>

                    <div className="edit-form-grid">

                        <div className="edit-form-group">

                            <label htmlFor="startDate">
                                Start Date
                                <span>*</span>
                            </label>

                            <input
                                id="startDate"
                                name="startDate"
                                type="date"
                                value={formData.startDate}
                                onChange={handleChange}
                            />

                            {validationErrors.startDate && (
                                <small className="edit-field-error">
                                    {
                                        validationErrors.startDate
                                    }
                                </small>
                            )}

                        </div>

                        <div className="edit-form-group">

                            <label htmlFor="endDate">
                                End Date
                                <span>*</span>
                            </label>

                            <input
                                id="endDate"
                                name="endDate"
                                type="date"
                                min={
                                    formData.startDate ||
                                    undefined
                                }
                                value={formData.endDate}
                                onChange={handleChange}
                            />

                            {validationErrors.endDate && (
                                <small className="edit-field-error">
                                    {
                                        validationErrors.endDate
                                    }
                                </small>
                            )}

                        </div>

                    </div>

                </div>

                {/* Actions */}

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
                        {submitting
                            ? "Saving Changes..."
                            : "Save Changes"}
                    </button>

                </div>

            </form>

        </div>
    );
};

export default EditLease;