import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { createMaintenance } from "../../../services/maintenanceService";
import { getMyLeases } from "../../../services/leaseService";

import "./CreateMaintenance.css";

const CreateMaintenance = () => {
    const navigate = useNavigate();

    const [leases, setLeases] = useState([]);
    const [loadingLeases, setLoadingLeases] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [formData, setFormData] = useState({
        propertyId: "",
        title: "",
        description: "",
        category: "",
        priority: "MEDIUM",
    });

    const [errors, setErrors] = useState({});

    const categories = [
        "PLUMBING",
        "ELECTRICAL",
        "CARPENTRY",
        "APPLIANCE",
        "HVAC",
        "CLEANING",
        "STRUCTURAL",
        "OTHER",
    ];

    const priorities = [
        "LOW",
        "MEDIUM",
        "HIGH",
        "URGENT",
    ];

    useEffect(() => {
        loadMyLeases();
    }, []);

    const loadMyLeases = async () => {
        try {
            setLoadingLeases(true);
            setError("");

            const response = await getMyLeases();

            const leaseData =
                response?.data?.data ||
                response?.data ||
                response;

            let leaseList = [];

            if (Array.isArray(leaseData)) {
                leaseList = leaseData;
            } else if (Array.isArray(leaseData?.content)) {
                leaseList = leaseData.content;
            }

            /*
             * Only active leases should be displayed.
             *
             * The backend also validates that the tenant has
             * an active lease for the selected property.
             */
          const activeLeases = leaseList.filter(
    (lease) => lease.status === "ACTIVE"
);

            setLeases(activeLeases);

            if (activeLeases.length === 1) {
                setFormData((prev) => ({
                    ...prev,
                    propertyId:
                        activeLeases[0].propertyId?.toString() || "",
                }));
            }
        } catch (err) {
            console.error("Failed to load tenant leases:", err);

            setError(
                err?.response?.data?.message ||
                "Unable to load your active properties. Please try again."
            );
        } finally {
            setLoadingLeases(false);
        }
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        setErrors((prev) => ({
            ...prev,
            [name]: "",
        }));

        setError("");
    };

    const validate = () => {
        const newErrors = {};

        if (!formData.propertyId) {
            newErrors.propertyId = "Please select a property.";
        }

        if (!formData.title.trim()) {
            newErrors.title = "Title is required.";
        } else if (formData.title.trim().length > 150) {
            newErrors.title =
                "Title must not exceed 150 characters.";
        }

        if (!formData.description.trim()) {
            newErrors.description =
                "Description is required.";
        } else if (
            formData.description.trim().length > 1000
        ) {
            newErrors.description =
                "Description must not exceed 1000 characters.";
        }

        if (!formData.category) {
            newErrors.category =
                "Please select a maintenance category.";
        }

        if (!formData.priority) {
            newErrors.priority =
                "Please select a priority.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!validate()) {
            return;
        }

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            /*
             * IMPORTANT:
             * Send exactly the fields required by
             * CreateMaintenanceRequestDTO.
             */
            const requestData = {
                propertyId: Number(formData.propertyId),
                title: formData.title.trim(),
                description: formData.description.trim(),
                category: formData.category,
                priority: formData.priority,
            };

            await createMaintenance(requestData);

            setSuccess(
                "Maintenance request submitted successfully."
            );

            setTimeout(() => {
    navigate("/tenant/maintenance");
}, 1200);
        } catch (err) {
            console.error(
                "Failed to create maintenance request:",
                err
            );

            const backendMessage =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                "Unable to submit maintenance request. Please try again.";

            setError(backendMessage);
        } finally {
            setSubmitting(false);
        }
    };

   const handleCancel = () => {
    navigate("/tenant/maintenance");
};

    if (loadingLeases) {
        return (
            <div className="maintenance-create-page">
                <div className="maintenance-create-loading">
                    <div className="maintenance-spinner"></div>

                    <h3>Loading your properties...</h3>

                    <p>
                        Please wait while we load your active
                        rental properties.
                    </p>
                </div>
            </div>
        );
    }

    if (!loadingLeases && leases.length === 0) {
        return (
            <div className="maintenance-create-page">
                <div className="maintenance-create-header">
                    <div>
                        <h1>Create Maintenance Request</h1>
                        <p>
                            Report an issue with your rented
                            property.
                        </p>
                    </div>
                </div>

                <div className="maintenance-no-property">
                    <div className="maintenance-no-property-icon">
                        !
                    </div>

                    <h2>No Active Property Found</h2>

                    <p>
                        You need an active lease before you can
                        submit a maintenance request.
                    </p>

                    <button
                        type="button"
                        className="maintenance-secondary-btn"
                        onClick={() => navigate("/tenant/maintenance")}
                    >
                        Back to Maintenance
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="maintenance-create-page">

            {/* Header */}
            <div className="maintenance-create-header">
                <div>
                    <div className="maintenance-breadcrumb">
                        Maintenance / New Request
                    </div>

                    <h1>Create Maintenance Request</h1>

                    <p>
                        Report a maintenance issue with your
                        rented property.
                    </p>
                </div>

                <button
                    type="button"
                    className="maintenance-secondary-btn"
                    onClick={handleCancel}
                    disabled={submitting}
                >
                    Cancel
                </button>
            </div>

            {/* Error */}
            {error && (
                <div className="maintenance-alert maintenance-alert-error">
                    <span className="maintenance-alert-icon">
                        !
                    </span>

                    <div>
                        <strong>Unable to submit request</strong>
                        <p>{error}</p>
                    </div>
                </div>
            )}

            {/* Success */}
            {success && (
                <div className="maintenance-alert maintenance-alert-success">
                    <span className="maintenance-alert-icon">
                        ✓
                    </span>

                    <div>
                        <strong>Request submitted</strong>
                        <p>{success}</p>
                    </div>
                </div>
            )}

            {/* Form */}
            <form
                className="maintenance-create-form"
                onSubmit={handleSubmit}
            >
                <div className="maintenance-form-card">

                    <div className="maintenance-form-card-header">
                        <div>
                            <h2>Request Details</h2>

                            <p>
                                Provide information about the
                                maintenance issue.
                            </p>
                        </div>
                    </div>

                    <div className="maintenance-form-body">

                        {/* Property */}
                        <div className="maintenance-form-group full-width">
                            <label htmlFor="propertyId">
                                Property
                                <span className="required">*</span>
                            </label>

                            <select
                                id="propertyId"
                                name="propertyId"
                                value={formData.propertyId}
                                onChange={handleChange}
                                disabled={
                                    submitting ||
                                    leases.length === 1
                                }
                                className={
                                    errors.propertyId
                                        ? "input-error"
                                        : ""
                                }
                            >
                                <option value="">
                                    Select property
                                </option>

                                {leases.map((lease) => (
                                    <option
                                        key={lease.id}
                                        value={lease.propertyId}
                                    >
                                        {lease.propertyName ||
                                            `Property #${lease.propertyId}`}
                                    </option>
                                ))}
                            </select>

                            {errors.propertyId && (
                                <span className="field-error">
                                    {errors.propertyId}
                                </span>
                            )}

                            {leases.length === 1 && (
                                <span className="field-help">
                                    Your active property has been
                                    selected automatically.
                                </span>
                            )}
                        </div>

                        {/* Title */}
                        <div className="maintenance-form-group full-width">
                            <div className="label-row">
                                <label htmlFor="title">
                                    Issue Title
                                    <span className="required">
                                        *
                                    </span>
                                </label>

                                <span className="character-count">
                                    {formData.title.length}/150
                                </span>
                            </div>

                            <input
                                type="text"
                                id="title"
                                name="title"
                                value={formData.title}
                                onChange={handleChange}
                                placeholder="e.g. Bathroom tap is leaking"
                                maxLength={150}
                                disabled={submitting}
                                className={
                                    errors.title
                                        ? "input-error"
                                        : ""
                                }
                            />

                            {errors.title && (
                                <span className="field-error">
                                    {errors.title}
                                </span>
                            )}
                        </div>

                        {/* Description */}
                        <div className="maintenance-form-group full-width">
                            <div className="label-row">
                                <label htmlFor="description">
                                    Description
                                    <span className="required">
                                        *
                                    </span>
                                </label>

                                <span className="character-count">
                                    {formData.description.length}/1000
                                </span>
                            </div>

                            <textarea
                                id="description"
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Describe the problem in detail..."
                                rows={6}
                                maxLength={1000}
                                disabled={submitting}
                                className={
                                    errors.description
                                        ? "input-error"
                                        : ""
                                }
                            />

                            {errors.description && (
                                <span className="field-error">
                                    {errors.description}
                                </span>
                            )}
                        </div>

                        {/* Category */}
                        <div className="maintenance-form-group">
                            <label htmlFor="category">
                                Category
                                <span className="required">*</span>
                            </label>

                            <select
                                id="category"
                                name="category"
                                value={formData.category}
                                onChange={handleChange}
                                disabled={submitting}
                                className={
                                    errors.category
                                        ? "input-error"
                                        : ""
                                }
                            >
                                <option value="">
                                    Select category
                                </option>

                                {categories.map((category) => (
                                    <option
                                        key={category}
                                        value={category}
                                    >
                                        {category.replace(
                                            "_",
                                            " "
                                        )}
                                    </option>
                                ))}
                            </select>

                            {errors.category && (
                                <span className="field-error">
                                    {errors.category}
                                </span>
                            )}
                        </div>

                        {/* Priority */}
                        <div className="maintenance-form-group">
                            <label htmlFor="priority">
                                Priority
                                <span className="required">*</span>
                            </label>

                            <select
                                id="priority"
                                name="priority"
                                value={formData.priority}
                                onChange={handleChange}
                                disabled={submitting}
                                className={
                                    errors.priority
                                        ? "input-error"
                                        : ""
                                }
                            >
                                {priorities.map((priority) => (
                                    <option
                                        key={priority}
                                        value={priority}
                                    >
                                        {priority}
                                    </option>
                                ))}
                            </select>

                            {errors.priority && (
                                <span className="field-error">
                                    {errors.priority}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Information */}
                <div className="maintenance-info-card">
                    <div className="maintenance-info-icon">
                        i
                    </div>

                    <div>
                        <h3>What happens next?</h3>

                        <p>
                            Your request will be sent to the
                            property owner. They can review,
                            start, resolve, and close the
                            maintenance request.
                        </p>

                        <div className="maintenance-status-flow">
                            <span>OPEN</span>
                            <span>→</span>
                            <span>IN PROGRESS</span>
                            <span>→</span>
                            <span>RESOLVED</span>
                            <span>→</span>
                            <span>CLOSED</span>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="maintenance-form-actions">
                    <button
                        type="button"
                        className="maintenance-cancel-btn"
                        onClick={handleCancel}
                        disabled={submitting}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="maintenance-submit-btn"
                        disabled={submitting}
                    >
                        {submitting ? (
                            <>
                                <span className="button-spinner"></span>
                                Submitting...
                            </>
                        ) : (
                            "Submit Request"
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CreateMaintenance;