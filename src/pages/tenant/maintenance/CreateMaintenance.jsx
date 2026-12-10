
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    ArrowLeft,
    Building2,
    CheckCircle2,
    ClipboardList,
    Info,
    LoaderCircle,
    Send,
    Wrench,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { createMaintenance } from "../../../services/maintenanceService";
import { getMyLeases } from "../../../services/leaseService";

import "./CreateMaintenance.css";

const CATEGORIES = [
    { value: "PLUMBING", label: "Plumbing" },
    { value: "ELECTRICAL", label: "Electrical" },
    { value: "CARPENTRY", label: "Carpentry" },
    { value: "APPLIANCE", label: "Appliance" },
    { value: "HVAC", label: "HVAC" },
    { value: "CLEANING", label: "Cleaning" },
    { value: "STRUCTURAL", label: "Structural" },
    { value: "OTHER", label: "Other" },
];

const PRIORITIES = [
    {
        value: "LOW",
        label: "Low",
        description: "Minor issue with no immediate impact.",
    },
    {
        value: "MEDIUM",
        label: "Medium",
        description: "Needs attention but is not urgent.",
    },
    {
        value: "HIGH",
        label: "High",
        description: "Significant issue affecting daily use.",
    },
    {
        value: "URGENT",
        label: "Urgent",
        description: "Requires immediate attention.",
    },
];

const INITIAL_FORM = {
    propertyId: "",
    title: "",
    description: "",
    category: "",
    priority: "MEDIUM",
};

const unwrapResponse = (response) => {
    if (!response) return null;

    if (response.success === false) {
        throw new Error(response.message || "Unable to load your active leases.");
    }

    let data = response.data ?? response;

    if (data?.success === false) {
        throw new Error(data.message || "Unable to load your active leases.");
    }

    if (data?.data !== undefined) {
        data = data.data;
    }

    return data;
};

const getActiveProperties = (response) => {
    const data = unwrapResponse(response);

    let leaseList = [];

    if (Array.isArray(data)) {
        leaseList = data;
    } else if (Array.isArray(data?.content)) {
        leaseList = data.content;
    } else if (Array.isArray(data?.items)) {
        leaseList = data.items;
    }

    const activeLeases = leaseList.filter(
        (lease) =>
            String(lease?.status || "").toUpperCase() === "ACTIVE" &&
            lease?.propertyId !== null &&
            lease?.propertyId !== undefined
    );

    // One property can have more than one active lease record.
    // The form selects a property, so avoid duplicate property options.
    const propertiesById = new Map();

    activeLeases.forEach((lease) => {
        const propertyId = String(lease.propertyId);

        if (!propertiesById.has(propertyId)) {
            propertiesById.set(propertyId, {
                propertyId,
                propertyName:
                    lease.propertyName || `Property #${lease.propertyId}`,
            });
        }
    });

    return Array.from(propertiesById.values());
};

