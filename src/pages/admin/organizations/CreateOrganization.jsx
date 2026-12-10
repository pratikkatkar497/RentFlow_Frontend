
import { useCallback, useEffect, useRef, useState } from "react";
import {
    ArrowLeft,
    Building2,
    CheckCircle2,
    Info,
    Loader2,
    Save,
    Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { createOrganization } from "../../../services/adminOrganizationService";

import "./CreateOrganization.css";

const INITIAL_FORM = {
    name: "",
    slug: "",
    description: "",
};

const slugify = (value) =>
    value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 100);

const CreateOrganization = () => {
    const navigate = useNavigate();

    const [formData, setFormData] = useState(INITIAL_FORM);
    const [errors, setErrors] = useState({});
    const [apiError, setApiError] = useState("");
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState(false);

    const slugManuallyEditedRef = useRef(false);
    const submittingRef = useRef(false);
    const redirectTimerRef = useRef(null);
    const mountedRef = useRef(true);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;

            if (redirectTimerRef.current) {
                clearTimeout(redirectTimerRef.current);
            }
        };
    }, []);

    const clearFieldError = useCallback((field) => {
        setErrors((current) => {
            if (!current[field]) return current;

            const next = { ...current };
            delete next[field];
            return next;
        });
    }, []);

    const handleNameChange = (event) => {
        const name = event.target.value;

        setFormData((current) => ({
            ...current,
            name,
            ...(!slugManuallyEditedRef.current
                ? { slug: slugify(name) }
                : {}),
        }));

        clearFieldError("name");

        if (!slugManuallyEditedRef.current) {
            clearFieldError("slug");
        }

        setApiError("");
    };

    const handleSlugChange = (event) => {
        slugManuallyEditedRef.current = true;

        setFormData((current) => ({
            ...current,
            slug: event.target.value.toLowerCase().replace(/\s+/g, "-"),
        }));

        clearFieldError("slug");
        setApiError("");
    };

    const handleDescriptionChange = (event) => {
        setFormData((current) => ({
            ...current,
            description: event.target.value,
        }));

        clearFieldError("description");
        setApiError("");
    };

    const handleGenerateSlug = () => {
        const generatedSlug = slugify(formData.name);

        slugManuallyEditedRef.current = true;

        setFormData((current) => ({
            ...current,
            slug: generatedSlug,
        }));

        clearFieldError("slug");
        setApiError("");
    };

    const validate = () => {
        const nextErrors = {};
        const name = formData.name.trim();
        const slug = formData.slug.trim();
        const description = formData.description.trim();

        if (!name) {
            nextErrors.name = "Organization name is required.";
        } else if (name.length > 100) {
            nextErrors.name = "Organization name must not exceed 100 characters.";
        }

        if (!slug) {
            nextErrors.slug = "Organization slug is required.";
        } else if (slug.length > 100) {
            nextErrors.slug = "Organization slug must not exceed 100 characters.";
        } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
            nextErrors.slug =
                "Use lowercase letters, numbers, and single hyphens only.";
        }

        if (description.length > 255) {
            nextErrors.description = "Description must not exceed 255 characters.";
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submittingRef.current || !validate()) return;

        submittingRef.current = true;
        setSaving(true);
        setApiError("");

        try {
            const response = await createOrganization({
                name: formData.name.trim(),
                slug: formData.slug.trim(),
                description: formData.description.trim() || null,
            });

            if (!response || response.success === false) {
                throw new Error(
                    response?.message || "Unable to create organization."
                );
            }

            if (!mountedRef.current) return;

            setSuccess(true);

            redirectTimerRef.current = setTimeout(() => {
                if (mountedRef.current) {
                    navigate("/admin/organizations", { replace: true });
                }
            }, 1200);
        } catch (error) {
            if (!mountedRef.current) return;

            const status = error?.response?.status;
            const backendMessage =
                error?.response?.data?.message ||
                error?.response?.data?.error;

            if (status === 401) {
                setApiError("Your session has expired. Please log in again.");
            } else if (status === 403) {
                setApiError(
                    "You do not have permission to create organizations."
                );
            } else if (status === 409) {
                setApiError(
                    backendMessage ||
                        "An organization with this slug already exists. Try another slug."
                );
            } else if (status === 400) {
                setApiError(
                    backendMessage ||
                        error?.message ||
                        "Please check the organization details and try again."
                );
            } else {
                setApiError(
                    backendMessage ||
                        error?.message ||
                        "Unable to create organization. Please try again."
                );
            }
        } finally {
            if (mountedRef.current) {
                setSaving(false);
            }

            submittingRef.current = false;
        }
    };

    const handleBack = () => {
        if (!saving) {
            navigate("/admin/organizations");
        }
    };

    if (success) {
        return (
            <main className="create-organization-page">
                <section
                    className="create-organization-success"
                    role="status"
                    aria-live="polite"
                >
                    <div className="create-organization-success-icon">
                        <CheckCircle2 size={34} />
                    </div>

                    <h1>Organization Created</h1>
                    <p>
                        Your new organization has been created successfully.
                    </p>
                    <span>Redirecting to organizations...</span>
                </section>
            </main>
        );
    }

    return (
        <main className="create-organization-page">
            <header className="create-organization-header">
                <button
                    type="button"
                    className="create-organization-back"
                    onClick={handleBack}
                    disabled={saving}
                >
                    <ArrowLeft size={17} />
                    <span>Back to Organizations</span>
                </button>

                <div className="create-organization-heading">
                    <div className="create-organization-heading-icon">
                        <Building2 size={23} />
                    </div>

                    <div className="create-organization-heading-copy">
                        <div className="create-organization-eyebrow">
                            SUPER ADMIN
                        </div>
                        <h1>Create Organization</h1>
                        <p>
                            Add a new organization to your RentFlow platform.
                        </p>
                    </div>
                </div>
            </header>

            {apiError && (
                <div
                    className="create-organization-api-error"
                    role="alert"
                >
                    <Info size={18} />
                    <span>{apiError}</span>
                </div>
            )}

            <form
                className="create-organization-form"
                onSubmit={handleSubmit}
                noValidate
            >
                <section className="create-organization-card">
                    <div className="create-organization-card-header">
                        <div>
                            <h2>Organization Information</h2>
                            <p>
                                Provide the basic details used to identify
                                this organization.
                            </p>
                        </div>
                        <span className="create-organization-required-note">
                            <span>*</span> Required fields
                        </span>
                    </div>

                    <div className="create-organization-fields">
                        <div className="create-organization-field full">
                            <label htmlFor="organization-name">
                                Organization Name <span>*</span>
                            </label>

                            <input
                                id="organization-name"
                                name="name"
                                type="text"
                                value={formData.name}
                                onChange={handleNameChange}
                                placeholder="e.g. ABC Properties"
                                maxLength={100}
                                disabled={saving}
                                autoComplete="organization"
                                aria-invalid={Boolean(errors.name)}
                                aria-describedby={
                                    errors.name
                                        ? "organization-name-error"
                                        : "organization-name-help"
                                }
                                className={errors.name ? "has-error" : ""}
                            />

                            <div className="create-organization-field-footer">
                                {errors.name ? (
                                    <small
                                        id="organization-name-error"
                                        className="field-error"
                                    >
                                        {errors.name}
                                    </small>
                                ) : (
                                    <small id="organization-name-help">
                                        Enter the official organization name.
                                    </small>
                                )}

                                <small className="character-count">
                                    {formData.name.length}/100
                                </small>
                            </div>
                        </div>

                        <div className="create-organization-field full">
                            <div className="create-organization-label-row">
                                <label htmlFor="organization-slug">
                                    Organization Slug <span>*</span>
                                </label>

                                <button
                                    type="button"
                                    className="create-organization-generate"
                                    onClick={handleGenerateSlug}
                                    disabled={saving || !formData.name.trim()}
                                >
                                    <Sparkles size={14} />
                                    Generate from name
                                </button>
                            </div>

                            <div
                                className={`create-organization-slug-input ${
                                    errors.slug ? "has-error" : ""
                                }`}
                            >
                                <span className="create-organization-slug-prefix">
                                    /
                                </span>
                                <input
                                    id="organization-slug"
                                    name="slug"
                                    type="text"
                                    value={formData.slug}
                                    onChange={handleSlugChange}
                                    placeholder="abc-properties"
                                    maxLength={100}
                                    disabled={saving}
                                    autoComplete="off"
                                    spellCheck="false"
                                    aria-invalid={Boolean(errors.slug)}
                                    aria-describedby={
                                        errors.slug
                                            ? "organization-slug-error"
                                            : "organization-slug-help"
                                    }
                                />
                            </div>

                            <div className="create-organization-field-footer">
                                {errors.slug ? (
                                    <small
                                        id="organization-slug-error"
                                        className="field-error"
                                    >
                                        {errors.slug}
                                    </small>
                                ) : (
                                    <small id="organization-slug-help">
                                        Unique identifier. Use lowercase
                                        letters, numbers, and hyphens.
                                    </small>
                                )}

                                <small className="character-count">
                                    {formData.slug.length}/100
                                </small>
                            </div>
                        </div>

                        <div className="create-organization-field full">
                            <label htmlFor="organization-description">
                                Description
                                <span className="optional-label">Optional</span>
                            </label>

                            <textarea
                                id="organization-description"
                                name="description"
                                value={formData.description}
                                onChange={handleDescriptionChange}
                                placeholder="Add a short description about this organization..."
                                maxLength={255}
                                rows={4}
                                disabled={saving}
                                aria-invalid={Boolean(errors.description)}
                                aria-describedby={
                                    errors.description
                                        ? "organization-description-error"
                                        : "organization-description-help"
                                }
                                className={
                                    errors.description ? "has-error" : ""
                                }
                            />

                            <div className="create-organization-field-footer">
                                {errors.description ? (
                                    <small
                                        id="organization-description-error"
                                        className="field-error"
                                    >
                                        {errors.description}
                                    </small>
                                ) : (
                                    <small id="organization-description-help">
                                        A brief overview to help identify this
                                        organization.
                                    </small>
                                )}

                                <small className="character-count">
                                    {formData.description.length}/255
                                </small>
                            </div>
                        </div>
                    </div>
                </section>

                <aside className="create-organization-info">
                    <div className="create-organization-info-icon">
                        <Info size={18} />
                    </div>
                    <div>
                        <strong>About organization slugs</strong>
                        <p>
                            The slug is a stable identifier for this
                            organization and must be unique across RentFlow.
                            Choose it carefully before creating the
                            organization.
                        </p>
                    </div>
                </aside>

                <div className="create-organization-actions">
                    <button
                        type="button"
                        className="create-organization-cancel"
                        onClick={handleBack}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="create-organization-submit"
                        disabled={saving}
                    >
                        {saving ? (
                            <>
                                <Loader2
                                    size={17}
                                    className="create-organization-spin"
                                />
                                Creating...
                            </>
                        ) : (
                            <>
                                <Save size={17} />
                                Create Organization
                            </>
                        )}
                    </button>
                </div>
            </form>
        </main>
    );
};

export default CreateOrganization;
