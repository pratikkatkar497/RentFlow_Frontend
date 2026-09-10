
import { useState } from "react";
import {
    ArrowLeft,
    Building2,
    CheckCircle2,
    Loader2,
    Save,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { createOrganization } from "../../../services/adminOrganizationService";

import "./CreateOrganization.css";

const CreateOrganization = () => {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        slug: "",
        description: "",
    });

    const [errors, setErrors] = useState({});
    const [apiError, setApiError] = useState("");
    const [success, setSuccess] = useState(false);
    const [saving, setSaving] = useState(false);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((current) => ({
            ...current,
            [name]: value,
        }));

        setErrors((current) => ({
            ...current,
            [name]: "",
        }));

        setApiError("");
    };

    const validate = () => {
        const newErrors = {};

        const name = formData.name.trim();
        const slug = formData.slug.trim();
        const description = formData.description.trim();

        if (!name) {
            newErrors.name = "Organization name is required.";
        } else if (name.length > 100) {
            newErrors.name =
                "Organization name must not exceed 100 characters.";
        }

        if (!slug) {
            newErrors.slug = "Organization slug is required.";
        } else if (slug.length > 100) {
            newErrors.slug =
                "Organization slug must not exceed 100 characters.";
        } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
            newErrors.slug =
                "Use lowercase letters, numbers, and hyphens only.";
        }

        if (description.length > 255) {
            newErrors.description =
                "Description must not exceed 255 characters.";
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
            setSaving(true);
            setApiError("");

            const response = await createOrganization({
                name: formData.name.trim(),
                slug: formData.slug.trim(),
                description:
                    formData.description.trim() || null,
            });

            if (!response || response.success === false) {
                throw new Error(
                    response?.message ||
                        "Unable to create organization."
                );
            }

            setSuccess(true);

            setTimeout(() => {
                navigate("/admin/organizations");
            }, 1200);
        } catch (err) {
            console.error(
                "Error creating organization:",
                err
            );

            const status = err?.response?.status;
            const backendMessage =
                err?.response?.data?.message ||
                err?.response?.data?.error;

            if (status === 401) {
                setApiError(
                    "Your session has expired. Please log in again."
                );
            } else if (status === 403) {
                setApiError(
                    "You do not have permission to create organizations."
                );
            } else if (status === 400 || status === 409) {
                setApiError(
                    backendMessage ||
                        err?.message ||
                        "An organization with this slug may already exist."
                );
            } else {
                setApiError(
                    backendMessage ||
                        err?.message ||
                        "Unable to create organization. Please try again."
                );
            }
        } finally {
            setSaving(false);
        }
    };

    const handleBack = () => {
        if (!saving) {
            navigate("/admin/organizations");
        }
    };

    if (success) {
        return (
            <div className="create-organization-page">
                <div className="create-organization-success">

                    <div className="create-organization-success-icon">
                        <CheckCircle2 size={34} />
                    </div>

                    <h1>
                        Organization Created
                    </h1>

                    <p>
                        The organization has been created
                        successfully.
                    </p>

                    <span>
                        Redirecting to organizations...
                    </span>

                </div>
            </div>
        );
    }

    return (
        <div className="create-organization-page">

            {/* Header */}

            <div className="create-organization-header">

                <button
                    type="button"
                    className="create-organization-back"
                    onClick={handleBack}
                    disabled={saving}
                >
                    <ArrowLeft size={17} />
                    Back to Organizations
                </button>

                <div className="create-organization-title">

                    <div className="create-organization-icon">
                        <Building2 size={22} />
                    </div>

                    <div>
                        <h1>
                            Create Organization
                        </h1>

                        <p>
                            Add a new organization to the
                            RentFlow platform.
                        </p>
                    </div>

                </div>

            </div>

            {/* API Error */}

            {apiError && (
                <div className="create-organization-api-error">
                    <span>
                        {apiError}
                    </span>
                </div>
            )}

            {/* Form */}

            <form
                className="create-organization-form"
                onSubmit={handleSubmit}
                noValidate
            >

                <div className="create-organization-card">

                    <div className="create-organization-card-header">
                        <h2>
                            Organization Information
                        </h2>

                        <p>
                            Enter the basic details for this
                            organization.
                        </p>
                    </div>

                    <div className="create-organization-fields">

                        {/* Name */}

                        <div className="create-organization-field full">

                            <label htmlFor="name">
                                Organization Name
                                <span>*</span>
                            </label>

                            <input
                                id="name"
                                name="name"
                                type="text"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="e.g. ABC Properties"
                                maxLength={100}
                                disabled={saving}
                                className={
                                    errors.name
                                        ? "has-error"
                                        : ""
                                }
                            />

                            <div className="create-organization-field-footer">

                                {errors.name ? (
                                    <small className="field-error">
                                        {errors.name}
                                    </small>
                                ) : (
                                    <small>
                                        Maximum 100 characters.
                                    </small>
                                )}

                                <small>
                                    {formData.name.length}/100
                                </small>

                            </div>

                        </div>

                        {/* Slug */}

                        <div className="create-organization-field">

                            <label htmlFor="slug">
                                Organization Slug
                                <span>*</span>
                            </label>

                            <input
                                id="slug"
                                name="slug"
                                type="text"
                                value={formData.slug}
                                onChange={handleChange}
                                placeholder="e.g. abc-properties"
                                maxLength={100}
                                disabled={saving}
                                className={
                                    errors.slug
                                        ? "has-error"
                                        : ""
                                }
                            />

                            <div className="create-organization-field-footer">

                                {errors.slug ? (
                                    <small className="field-error">
                                        {errors.slug}
                                    </small>
                                ) : (
                                    <small>
                                        Lowercase letters,
                                        numbers and hyphens.
                                    </small>
                                )}

                                <small>
                                    {formData.slug.length}/100
                                </small>

                            </div>

                        </div>

                        {/* Description */}

                        <div className="create-organization-field">

                            <label htmlFor="description">
                                Description
                            </label>

                            <textarea
                                id="description"
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Brief description of the organization..."
                                maxLength={255}
                                rows={4}
                                disabled={saving}
                                className={
                                    errors.description
                                        ? "has-error"
                                        : ""
                                }
                            />

                            <div className="create-organization-field-footer">

                                {errors.description ? (
                                    <small className="field-error">
                                        {errors.description}
                                    </small>
                                ) : (
                                    <small>
                                        Optional.
                                    </small>
                                )}

                                <small>
                                    {
                                        formData.description
                                            .length
                                    }
                                    /255
                                </small>

                            </div>

                        </div>

                    </div>

                </div>

                {/* Info */}

                <div className="create-organization-info">

                    <Building2 size={18} />

                    <div>
                        <strong>
                            Organization setup
                        </strong>

                        <p>
                            The organization slug is used as
                            a stable identifier and should be
                            unique across RentFlow.
                        </p>
                    </div>

                </div>

                {/* Actions */}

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

        </div>
    );
};

export default CreateOrganization;