const CreateMaintenance = () => {
    const navigate = useNavigate();

    const [properties, setProperties] = useState([]);
    const [loadingLeases, setLoadingLeases] = useState(true);
    const [leaseError, setLeaseError] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState(INITIAL_FORM);
    const [errors, setErrors] = useState({});

    const mountedRef = useRef(false);
    const leaseRequestIdRef = useRef(0);
    const submitLockRef = useRef(false);
    const redirectTimerRef = useRef(null);

    const loadMyProperties = useCallback(async () => {
        const requestId = ++leaseRequestIdRef.current;

        setLoadingLeases(true);
        setLeaseError("");

        try {
            const response = await getMyLeases();
            const activeProperties = getActiveProperties(response);

            if (!mountedRef.current || requestId !== leaseRequestIdRef.current) {
                return;
            }

            setProperties(activeProperties);

            setFormData((previous) => ({
                ...previous,
                propertyId:
                    activeProperties.length === 1
                        ? activeProperties[0].propertyId
                        : activeProperties.some(
                              (property) =>
                                  property.propertyId === previous.propertyId
                          )
                          ? previous.propertyId
                          : "",
            }));
        } catch (err) {
            if (!mountedRef.current || requestId !== leaseRequestIdRef.current) {
                return;
            }

            setLeaseError(
                err?.response?.data?.message ||
                    err?.message ||
                    "Unable to load your active properties. Please try again."
            );
            setProperties([]);
        } finally {
            if (mountedRef.current && requestId === leaseRequestIdRef.current) {
                setLoadingLeases(false);
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        loadMyProperties();

        return () => {
            mountedRef.current = false;
            leaseRequestIdRef.current += 1;

            if (redirectTimerRef.current) {
                clearTimeout(redirectTimerRef.current);
            }
        };
    }, [loadMyProperties]);

    const selectedProperty = useMemo(
        () =>
            properties.find(
                (property) => property.propertyId === formData.propertyId
            ),
        [properties, formData.propertyId]
    );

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
    };

    const validate = () => {
        const nextErrors = {};

        if (!formData.propertyId) {
            nextErrors.propertyId = "Please select a property.";
        }

        const title = formData.title.trim();

        if (!title) {
            nextErrors.title = "Please enter a title for the issue.";
        } else if (title.length > 150) {
            nextErrors.title = "Title must not exceed 150 characters.";
        }

        const description = formData.description.trim();

        if (!description) {
            nextErrors.description = "Please describe the maintenance issue.";
        } else if (description.length > 1000) {
            nextErrors.description =
                "Description must not exceed 1000 characters.";
        }

        if (!formData.category) {
            nextErrors.category = "Please select a category.";
        }

        if (!formData.priority) {
            nextErrors.priority = "Please select a priority.";
        }

        setErrors(nextErrors);

        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submitLockRef.current || success) return;

        if (!validate()) return;

        submitLockRef.current = true;
        setSubmitting(true);
        setError("");

        try {
            // Keep the existing CreateMaintenanceRequestDTO payload unchanged.
            const requestData = {
                propertyId: Number(formData.propertyId),
                title: formData.title.trim(),
                description: formData.description.trim(),
                category: formData.category,
                priority: formData.priority,
            };

            await createMaintenance(requestData);

            if (!mountedRef.current) return;

            setSuccess(true);

            redirectTimerRef.current = setTimeout(() => {
                if (mountedRef.current) {
                    navigate("/tenant/maintenance", { replace: true });
                }
            }, 1400);
        } catch (err) {
            if (!mountedRef.current) return;

            setError(
                err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    err?.message ||
                    "Unable to submit your maintenance request. Please try again."
            );
        } finally {
            if (mountedRef.current) {
                setSubmitting(false);
            }
            submitLockRef.current = false;
        }
    };

    const handleCancel = () => {
        if (!submitting) {
            navigate("/tenant/maintenance");
        }
    };

    if (loadingLeases) {
        return (
            <main className="maintenance-create-page">
                <div className="maintenance-create-loading">
                    <div className="maintenance-loading-icon">
                        <LoaderCircle size={27} />
                    </div>
                    <h2>Loading your properties</h2>
                    <p>
                        Please wait while we find your active rental properties.
                    </p>
                    <div className="maintenance-loading-line" />
                </div>
            </main>
        );
    }

    if (leaseError) {
        return (
            <main className="maintenance-create-page">
                <div className="maintenance-create-header">
                    <div>
                        <span className="maintenance-breadcrumb">
                            Maintenance / New Request
                        </span>
                        <h1>Create Maintenance Request</h1>
                        <p>Report an issue with your rented property.</p>
                    </div>
                </div>

                <section className="maintenance-state-card">
                    <div className="maintenance-state-icon error">
                        <AlertCircle size={27} />
                    </div>
                    <h2>Unable to load your properties</h2>
                    <p>{leaseError}</p>
                    <div className="maintenance-state-actions">
                        <button
                            type="button"
                            className="maintenance-submit-btn"
                            onClick={loadMyProperties}
                        >
                            <LoaderCircle size={16} />
                            Try Again
                        </button>
                        <button
                            type="button"
                            className="maintenance-secondary-btn"
                            onClick={handleCancel}
                        >
                            Back to Maintenance
                        </button>
                    </div>
                </section>
            </main>
        );
    }

    if (properties.length === 0) {
        return (
            <main className="maintenance-create-page">
                <div className="maintenance-create-header">
                    <div>
                        <span className="maintenance-breadcrumb">
                            Maintenance / New Request
                        </span>
                        <h1>Create Maintenance Request</h1>
                        <p>Report an issue with your rented property.</p>
                    </div>
                </div>

                <section className="maintenance-state-card">
                    <div className="maintenance-state-icon warning">
                        <Building2 size={27} />
                    </div>
                    <h2>No Active Property Found</h2>
                    <p>
                        You need an active lease before you can submit a
                        maintenance request. Once your lease is active, your
                        property will appear here.
                    </p>
                    <button
                        type="button"
                        className="maintenance-secondary-btn"
                        onClick={handleCancel}
                    >
                        <ArrowLeft size={16} />
                        Back to Maintenance
                    </button>
                </section>
            </main>
        );
    }

    return (
        <main className="maintenance-create-page">
            <header className="maintenance-create-header">
                <div className="maintenance-create-heading">
                    <span className="maintenance-breadcrumb">
                        Maintenance <span>/</span> New Request
                    </span>
                    <h1>Create Maintenance Request</h1>
                    <p>
                        Tell your property owner what needs attention. Include
                        enough detail to help them understand the issue.
                    </p>
                </div>

                <button
                    type="button"
                    className="maintenance-secondary-btn"
                    onClick={handleCancel}
                    disabled={submitting}
                >
                    <ArrowLeft size={16} />
                    Back to Requests
                </button>
            </header>

            {error && (
                <div className="maintenance-alert maintenance-alert-error" role="alert">
                    <AlertCircle size={19} />
                    <div>
                        <strong>Unable to submit request</strong>
                        <p>{error}</p>
                    </div>
                </div>
            )}

            {success && (
                <div className="maintenance-alert maintenance-alert-success" role="status">
                    <CheckCircle2 size={20} />
                    <div>
                        <strong>Request submitted successfully</strong>
                        <p>
                            Your maintenance request has been sent to the
                            property owner. Redirecting to your requests...
                        </p>
                    </div>
                </div>
            )}

            <form
                className="maintenance-create-form"
                onSubmit={handleSubmit}
                noValidate
            >
                <section className="maintenance-form-card">
                    <div className="maintenance-form-card-header">
                        <div className="maintenance-form-header-icon">
                            <ClipboardList size={20} />
                        </div>
                        <div>
                            <h2>Request Details</h2>
                            <p>
                                Complete the information below to submit your
                                maintenance request.
                            </p>
                        </div>
                    </div>

                    <div className="maintenance-form-body">
                        <div className="maintenance-form-group full-width">
                            <div className="maintenance-label-row">
                                <label htmlFor="propertyId">
                                    Property <span className="required">*</span>
                                </label>
                            </div>

                            <div className="maintenance-input-with-icon">
                                <Building2 size={17} />
                                <select
                                    id="propertyId"
                                    name="propertyId"
                                    value={formData.propertyId}
                                    onChange={handleChange}
                                    disabled={submitting || properties.length === 1}
                                    aria-invalid={Boolean(errors.propertyId)}
                                    aria-describedby={
                                        errors.propertyId ? "propertyId-error" : undefined
                                    }
                                    className={errors.propertyId ? "input-error" : ""}
                                >
                                    <option value="">Select your property</option>
                                    {properties.map((property) => (
                                        <option
                                            key={property.propertyId}
                                            value={property.propertyId}
                                        >
                                            {property.propertyName}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {errors.propertyId && (
                                <span className="field-error" id="propertyId-error">
                                    {errors.propertyId}
                                </span>
                            )}

                            {properties.length === 1 && (
                                <span className="field-help">
                                    Your active property has been selected
                                    automatically.
                                </span>
                            )}

                            {selectedProperty && (
                                <span className="maintenance-selected-property">
                                    <CheckCircle2 size={14} />
                                    Request will be submitted for{" "}
                                    <strong>{selectedProperty.propertyName}</strong>
                                </span>
                            )}
                        </div>

                        <div className="maintenance-form-group full-width">
                            <div className="maintenance-label-row">
                                <label htmlFor="title">
                                    Issue Title <span className="required">*</span>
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
                                disabled={submitting || success}
                                aria-invalid={Boolean(errors.title)}
                                aria-describedby={errors.title ? "title-error" : undefined}
                                className={errors.title ? "input-error" : ""}
                            />

                            {errors.title && (
                                <span className="field-error" id="title-error">
                                    {errors.title}
                                </span>
                            )}
                        </div>

                        <div className="maintenance-form-group full-width">
                            <div className="maintenance-label-row">
                                <label htmlFor="description">
                                    Description <span className="required">*</span>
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
                                placeholder="Describe the issue, where it is located, when it started, and any other useful details..."
                                rows={6}
                                maxLength={1000}
                                disabled={submitting || success}
                                aria-invalid={Boolean(errors.description)}
                                aria-describedby={
                                    errors.description ? "description-error" : undefined
                                }
                                className={errors.description ? "input-error" : ""}
                            />

                            {errors.description && (
                                <span className="field-error" id="description-error">
                                    {errors.description}
                                </span>
                            )}
                            <span className="field-help">
                                Clear details help the property owner understand
                                and assess the issue.
                            </span>
                        </div>

                        <div className="maintenance-form-group">
                            <div className="maintenance-label-row">
                                <label htmlFor="category">
                                    Category <span className="required">*</span>
                                </label>
                            </div>

                            <select
                                id="category"
                                name="category"
                                value={formData.category}
                                onChange={handleChange}
                                disabled={submitting || success}
                                aria-invalid={Boolean(errors.category)}
                                aria-describedby={
                                    errors.category ? "category-error" : undefined
                                }
                                className={errors.category ? "input-error" : ""}
                            >
                                <option value="">Select category</option>
                                {CATEGORIES.map((category) => (
                                    <option key={category.value} value={category.value}>
                                        {category.label}
                                    </option>
                                ))}
                            </select>

                            {errors.category && (
                                <span className="field-error" id="category-error">
                                    {errors.category}
                                </span>
                            )}
                        </div>

                        <div className="maintenance-form-group">
                            <div className="maintenance-label-row">
                                <label htmlFor="priority">
                                    Priority <span className="required">*</span>
                                </label>
                            </div>

                            <select
                                id="priority"
                                name="priority"
                                value={formData.priority}
                                onChange={handleChange}
                                disabled={submitting || success}
                                aria-invalid={Boolean(errors.priority)}
                                aria-describedby={
                                    errors.priority ? "priority-error" : undefined
                                }
                                className={errors.priority ? "input-error" : ""}
                            >
                                {PRIORITIES.map((priority) => (
                                    <option key={priority.value} value={priority.value}>
                                        {priority.label}
                                    </option>
                                ))}
                            </select>

                            {errors.priority && (
                                <span className="field-error" id="priority-error">
                                    {errors.priority}
                                </span>
                            )}

                            <span className="field-help">
                                {PRIORITIES.find(
                                    (priority) => priority.value === formData.priority
                                )?.description}
                            </span>
                        </div>
                    </div>
                </section>

                <aside className="maintenance-info-card">
                    <div className="maintenance-info-icon">
                        <Info size={19} />
                    </div>
                    <div className="maintenance-info-content">
                        <h3>What happens next?</h3>
                        <p>
                            Your request is sent to the property owner. They
                            can review it, start the work, mark it resolved,
                            and close the request.
                        </p>
                        <div className="maintenance-status-flow">
                            <span className="flow-open">OPEN</span>
                            <span className="flow-arrow">→</span>
                            <span className="flow-progress">IN PROGRESS</span>
                            <span className="flow-arrow">→</span>
                            <span className="flow-resolved">RESOLVED</span>
                            <span className="flow-arrow">→</span>
                            <span className="flow-closed">CLOSED</span>
                        </div>
                    </div>
                </aside>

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
                        disabled={submitting || success}
                    >
                        {submitting ? (
                            <>
                                <LoaderCircle size={17} className="maintenance-button-spinner" />
                                Submitting...
                            </>
                        ) : success ? (
                            <>
                                <CheckCircle2 size={17} />
                                Submitted
                            </>
                        ) : (
                            <>
                                <Send size={16} />
                                Submit Request
                            </>
                        )}
                    </button>
                </div>
            </form>
        </main>
    );
};

export default CreateMaintenance;
