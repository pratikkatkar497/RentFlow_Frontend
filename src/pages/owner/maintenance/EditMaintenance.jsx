
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getMaintenanceById,
    updateMaintenance,
} from "../../../services/maintenanceService";
import "./EditMaintenance.css";

const INITIAL_FORM = {
    title: "",
    description: "",
    category: "",
    priority: "",
    assignedTo: "",
    estimatedCost: "",
    actualCost: "",
    notes: "",
};

const unwrapResponse = (response) =>
    response?.data?.data ?? response?.data ?? response;

const formatStatus = (status) =>
    status
        ? status.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase())
        : "—";

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return String(value);

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getErrorMessage = (err, fallback) => {
    if (err?.response?.status === 401) {
        return "Your session has expired. Please log in again.";
    }

    if (err?.response?.status === 403) {
        return "You do not have permission to update this request.";
    }

    return err?.response?.data?.message || fallback;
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

const toFormData = (data) => ({
    title: data.title || "",
    description: data.description || "",
    category: data.category || "",
    priority: data.priority || "",
    assignedTo: data.assignedTo || "",
    estimatedCost:
        data.estimatedCost !== null && data.estimatedCost !== undefined
            ? String(data.estimatedCost)
            : "",
    actualCost:
        data.actualCost !== null && data.actualCost !== undefined
            ? String(data.actualCost)
            : "",
    notes: data.notes || "",
});

const EditMaintenance = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [maintenance, setMaintenance] = useState(null);
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [errors, setErrors] = useState({});

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);
    const saveLockRef = useRef(false);

    const loadMaintenance = useCallback(async () => {
        const requestId = ++requestIdRef.current;

        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const response = await getMaintenanceById(id);
            const data = unwrapResponse(response);

            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            if (!data || typeof data !== "object" || Array.isArray(data)) {
                setMaintenance(null);
                setError("Maintenance request not found.");
                return;
            }

            setMaintenance(data);
            setFormData(toFormData(data));
            setErrors({});
        } catch (err) {
            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            console.error("Failed to load maintenance:", err);
            setError(
                getErrorMessage(
                    err,
                    "Failed to load maintenance request. Please try again."
                )
            );
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, [id]);

    useEffect(() => {
        mountedRef.current = true;
        loadMaintenance();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [loadMaintenance]);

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
        const nextErrors = {};
        const title = formData.title.trim();
        const description = formData.description.trim();
        const assignedTo = formData.assignedTo.trim();
        const notes = formData.notes.trim();

        if (!title) {
            nextErrors.title = "Title is required.";
        } else if (title.length > 150) {
            nextErrors.title = "Title cannot exceed 150 characters.";
        }

        if (description.length > 1000) {
            nextErrors.description = "Description cannot exceed 1000 characters.";
        }

        if (!formData.category) {
            nextErrors.category = "Please select a category.";
        }

        if (!formData.priority) {
            nextErrors.priority = "Please select a priority.";
        }

        if (assignedTo.length > 150) {
            nextErrors.assignedTo = "Assigned To cannot exceed 150 characters.";
        }

        ["estimatedCost", "actualCost"].forEach((field) => {
            const value = formData[field];

            if (value !== "") {
                const numericValue = Number(value);

                if (!Number.isFinite(numericValue) || numericValue < 0) {
                    nextErrors[field] = "Enter a valid non-negative amount.";
                }
            }
        });

        if (notes.length > 1000) {
            nextErrors.notes = "Notes cannot exceed 1000 characters.";
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saveLockRef.current || saving) return;

        setError("");
        setSuccess("");

        if (!maintenance) {
            setError("Maintenance request could not be loaded.");
            return;
        }

        if (maintenance.status === "CLOSED") {
            setError("Closed maintenance requests cannot be modified.");
            return;
        }

        if (!validateForm()) return;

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

        saveLockRef.current = true;
        setSaving(true);

        try {
            await updateMaintenance(id, requestData);

            if (!mountedRef.current) return;

            setSuccess("Maintenance request updated successfully.");

            // Return to the details page after a successful save.
            navigate(`/maintenance/${id}`, {
                state: { message: "Maintenance request updated successfully." },
            });
        } catch (err) {
            console.error("Failed to update maintenance:", err);

            if (!mountedRef.current) return;

            const responseData = err?.response?.data;

            if (responseData?.errors && typeof responseData.errors === "object") {
                setErrors((previous) => ({
                    ...previous,
                    ...responseData.errors,
                }));
            }

            setError(
                getErrorMessage(
                    err,
                    "Failed to update maintenance request. Please try again."
                )
            );
        } finally {
            saveLockRef.current = false;

            if (mountedRef.current) {
                setSaving(false);
            }
        }
    };

    const handleCancel = () => {
        if (!saving) {
            navigate(`/maintenance/${id}`);
        }
    };

    if (loading) {
        return (
            <main className="edit-maintenance-page">
                <section className="edit-maintenance-loading" aria-live="polite">
                    <span className="edit-maintenance-spinner" />
                    <strong>Loading maintenance request</strong>
                    <p>Please wait while we fetch the latest details.</p>
                </section>
            </main>
        );
    }

    if (!maintenance) {
        return (
            <main className="edit-maintenance-page">
                <section className="edit-maintenance-error-page">
                    <div className="edit-error-icon" aria-hidden="true">!</div>
                    <h2>Unable to Load Request</h2>
                    <p>{error || "The maintenance request could not be found."}</p>

                    <div className="edit-error-actions">
                        <button
                            type="button"
                            className="edit-back-btn"
                            onClick={() => navigate("/maintenance")}
                        >
                            Back to Maintenance
                        </button>

                        <button
                            type="button"
                            className="edit-retry-btn"
                            onClick={loadMaintenance}
                        >
                            Try Again
                        </button>
                    </div>
                </section>
            </main>
        );
    }

    const isClosed = maintenance.status === "CLOSED";

    return (
        <main className="edit-maintenance-page">
            <header className="edit-maintenance-header">
                <button
                    type="button"
                    className="edit-maintenance-back"
                    onClick={handleCancel}
                    disabled={saving}
                >
                    <span aria-hidden="true">←</span>
                    Back to Request
                </button>

                <div className="edit-maintenance-heading">
                    <div>
                        <span className="edit-maintenance-eyebrow">
                            MAINTENANCE MANAGEMENT
                        </span>
                        <h1>Edit Maintenance Request</h1>
                        <p>Update request details, assignment, and expense information.</p>
                    </div>

                    <span className="edit-request-reference">
                        Request #{maintenance.id}
                    </span>
                </div>
            </header>

            {success && (
                <div className="edit-success-message" role="status">
                    <span aria-hidden="true">✓</span>
                    {success}
                </div>
            )}

            {error && (
                <div className="edit-error-message" role="alert">
                    <span aria-hidden="true">!</span>
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={() => setError("")}
                        aria-label="Dismiss error"
                    >
                        ×
                    </button>
                </div>
            )}

            {isClosed && (
                <section className="closed-warning" role="status">
                    <span className="closed-warning-icon" aria-hidden="true">!</span>
                    <div>
                        <strong>This request is closed</strong>
                        <p>Closed maintenance requests cannot be modified.</p>
                    </div>
                </section>
            )}

            <form className="edit-maintenance-form" onSubmit={handleSubmit} noValidate>
                <section className="edit-form-card">
                    <header className="edit-card-header">
                        <div>
                            <span className="edit-card-eyebrow">REQUEST OVERVIEW</span>
                            <h2>Request Information</h2>
                            <p>Review the property, tenant, and current request status.</p>
                        </div>
                    </header>

                    <div className="request-summary-grid">
                        <div className="summary-item">
                            <span>Request ID</span>
                            <strong>#{maintenance.id}</strong>
                        </div>

                        <div className="summary-item">
                            <span>Property</span>
                            <strong>{maintenance.propertyName || "—"}</strong>
                        </div>

                        <div className="summary-item">
                            <span>Tenant</span>
                            <strong>{maintenance.tenantName || "—"}</strong>
                        </div>

                        <div className="summary-item">
                            <span>Reported Date</span>
                            <strong>{formatDate(maintenance.reportedDate)}</strong>
                        </div>

                        <div className="summary-item">
                            <span>Current Status</span>
                            <strong>
                                <span className={`edit-status-badge ${getStatusClass(maintenance.status)}`}>
                                    {formatStatus(maintenance.status)}
                                </span>
                            </strong>
                        </div>
                    </div>
                </section>

                <section className="edit-form-card">
                    <header className="edit-card-header">
                        <div>
                            <span className="edit-card-eyebrow">REQUEST DETAILS</span>
                            <h2>Maintenance Details</h2>
                            <p>Keep the issue description and work assignment up to date.</p>
                        </div>
                    </header>

                    <div className="form-grid">
                        <div className="form-group full-width">
                            <label htmlFor="title">
                                Title <span className="required">*</span>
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
                                aria-invalid={Boolean(errors.title)}
                                aria-describedby={errors.title ? "title-error" : undefined}
                                className={errors.title ? "input-error" : ""}
                            />
                            <div className="input-footer">
                                {errors.title ? (
                                    <span id="title-error" className="field-error">
                                        {errors.title}
                                    </span>
                                ) : <span />}
                                <span className="character-count">
                                    {formData.title.length}/150
                                </span>
                            </div>
                        </div>

                        <div className="form-group full-width">
                            <label htmlFor="description">Description</label>
                            <textarea
                                id="description"
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Describe the maintenance issue..."
                                rows={5}
                                maxLength={1000}
                                disabled={isClosed || saving}
                                aria-invalid={Boolean(errors.description)}
                                className={errors.description ? "input-error" : ""}
                            />
                            <div className="input-footer">
                                {errors.description ? (
                                    <span className="field-error">{errors.description}</span>
                                ) : <span />}
                                <span className="character-count">
                                    {formData.description.length}/1000
                                </span>
                            </div>
                        </div>

                        <div className="form-group">
                            <label htmlFor="category">
                                Category <span className="required">*</span>
                            </label>
                            <select
                                id="category"
                                name="category"
                                value={formData.category}
                                onChange={handleChange}
                                disabled={isClosed || saving}
                                aria-invalid={Boolean(errors.category)}
                                className={errors.category ? "input-error" : ""}
                            >
                                <option value="">Select category</option>
                                <option value="PLUMBING">Plumbing</option>
                                <option value="ELECTRICAL">Electrical</option>
                                <option value="CARPENTRY">Carpentry</option>
                                <option value="APPLIANCE">Appliance</option>
                                <option value="HVAC">HVAC</option>
                                <option value="CLEANING">Cleaning</option>
                                <option value="STRUCTURAL">Structural</option>
                                <option value="OTHER">Other</option>
                            </select>
                            {errors.category && (
                                <span className="field-error">{errors.category}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="priority">
                                Priority <span className="required">*</span>
                            </label>
                            <select
                                id="priority"
                                name="priority"
                                value={formData.priority}
                                onChange={handleChange}
                                disabled={isClosed || saving}
                                aria-invalid={Boolean(errors.priority)}
                                className={errors.priority ? "input-error" : ""}
                            >
                                <option value="">Select priority</option>
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HIGH">High</option>
                                <option value="URGENT">Urgent</option>
                            </select>
                            {errors.priority && (
                                <span className="field-error">{errors.priority}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="assignedTo">Assigned To</label>
                            <input
                                id="assignedTo"
                                name="assignedTo"
                                type="text"
                                value={formData.assignedTo}
                                onChange={handleChange}
                                placeholder="Enter assigned person/vendor"
                                maxLength={150}
                                disabled={isClosed || saving}
                                aria-invalid={Boolean(errors.assignedTo)}
                                className={errors.assignedTo ? "input-error" : ""}
                            />
                            {errors.assignedTo && (
                                <span className="field-error">{errors.assignedTo}</span>
                            )}
                        </div>
                    </div>
                </section>

                <section className="edit-form-card">
                    <header className="edit-card-header">
                        <div>
                            <span className="edit-card-eyebrow">EXPENSE TRACKING</span>
                            <h2>Cost Information</h2>
                            <p>Record the expected and final maintenance expenses.</p>
                        </div>
                    </header>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="estimatedCost">Estimated Cost</label>
                            <div className="currency-input">
                                <span aria-hidden="true">₹</span>
                                <input
                                    id="estimatedCost"
                                    name="estimatedCost"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formData.estimatedCost}
                                    onChange={handleChange}
                                    placeholder="0.00"
                                    disabled={isClosed || saving}
                                    aria-invalid={Boolean(errors.estimatedCost)}
                                    className={errors.estimatedCost ? "input-error" : ""}
                                />
                            </div>
                            {errors.estimatedCost && (
                                <span className="field-error">{errors.estimatedCost}</span>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="actualCost">Actual Cost</label>
                            <div className="currency-input">
                                <span aria-hidden="true">₹</span>
                                <input
                                    id="actualCost"
                                    name="actualCost"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formData.actualCost}
                                    onChange={handleChange}
                                    placeholder="0.00"
                                    disabled={isClosed || saving}
                                    aria-invalid={Boolean(errors.actualCost)}
                                    className={errors.actualCost ? "input-error" : ""}
                                />
                            </div>
                            {errors.actualCost && (
                                <span className="field-error">{errors.actualCost}</span>
                            )}
                        </div>
                    </div>
                </section>

                <section className="edit-form-card">
                    <header className="edit-card-header">
                        <div>
                            <span className="edit-card-eyebrow">ADDITIONAL INFORMATION</span>
                            <h2>Notes</h2>
                            <p>Add relevant updates or information for this request.</p>
                        </div>
                    </header>

                    <div className="form-grid">
                        <div className="form-group full-width">
                            <label htmlFor="notes">Additional Notes</label>
                            <textarea
                                id="notes"
                                name="notes"
                                value={formData.notes}
                                onChange={handleChange}
                                placeholder="Enter additional notes..."
                                rows={5}
                                maxLength={1000}
                                disabled={isClosed || saving}
                                aria-invalid={Boolean(errors.notes)}
                                className={errors.notes ? "input-error" : ""}
                            />
                            <div className="input-footer">
                                {errors.notes ? (
                                    <span className="field-error">{errors.notes}</span>
                                ) : <span />}
                                <span className="character-count">
                                    {formData.notes.length}/1000
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                <footer className="edit-form-actions">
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
                                    <span className="button-spinner" />
                                    Saving Changes...
                                </>
                            ) : (
                                "Save Changes"
                            )}
                        </button>
                    )}
                </footer>
            </form>
        </main>
    );
};

export default EditMaintenance;
