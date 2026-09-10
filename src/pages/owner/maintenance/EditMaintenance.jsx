import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    getMaintenanceById,
    updateMaintenance,
} from "../../../services/maintenanceService";

import "./EditMaintenance.css";

const EditMaintenance = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [maintenance, setMaintenance] = useState(null);

    const [formData, setFormData] = useState({
        title: "",
        description: "",
        category: "",
        priority: "",
        assignedTo: "",
        estimatedCost: "",
        actualCost: "",
        notes: "",
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [errors, setErrors] = useState({});

    useEffect(() => {
        loadMaintenance();
    }, [id]);

    const loadMaintenance = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getMaintenanceById(id);

            const data =
                response?.data?.data ||
                response?.data ||
                response;

            if (!data) {
                setError("Maintenance request not found.");
                return;
            }

            setMaintenance(data);

            setFormData({
                title: data.title || "",
                description: data.description || "",
                category: data.category || "",
                priority: data.priority || "",
                assignedTo: data.assignedTo || "",
                estimatedCost:
                    data.estimatedCost !== null &&
                    data.estimatedCost !== undefined
                        ? data.estimatedCost
                        : "",
                actualCost:
                    data.actualCost !== null &&
                    data.actualCost !== undefined
                        ? data.actualCost
                        : "",
                notes: data.notes || "",
            });
        } catch (err) {
            console.error("Failed to load maintenance:", err);

            setError(
                err?.response?.data?.message ||
                    "Failed to load maintenance request."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: "",
        }));

        setError("");
        setSuccess("");
    };

    const validateForm = () => {
        const newErrors = {};

        const title = formData.title.trim();
        const description = formData.description.trim();
        const assignedTo = formData.assignedTo.trim();
        const notes = formData.notes.trim();

        if (!title) {
            newErrors.title = "Title is required.";
        } else if (title.length > 150) {
            newErrors.title = "Title cannot exceed 150 characters.";
        }

        if (description.length > 1000) {
            newErrors.description =
                "Description cannot exceed 1000 characters.";
        }

        if (!formData.category) {
            newErrors.category = "Please select a category.";
        }

        if (!formData.priority) {
            newErrors.priority = "Please select a priority.";
        }

        if (assignedTo.length > 150) {
            newErrors.assignedTo =
                "Assigned To cannot exceed 150 characters.";
        }

        if (
            formData.estimatedCost !== "" &&
            Number(formData.estimatedCost) < 0
        ) {
            newErrors.estimatedCost =
                "Estimated cost cannot be negative.";
        }

        if (
            formData.actualCost !== "" &&
            Number(formData.actualCost) < 0
        ) {
            newErrors.actualCost =
                "Actual cost cannot be negative.";
        }

        if (notes.length > 1000) {
            newErrors.notes = "Notes cannot exceed 1000 characters.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!maintenance) {
            setError("Maintenance request could not be loaded.");
            return;
        }

        if (maintenance.status === "CLOSED") {
            setError(
                "Closed maintenance requests cannot be modified."
            );
            return;
        }

        if (!validateForm()) {
            return;
        }

        try {
            setSaving(true);

            const requestData = {
                title: formData.title.trim(),
                description: formData.description.trim(),
                category: formData.category,
                priority: formData.priority,
                assignedTo: formData.assignedTo.trim(),
                estimatedCost:
                    formData.estimatedCost === ""
                        ? null
                        : Number(formData.estimatedCost),
                actualCost:
                    formData.actualCost === ""
                        ? null
                        : Number(formData.actualCost),
                notes: formData.notes.trim(),
            };

            await updateMaintenance(id, requestData);

            setSuccess(
                "Maintenance request updated successfully."
            );

            setTimeout(() => {
                navigate(`/maintenance/${id}`);
            }, 700);
        } catch (err) {
            console.error("Failed to update maintenance:", err);

            const responseData = err?.response?.data;

            if (responseData?.errors) {
                setErrors(responseData.errors);
            }

            setError(
                responseData?.message ||
                    "Failed to update maintenance request."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        navigate(`/maintenance/${id}`);
    };

    const formatStatus = (status) => {
        if (!status) return "-";

        return status
            .replaceAll("_", " ")
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const getStatusClass = (status) => {
        switch (status) {
            case "OPEN":
                return "edit-status-open";

            case "IN_PROGRESS":
                return "edit-status-progress";

            case "RESOLVED":
                return "edit-status-resolved";

            case "CLOSED":
                return "edit-status-closed";

            default:
                return "";
        }
    };

    const formatDate = (date) => {
        if (!date) return "-";

        try {
            return new Date(date).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            });
        } catch {
            return date;
        }
    };

    if (loading) {
        return (
            <div className="edit-maintenance-page">
                <div className="edit-maintenance-loading">
                    <div className="edit-maintenance-spinner"></div>
                    <p>Loading maintenance request...</p>
                </div>
            </div>
        );
    }

    if (error && !maintenance) {
        return (
            <div className="edit-maintenance-page">
                <div className="edit-maintenance-error-page">
                    <div className="edit-error-icon">!</div>

                    <h2>Unable to Load Request</h2>

                    <p>{error}</p>

                    <button
                        type="button"
                        className="edit-back-btn"
                        onClick={() => navigate("/maintenance")}
                    >
                        Back to Maintenance
                    </button>
                </div>
            </div>
        );
    }

    if (!maintenance) {
        return (
            <div className="edit-maintenance-page">
                <div className="edit-maintenance-error-page">
                    <div className="edit-error-icon">!</div>

                    <h2>Maintenance Request Not Found</h2>

                    <p>
                        The maintenance request you're trying to
                        edit does not exist.
                    </p>

                    <button
                        type="button"
                        className="edit-back-btn"
                        onClick={() => navigate("/maintenance")}
                    >
                        Back to Maintenance
                    </button>
                </div>
            </div>
        );
    }

    const isClosed = maintenance.status === "CLOSED";

    return (
        <div className="edit-maintenance-page">

            {/* Header */}
            <div className="edit-maintenance-header">

                <button
                    type="button"
                    className="edit-maintenance-back"
                    onClick={handleCancel}
                >
                    ← Back to Request
                </button>

                <div>
                    <h1>Edit Maintenance Request</h1>
                    <p>
                        Update the details of this maintenance
                        request.
                    </p>
                </div>

            </div>

            {/* Success Message */}
            {success && (
                <div className="edit-success-message">
                    <span>✓</span>
                    {success}
                </div>
            )}

            {/* Error Message */}
            {error && (
                <div className="edit-error-message">
                    <span>!</span>
                    {error}
                </div>
            )}

            {/* Closed Warning */}
            {isClosed && (
                <div className="closed-warning">
                    <div className="closed-warning-icon">!</div>

                    <div>
                        <strong>
                            This request is closed
                        </strong>

                        <p>
                            Closed maintenance requests cannot
                            be modified.
                        </p>
                    </div>
                </div>
            )}

            <form
                className="edit-maintenance-form"
                onSubmit={handleSubmit}
            >

                {/* ================================
                    Request Summary
                ================================= */}

                <div className="edit-form-card">

                    <div className="edit-card-header">
                        <div>
                            <h2>Request Information</h2>
                            <p>
                                Basic information about this
                                maintenance request.
                            </p>
                        </div>
                    </div>

                    <div className="request-summary-grid">

                        <div className="summary-item">
                            <span>Request ID</span>
                            <strong>
                                #{maintenance.id}
                            </strong>
                        </div>

                        <div className="summary-item">
                            <span>Property</span>
                            <strong>
                                {maintenance.propertyName || "-"}
                            </strong>
                        </div>

                        <div className="summary-item">
                            <span>Tenant</span>
                            <strong>
                                {maintenance.tenantName || "-"}
                            </strong>
                        </div>

                        <div className="summary-item">
                            <span>Reported Date</span>
                            <strong>
                                {formatDate(
                                    maintenance.reportedDate
                                )}
                            </strong>
                        </div>

                        <div className="summary-item">
                            <span>Status</span>

                            <strong>
                                <span
                                    className={`edit-status-badge ${getStatusClass(
                                        maintenance.status
                                    )}`}
                                >
                                    {formatStatus(
                                        maintenance.status
                                    )}
                                </span>
                            </strong>
                        </div>

                    </div>

                </div>

                {/* ================================
                    Editable Details
                ================================= */}

                <div className="edit-form-card">

                    <div className="edit-card-header">
                        <div>
                            <h2>Maintenance Details</h2>
                            <p>
                                Update the request information.
                            </p>
                        </div>
                    </div>

                    <div className="form-grid">

                        {/* Title */}
                        <div className="form-group full-width">

                            <label htmlFor="title">
                                Title
                                <span className="required">*</span>
                            </label>

                            <input
                                id="title"
                                name="title"
                                type="text"
                                value={formData.title}
                                onChange={handleChange}
                                placeholder="Enter maintenance title"
                                maxLength={150}
                                disabled={isClosed || saving}
                                className={
                                    errors.title
                                        ? "input-error"
                                        : ""
                                }
                            />

                            <div className="input-footer">

                                {errors.title ? (
                                    <span className="field-error">
                                        {errors.title}
                                    </span>
                                ) : (
                                    <span></span>
                                )}

                                <span className="character-count">
                                    {formData.title.length}/150
                                </span>

                            </div>

                        </div>

                        {/* Description */}
                        <div className="form-group full-width">

                            <label htmlFor="description">
                                Description
                            </label>

                            <textarea
                                id="description"
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Describe the maintenance issue..."
                                rows="5"
                                maxLength={1000}
                                disabled={isClosed || saving}
                                className={
                                    errors.description
                                        ? "input-error"
                                        : ""
                                }
                            />

                            <div className="input-footer">

                                {errors.description ? (
                                    <span className="field-error">
                                        {errors.description}
                                    </span>
                                ) : (
                                    <span></span>
                                )}

                                <span className="character-count">
                                    {formData.description.length}/1000
                                </span>

                            </div>

                        </div>

                        {/* Category */}
                        <div className="form-group">

                            <label htmlFor="category">
                                Category
                                <span className="required">*</span>
                            </label>

                            <select
                                id="category"
                                name="category"
                                value={formData.category}
                                onChange={handleChange}
                                disabled={isClosed || saving}
                                className={
                                    errors.category
                                        ? "input-error"
                                        : ""
                                }
                            >
                                <option value="">
                                    Select category
                                </option>

                                <option value="PLUMBING">
                                    Plumbing
                                </option>

                                <option value="ELECTRICAL">
                                    Electrical
                                </option>

                                <option value="CARPENTRY">
                                    Carpentry
                                </option>

                                <option value="APPLIANCE">
                                    Appliance
                                </option>

                                <option value="HVAC">
                                    HVAC
                                </option>

                                <option value="CLEANING">
                                    Cleaning
                                </option>

                                <option value="STRUCTURAL">
                                    Structural
                                </option>

                                <option value="OTHER">
                                    Other
                                </option>

                            </select>

                            {errors.category && (
                                <span className="field-error">
                                    {errors.category}
                                </span>
                            )}

                        </div>

                        {/* Priority */}
                        <div className="form-group">

                            <label htmlFor="priority">
                                Priority
                                <span className="required">*</span>
                            </label>

                            <select
                                id="priority"
                                name="priority"
                                value={formData.priority}
                                onChange={handleChange}
                                disabled={isClosed || saving}
                                className={
                                    errors.priority
                                        ? "input-error"
                                        : ""
                                }
                            >
                                <option value="">
                                    Select priority
                                </option>

                                <option value="LOW">
                                    Low
                                </option>

                                <option value="MEDIUM">
                                    Medium
                                </option>

                                <option value="HIGH">
                                    High
                                </option>

                                <option value="URGENT">
                                    Urgent
                                </option>

                            </select>

                            {errors.priority && (
                                <span className="field-error">
                                    {errors.priority}
                                </span>
                            )}

                        </div>

                        {/* Assigned To */}
                        <div className="form-group">

                            <label htmlFor="assignedTo">
                                Assigned To
                            </label>

                            <input
                                id="assignedTo"
                                name="assignedTo"
                                type="text"
                                value={formData.assignedTo}
                                onChange={handleChange}
                                placeholder="Enter assigned person/vendor"
                                maxLength={150}
                                disabled={isClosed || saving}
                                className={
                                    errors.assignedTo
                                        ? "input-error"
                                        : ""
                                }
                            />

                            {errors.assignedTo && (
                                <span className="field-error">
                                    {errors.assignedTo}
                                </span>
                            )}

                        </div>

                    </div>

                </div>

                {/* ================================
                    Cost Information
                ================================= */}

                <div className="edit-form-card">

                    <div className="edit-card-header">
                        <div>
                            <h2>Cost Information</h2>
                            <p>
                                Track estimated and actual
                                maintenance costs.
                            </p>
                        </div>
                    </div>

                    <div className="form-grid">

                        {/* Estimated Cost */}
                        <div className="form-group">

                            <label htmlFor="estimatedCost">
                                Estimated Cost
                            </label>

                            <div className="currency-input">

                                <span>₹</span>

                                <input
                                    id="estimatedCost"
                                    name="estimatedCost"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={
                                        formData.estimatedCost
                                    }
                                    onChange={handleChange}
                                    placeholder="0.00"
                                    disabled={isClosed || saving}
                                    className={
                                        errors.estimatedCost
                                            ? "input-error"
                                            : ""
                                    }
                                />

                            </div>

                            {errors.estimatedCost && (
                                <span className="field-error">
                                    {errors.estimatedCost}
                                </span>
                            )}

                        </div>

                        {/* Actual Cost */}
                        <div className="form-group">

                            <label htmlFor="actualCost">
                                Actual Cost
                            </label>

                            <div className="currency-input">

                                <span>₹</span>

                                <input
                                    id="actualCost"
                                    name="actualCost"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={
                                        formData.actualCost
                                    }
                                    onChange={handleChange}
                                    placeholder="0.00"
                                    disabled={isClosed || saving}
                                    className={
                                        errors.actualCost
                                            ? "input-error"
                                            : ""
                                    }
                                />

                            </div>

                            {errors.actualCost && (
                                <span className="field-error">
                                    {errors.actualCost}
                                </span>
                            )}

                        </div>

                    </div>

                </div>

                {/* ================================
                    Notes
                ================================= */}

                <div className="edit-form-card">

                    <div className="edit-card-header">
                        <div>
                            <h2>Additional Notes</h2>
                            <p>
                                Add any additional information
                                related to this request.
                            </p>
                        </div>
                    </div>

                    <div className="form-group">

                        <label htmlFor="notes">
                            Notes
                        </label>

                        <textarea
                            id="notes"
                            name="notes"
                            value={formData.notes}
                            onChange={handleChange}
                            placeholder="Enter additional notes..."
                            rows="5"
                            maxLength={1000}
                            disabled={isClosed || saving}
                            className={
                                errors.notes
                                    ? "input-error"
                                    : ""
                            }
                        />

                        <div className="input-footer">

                            {errors.notes ? (
                                <span className="field-error">
                                    {errors.notes}
                                </span>
                            ) : (
                                <span></span>
                            )}

                            <span className="character-count">
                                {formData.notes.length}/1000
                            </span>

                        </div>

                    </div>

                </div>

                {/* ================================
                    Actions
                ================================= */}

                <div className="edit-form-actions">

                    <button
                        type="button"
                        className="cancel-edit-btn"
                        onClick={handleCancel}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    {!isClosed && (
                        <button
                            type="submit"
                            className="save-maintenance-btn"
                            disabled={saving}
                        >
                            {saving ? (
                                <>
                                    <span className="button-spinner"></span>
                                    Saving...
                                </>
                            ) : (
                                "Save Changes"
                            )}
                        </button>
                    )}

                </div>

            </form>

        </div>
    );
};

export default EditMaintenance;