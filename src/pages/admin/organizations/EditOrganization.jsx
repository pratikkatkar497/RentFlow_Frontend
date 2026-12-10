
import { useCallback, useEffect, useRef, useState } from "react";
import {
    ArrowLeft,
    Building2,
    CheckCircle2,
    Info,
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

const unwrapResponse = (response) => {
    if (!response || response.success === false) {
        throw new Error(
            response?.message || "The server returned an unsuccessful response."
        );
    }

    let data = response.data ?? response;

    if (
        data &&
        typeof data === "object" &&
        !Array.isArray(data) &&
        data.data !== undefined
    ) {
        data = data.data;
    }

    return data;
};

const getErrorMessage = (error, fallback) => {
    const status = error?.response?.status;

    if (status === 401) return "Your session has expired. Please log in again.";
    if (status === 403) return "You do not have permission to edit organizations.";
    if (status === 404) return "Organization not found.";
    if (status === 409) return "An organization with this slug already exists.";

    return (
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        fallback
    );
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
    const requestIdRef = useRef(0);
    const redirectTimerRef = useRef(null);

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

    const fetchOrganization = useCallback(async () => {
        const requestId = ++requestIdRef.current;

        setLoading(true);
        setLoadError("");
        setSubmitError("");
        setFieldErrors({});
        setSuccess(false);
        setFormData(INITIAL_FORM_DATA);

        if (!id || !String(id).trim()) {
            setLoadError("Organization ID is missing from the URL.");
            setLoading(false);
            return;
        }

        try {
            const response = await getOrganizationById(id);

            if (
                !mountedRef.current ||
                requestId !== requestIdRef.current
            ) {
                return;
            }

            const organization = unwrapResponse(response);

            if (!organization || typeof organization !== "object") {
                throw new Error("Organization details were not returned by the server.");
            }

            setFormData({
                name: organization.name ?? "",
                slug: organization.slug ?? "",
                description: organization.description ?? "",
            });
        } catch (error) {
            if (
                !mountedRef.current ||
                requestId !== requestIdRef.current
            ) {
                return;
            }

            console.error("Error loading organization for editing:", error);

            setLoadError(
                getErrorMessage(error, "Unable to load organization.")
            );
        } finally {
            if (
                mountedRef.current &&
                requestId === requestIdRef.current
            ) {
                setLoading(false);
            }
        }
    }, [id]);

    useEffect(() => {
        fetchOrganization();

        return () => {
            requestIdRef.current += 1;
        };
    }, [fetchOrganization]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((current) => ({
            ...current,
            [name]: value,
        }));

        setFieldErrors((current) => {
            if (!current[name]) return current;

            const next = { ...current };
            delete next[name];
            return next;
        });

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
            errors.slug = "Organization slug is required.";
        } else if (slug.length > 100) {
            errors.slug = "Slug must not exceed 100 characters.";
        } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
            errors.slug =
                "Use lowercase letters, numbers, and single hyphens only.";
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

        if (
            savingRef.current ||
            loading ||
            success ||
            !mountedRef.current
        ) {
            return;
        }

        if (!validateForm()) return;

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

            if (!mountedRef.current) return;

            unwrapResponse(response);

            setSuccess(true);

            redirectTimerRef.current = setTimeout(() => {
                if (mountedRef.current) {
                    navigate(`/admin/organizations/${id}`, {
                        replace: true,
                    });
                }
            }, 1200);
        } catch (error) {
            if (!mountedRef.current) return;

            console.error("Error updating organization:", error);

            setSubmitError(
                getErrorMessage(error, "Unable to update organization.")
            );
        } finally {
            savingRef.current = false;

            if (mountedRef.current) {
                setSaving(false);
            }
        }
    };

    const handleCancel = () => {
        if (!saving) {
            navigate(`/admin/organizations/${id}`);
        }
    };

    if (loading) {
        return (
            <main
                className="edit-organization-page"
                aria-busy="true"
                aria-label="Loading organization"
            >
                <div className="edit-org-skeleton edit-org-skeleton-small" />
                <div className="edit-org-skeleton edit-org-skeleton-title" />

                <div className="edit-org-content">
                    <section className="edit-org-card">
                        <div className="edit-org-skeleton edit-org-skeleton-heading" />
                        <div className="edit-org-skeleton edit-org-skeleton-field" />
                        <div className="edit-org-skeleton edit-org-skeleton-field" />
                        <div className="edit-org-skeleton edit-org-skeleton-description" />
                    </section>

                    <aside className="edit-org-info-card">
                        <div className="edit-org-skeleton edit-org-skeleton-heading" />
                        <div className="edit-org-skeleton edit-org-skeleton-field" />
                    </aside>
                </div>
            </main>
        );
    }

    if (loadError) {
        return (
            <main className="edit-organization-page">
                <button
                    type="button"
                    className="edit-org-back-button"
                    onClick={() => navigate("/admin/organizations")}
                >
                    <ArrowLeft size={17} />
                    Back to Organizations
                </button>

                <section className="edit-org-error-card" role="alert">
                    <div className="edit-org-error-icon">
                        <XCircle size={34} />
                    </div>

                    <h2>Unable to Load Organization</h2>
                    <p>{loadError}</p>

                    <div className="edit-org-error-actions">
                        <button
                            type="button"
                            className="edit-org-secondary-button"
                            onClick={() => navigate("/admin/organizations")}
                        >
                            Back to Organizations
                        </button>

                        <button
                            type="button"
                            className="edit-org-primary-button"
                            onClick={fetchOrganization}
                        >
                            <Info size={16} />
                            Try Again
                        </button>
                    </div>
                </section>
            </main>
        );
    }

    if (success) {
        return (
            <main className="edit-organization-page">
                <section
                    className="edit-org-success"
                    role="status"
                    aria-live="polite"
                >
                    <div className="edit-org-success-icon">
                        <CheckCircle2 size={48} />
                    </div>

                    <h2>Organization Updated</h2>
                    <p>The organization has been updated successfully.</p>
                    <span>Redirecting to organization details...</span>
                </section>
            </main>
        );
    }

    return (
        <main className="edit-organization-page">
            <header className="edit-org-header">
                <button
                    type="button"
                    className="edit-org-back-button"
                    onClick={handleCancel}
                    disabled={saving}
                >
                    <ArrowLeft size={17} />
                    Back to Organization
                </button>

                <div className="edit-org-title">
                    <div className="edit-org-title-icon">
                        <Building2 size={24} />
                    </div>

                    <div className="edit-org-title-copy">
                        <span className="edit-org-eyebrow">
                            SUPER ADMIN / ORGANIZATIONS
                        </span>
                        <h1>Edit Organization</h1>
                        <p>Update the organization's information and details.</p>
                    </div>
                </div>
            </header>

            {submitError && (
                <div
                    className="edit-org-error"
                    role="alert"
                    aria-live="assertive"
                >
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
                                ORGANIZATION DETAILS
                            </span>
                            <h2>Organization Information</h2>
                            <p>
                                Keep the organization details accurate and
                                up to date.
                            </p>
                        </div>
                    </div>

                    <div className="edit-org-form-group">
                        <label htmlFor="organization-name">
                            Organization Name <span>*</span>
                        </label>

                        <input
                            id="organization-name"
                            name="name"
                            type="text"
                            value={formData.name}
                            onChange={handleChange}
                            maxLength={100}
                            placeholder="Enter organization name"
                            disabled={saving}
                            autoComplete="organization"
                            aria-invalid={Boolean(fieldErrors.name)}
                            aria-describedby={
                                fieldErrors.name
                                    ? "organization-name-error"
                                    : "organization-name-count"
                            }
                        />

                        <div className="edit-org-field-footer">
                            {fieldErrors.name ? (
                                <small
                                    id="organization-name-error"
                                    className="edit-org-field-error"
                                >
                                    {fieldErrors.name}
                                </small>
                            ) : (
                                <small className="edit-org-help-text">
                                    Enter the official organization name.
                                </small>
                            )}

                            <small
                                id="organization-name-count"
                                className="edit-org-character-count"
                            >
                                {formData.name.length}/100
                            </small>
                        </div>
                    </div>

                    <div className="edit-org-form-group">
                        <label htmlFor="organization-slug">
                            Organization Slug <span>*</span>
                        </label>

                        <div
                            className={`edit-org-slug-field ${
                                fieldErrors.slug ? "has-error" : ""
                            }`}
                        >
                            <span className="edit-org-slug-prefix">/</span>
                            <input
                                id="organization-slug"
                                name="slug"
                                type="text"
                                value={formData.slug}
                                onChange={handleChange}
                                maxLength={100}
                                placeholder="organization-slug"
                                disabled={saving}
                                autoComplete="off"
                                spellCheck="false"
                                aria-invalid={Boolean(fieldErrors.slug)}
                                aria-describedby={
                                    fieldErrors.slug
                                        ? "organization-slug-error"
                                        : "organization-slug-help"
                                }
                            />
                        </div>

                        {fieldErrors.slug ? (
                            <small
                                id="organization-slug-error"
                                className="edit-org-field-error"
                            >
                                {fieldErrors.slug}
                            </small>
                        ) : (
                            <small
                                id="organization-slug-help"
                                className="edit-org-help-text"
                            >
                                Use lowercase letters, numbers, and single
                                hyphens. Keep this identifier stable where possible.
                            </small>
                        )}
                    </div>

                    <div className="edit-org-form-group">
                        <label htmlFor="organization-description">
                            Description
                            <span className="edit-org-optional">Optional</span>
                        </label>

                        <textarea
                            id="organization-description"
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
                                    ? "organization-description-error"
                                    : "organization-description-count"
                            }
                        />

                        <div className="edit-org-field-footer">
                            {fieldErrors.description ? (
                                <small
                                    id="organization-description-error"
                                    className="edit-org-field-error"
                                >
                                    {fieldErrors.description}
                                </small>
                            ) : (
                                <small className="edit-org-help-text">
                                    Add a short description of this organization.
                                </small>
                            )}

                            <small
                                id="organization-description-count"
                                className="edit-org-character-count"
                            >
                                {formData.description.length}/255
                            </small>
                        </div>
                    </div>

                    <div className="edit-org-readonly">
                        <div>
                            <span>Organization ID</span>
                            <strong>#{id}</strong>
                        </div>
                        <span className="edit-org-readonly-badge">
                            System assigned
                        </span>
                    </div>

                    <div className="edit-org-actions">
                        <button
                            type="button"
                            className="edit-org-secondary-button"
                            onClick={handleCancel}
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
                                    Saving Changes...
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

                    <span className="edit-org-section-label">
                        ADMINISTRATOR GUIDE
                    </span>
                    <h3>Editing Organization</h3>

                    <p>
                        Changes made here update the organization's information
                        across RentFlow.
                    </p>

                    <div className="edit-org-info-list">
                        <div>
                            <span>Organization ID</span>
                            <strong>#{id}</strong>
                        </div>

                        <div>
                            <span>Current slug</span>
                            <strong>{formData.slug || "—"}</strong>
                        </div>
                    </div>

                    <div className="edit-org-info-note">
                        <strong>Keep the slug stable</strong>
                        <p>
                            The slug may be used by integrations and platform
                            references. Changing it could affect systems that
                            rely on the existing identifier.
                        </p>
                    </div>
                </aside>
            </div>
        </main>
    );
};

export default EditOrganization;
