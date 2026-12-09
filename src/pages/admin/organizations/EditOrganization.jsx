import React, { useEffect, useRef, useState } from "react";
import {
    ArrowLeft,
    Building2,
    CheckCircle2,
    Loader2,
    Save,
    XCircle,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import {
    getOrganizationById,
    updateOrganization,
} from "../../../services/adminOrganizationService";

import "./EditOrganization.css";

const INITIAL_FORM_DATA = {
    name: "",
    slug: "",
    description: "",
};

const EditOrganization = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [formData, setFormData] = useState(INITIAL_FORM_DATA);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [success, setSuccess] = useState(false);

    const mountedRef = useRef(false);
    const savingRef = useRef(false);
    const redirectTimerRef = useRef(null);
    const requestIdRef = useRef(0);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;

            if (redirectTimerRef.current) {
                clearTimeout(redirectTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        let cancelled = false;
        const currentRequestId = ++requestIdRef.current;

        const loadOrganization = async () => {
            setLoading(true);
            setLoadError("");
            setSubmitError("");
            setFieldErrors({});
            setSuccess(false);
            setFormData(INITIAL_FORM_DATA);

           if (!id || !id.trim()) {
    setLoadError("Organization ID is missing from the URL.");
    setLoading(false);
    return;
}

            try {
                const response = await getOrganizationById(id);

                if (cancelled || currentRequestId !== requestIdRef.current) {
                    return;
                }

                if (!response?.success || !response?.data) {
                    throw new Error(
                        response?.message || "Failed to fetch organization."
                    );
                }

                const organization = response.data;

                setFormData({
                    name: organization.name ?? "",
                    slug: organization.slug ?? "",
                    description: organization.description ?? "",
                });
            } catch (err) {
                if (cancelled || currentRequestId !== requestIdRef.current) {
                    return;
                }

                const status = err.response?.status;

                if (status === 401) {
                    setLoadError(
                        "Your session has expired. Please log in again."
                    );
                } else if (status === 403) {
                    setLoadError(
                        "You do not have permission to edit organizations."
                    );
                } else if (status === 404) {
                    setLoadError("Organization not found.");
                } else {
                    setLoadError(
                        err.response?.data?.message ||
                        err.message ||
                        "Unable to load organization."
                    );
                }
            } finally {
                if (!cancelled && currentRequestId === requestIdRef.current) {
                    setLoading(false);
                }
            }
        };

        loadOrganization();

        return () => {
            cancelled = true;
        };
    }, [id]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [name]: "",
        }));

        setSubmitError("");
    };

    const validateForm = () => {
        const errors = {};

        const name = formData.name.trim();
        const slug = formData.slug.trim();
        const description = formData.description.trim();

        if (!name) {
            errors.name = "Organization name is required.";
        } else if (name.length > 100) {
            errors.name = "Organization name must not exceed 100 characters.";
        }

        if (!slug) {
            errors.slug = "Slug is required.";
        } else if (slug.length > 100) {
            errors.slug = "Slug must not exceed 100 characters.";
        } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
            errors.slug =
                "Use lowercase letters and numbers separated by single hyphens.";
        }

        if (description.length > 255) {
            errors.description =
                "Description must not exceed 255 characters.";
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (savingRef.current || loading || success) {
            return;
        }

        if (!validateForm()) {
            return;
        }

        savingRef.current = true;
        setSaving(true);
        setSubmitError("");

        try {
            const payload = {
                name: formData.name.trim(),
                slug: formData.slug.trim(),
                description: formData.description.trim() || null,
            };

            const response = await updateOrganization(id, payload);

            if (!mountedRef.current) {
                return;
            }

            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to update organization."
                );
            }

            setSuccess(true);

            redirectTimerRef.current = setTimeout(() => {
                if (mountedRef.current) {
                    navigate(`/admin/organizations/${id}`, {
                        replace: true,
                    });
                }
            }, 1000);
        } catch (err) {
            if (!mountedRef.current) {
                return;
            }

            const status = err.response?.status;

            if (status === 401) {
                setSubmitError(
                    "Your session has expired. Please log in again."
                );
            } else if (status === 403) {
                setSubmitError(
                    "You do not have permission to update this organization."
                );
            } else if (status === 404) {
                setSubmitError("Organization not found.");
            } else if (status === 409) {
                setSubmitError(
                    "An organization with this slug already exists."
                );
            } else if (status === 400) {
                setSubmitError(
                    err.response?.data?.message ||
                    "Please check the entered information."
                );
            } else {
                setSubmitError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to update organization."
                );
            }
        } finally {
            savingRef.current = false;

            if (mountedRef.current) {
                setSaving(false);
            }
        }
    };

    if (loading) {
        return (
            <div
                className="edit-organization-page"
                aria-busy="true"
                aria-label="Loading organization"
            >
                <div className="edit-org-skeleton edit-org-skeleton-small" />
                <div className="edit-org-skeleton edit-org-skeleton-title" />

                <div className="edit-org-content">
                    <div className="edit-org-card">
                        <div className="edit-org-skeleton edit-org-skeleton-heading" />
                        <div className="edit-org-skeleton edit-org-skeleton-field" />
                        <div className="edit-org-skeleton edit-org-skeleton-field" />
                        <div className="edit-org-skeleton edit-org-skeleton-description" />
                    </div>
                </div>
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="edit-organization-page">
                <button
                    type="button"
                    className="edit-org-back-button"
                    onClick={() => navigate("/admin/organizations")}
                >
                    <ArrowLeft size={18} />
                    Back to Organizations
                </button>

                <div className="edit-org-error-card" role="alert">
                    <XCircle size={46} />

                    <h2>Unable to Load Organization</h2>
                    <p>{loadError}</p>

                    <button
                        type="button"
                        className="edit-org-primary-button"
                        onClick={() => {
                            setLoading(true);
                            setLoadError("");
                            setFormData(INITIAL_FORM_DATA);

                            // Changing the route ID is not required to retry.
                            // Re-fetch through the dedicated retry handler below.
                            requestIdRef.current += 1;
                            const retryId = requestIdRef.current;

                            getOrganizationById(id)
                                .then((response) => {
                                    if (
                                        !mountedRef.current ||
                                        retryId !== requestIdRef.current
                                    ) {
                                        return;
                                    }

                                    if (!response?.success || !response?.data) {
                                        throw new Error(
                                            response?.message ||
                                            "Failed to fetch organization."
                                        );
                                    }

                                    const organization = response.data;

                                    setFormData({
                                        name: organization.name ?? "",
                                        slug: organization.slug ?? "",
                                        description: organization.description ?? "",
                                    });
                                })
                                .catch((err) => {
                                    if (
                                        !mountedRef.current ||
                                        retryId !== requestIdRef.current
                                    ) {
                                        return;
                                    }

                                    const status = err.response?.status;

                                    if (status === 401) {
                                        setLoadError(
                                            "Your session has expired. Please log in again."
                                        );
                                    } else if (status === 403) {
                                        setLoadError(
                                            "You do not have permission to edit organizations."
                                        );
                                    } else if (status === 404) {
                                        setLoadError("Organization not found.");
                                    } else {
                                        setLoadError(
                                            err.response?.data?.message ||
                                            err.message ||
                                            "Unable to load organization."
                                        );
                                    }
                                })
                                .finally(() => {
                                    if (
                                        mountedRef.current &&
                                        retryId === requestIdRef.current
                                    ) {
                                        setLoading(false);
                                    }
                                });
                        }}
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    if (success) {
        return (
            <div className="edit-organization-page">
                <div className="edit-org-success" role="status" aria-live="polite">
                    <div className="edit-org-success-icon">
                        <CheckCircle2 size={48} />
                    </div>

                    <h2>Organization Updated</h2>

                    <p>The organization has been updated successfully.</p>

                    <span>Redirecting to organization details...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="edit-organization-page">
            <div className="edit-org-header">
                <div>
                    <button
                        type="button"
                        className="edit-org-back-button"
                        onClick={() => navigate(`/admin/organizations/${id}`)}
                    >
                        <ArrowLeft size={18} />
                        Back to Organization
                    </button>

                    <div className="edit-org-title">
                        <div className="edit-org-title-icon">
                            <Building2 size={25} />
                        </div>

                        <div>
                            <h1>Edit Organization</h1>
                            <p>Update organization information</p>
                        </div>
                    </div>
                </div>
            </div>

            {submitError && (
                <div className="edit-org-error" role="alert" aria-live="assertive">
                    <XCircle size={18} />
                    <span>{submitError}</span>
                </div>
            )}

            <div className="edit-org-content">
                <form
                    className="edit-org-card"
                    onSubmit={handleSubmit}
                    noValidate
                >
                    <div className="edit-org-card-header">
                        <div>
                            <span className="edit-org-section-label">
                                ORGANIZATION
                            </span>

                            <h2>Organization Information</h2>

                            <p>
                                Update the details associated with this organization.
                            </p>
                        </div>
                    </div>

                    <div className="edit-org-form-group">
                        <label htmlFor="name">
                            Organization Name <span>*</span>
                        </label>

                        <input
                            id="name"
                            name="name"
                            type="text"
                            value={formData.name}
                            onChange={handleChange}
                            maxLength={100}
                            placeholder="Enter organization name"
                            disabled={saving}
                            required
                            aria-invalid={Boolean(fieldErrors.name)}
                            aria-describedby={
                                fieldErrors.name ? "name-error" : "name-count"
                            }
                        />

                        {fieldErrors.name && (
                            <small
                                id="name-error"
                                className="edit-org-field-error"
                            >
                                {fieldErrors.name}
                            </small>
                        )}

                        <div
                            id="name-count"
                            className="edit-org-character-count"
                        >
                            {formData.name.length}/100
                        </div>
                    </div>

                    <div className="edit-org-form-group">
                        <label htmlFor="slug">
                            Organization Slug <span>*</span>
                        </label>

                        <input
                            id="slug"
                            name="slug"
                            type="text"
                            value={formData.slug}
                            onChange={handleChange}
                            maxLength={100}
                            placeholder="organization-slug"
                            disabled={saving}
                            required
                            aria-invalid={Boolean(fieldErrors.slug)}
                            aria-describedby={
                                fieldErrors.slug
                                    ? "slug-error"
                                    : "slug-help"
                            }
                        />

                        {fieldErrors.slug && (
                            <small
                                id="slug-error"
                                className="edit-org-field-error"
                            >
                                {fieldErrors.slug}
                            </small>
                        )}

                        <div id="slug-help" className="edit-org-help-text">
                            Use lowercase letters, numbers and hyphens.
                        </div>
                    </div>

                    <div className="edit-org-form-group">
                        <label htmlFor="description">Description</label>

                        <textarea
                            id="description"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            maxLength={255}
                            rows={5}
                            placeholder="Describe this organization..."
                            disabled={saving}
                            aria-invalid={Boolean(fieldErrors.description)}
                            aria-describedby={
                                fieldErrors.description
                                    ? "description-error"
                                    : "description-count"
                            }
                        />

                        {fieldErrors.description && (
                            <small
                                id="description-error"
                                className="edit-org-field-error"
                            >
                                {fieldErrors.description}
                            </small>
                        )}

                        <div
                            id="description-count"
                            className="edit-org-character-count"
                        >
                            {formData.description.length}/255
                        </div>
                    </div>

                    <div className="edit-org-readonly">
                        <span>Organization ID</span>
                        <strong>#{id}</strong>
                    </div>

                    <div className="edit-org-actions">
                        <button
                            type="button"
                            className="edit-org-secondary-button"
                            onClick={() => navigate(`/admin/organizations/${id}`)}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="edit-org-primary-button"
                            disabled={saving}
                        >
                            {saving ? (
                                <>
                                    <Loader2
                                        size={17}
                                        className="edit-org-spin"
                                    />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save size={17} />
                                    Save Changes
                                </>
                            )}
                        </button>
                    </div>
                </form>

                <aside className="edit-org-info-card">
                    <div className="edit-org-info-icon">
                        <Building2 size={22} />
                    </div>

                    <h3>Editing Organization</h3>

                    <p>
                        Changes made here will update the organization
                        information across RentFlow.
                    </p>

                    <div className="edit-org-info-list">
                        <div>
                            <span>Organization ID</span>
                            <strong>#{id}</strong>
                        </div>

                        <div>
                            <span>Slug</span>
                            <strong>{formData.slug || "—"}</strong>
                        </div>
                    </div>

                    <div className="edit-org-info-note">
                        <strong>Note</strong>
                        <p>
                            The organization slug should remain stable because
                            it may be used by integrations and platform references.
                        </p>
                    </div>
                </aside>
            </div>
        </div>
    );
};

export default EditOrganization;