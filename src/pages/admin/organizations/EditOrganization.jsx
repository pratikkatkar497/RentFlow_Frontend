import React, { useEffect, useState } from "react";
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

const EditOrganization = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        slug: "",
        description: "",
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [success, setSuccess] = useState(false);

    const fetchOrganization = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getOrganizationById(id);

            if (!response?.success || !response?.data) {
                throw new Error(
                    response?.message ||
                    "Failed to fetch organization."
                );
            }

            const organization = response.data;

            setFormData({
                name: organization.name || "",
                slug: organization.slug || "",
                description: organization.description || "",
            });
        } catch (err) {
            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You do not have permission to edit organizations."
                );
            } else if (err.response?.status === 404) {
                setError("Organization not found.");
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load organization."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrganization();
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

        setError("");
    };

    const validateForm = () => {
        const errors = {};

        const name = formData.name.trim();
        const slug = formData.slug.trim();
        const description = formData.description.trim();

        if (!name) {
            errors.name = "Organization name is required.";
        } else if (name.length > 100) {
            errors.name =
                "Organization name must not exceed 100 characters.";
        }

        if (!slug) {
            errors.slug = "Slug is required.";
        } else if (slug.length > 100) {
            errors.slug =
                "Slug must not exceed 100 characters.";
        } else if (
            !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
        ) {
            errors.slug =
                "Slug can contain lowercase letters, numbers and hyphens only.";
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

        if (!validateForm()) {
            return;
        }

        try {
            setSaving(true);
            setError("");

            const payload = {
                name: formData.name.trim(),
                slug: formData.slug.trim(),
                description:
                    formData.description.trim() || null,
            };

            const response = await updateOrganization(
                id,
                payload
            );

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    "Failed to update organization."
                );
            }

            setSuccess(true);

            setTimeout(() => {
                navigate(`/admin/organizations/${id}`);
            }, 1000);
        } catch (err) {
            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You do not have permission to update this organization."
                );
            } else if (err.response?.status === 404) {
                setError("Organization not found.");
            } else if (err.response?.status === 409) {
                setError(
                    "An organization with this slug already exists."
                );
            } else if (err.response?.status === 400) {
                setError(
                    err.response?.data?.message ||
                    "Please check the entered information."
                );
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to update organization."
                );
            }
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="edit-organization-page">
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

    if (success) {
        return (
            <div className="edit-organization-page">
                <div className="edit-org-success">
                    <div className="edit-org-success-icon">
                        <CheckCircle2 size={48} />
                    </div>

                    <h2>Organization Updated</h2>

                    <p>
                        The organization has been updated
                        successfully.
                    </p>

                    <span>
                        Redirecting to organization details...
                    </span>
                </div>
            </div>
        );
    }

    if (error && !formData.name) {
        return (
            <div className="edit-organization-page">
                <button
                    className="edit-org-back-button"
                    onClick={() =>
                        navigate("/admin/organizations")
                    }
                >
                    <ArrowLeft size={18} />
                    Back to Organizations
                </button>

                <div className="edit-org-error-card">
                    <XCircle size={46} />

                    <h2>Unable to Load Organization</h2>

                    <p>{error}</p>

                    <button
                        className="edit-org-primary-button"
                        onClick={fetchOrganization}
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="edit-organization-page">

            <div className="edit-org-header">
                <div>
                    <button
                        className="edit-org-back-button"
                        onClick={() =>
                            navigate(
                                `/admin/organizations/${id}`
                            )
                        }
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
                            <p>
                                Update organization information
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {error && (
                <div className="edit-org-error">
                    <XCircle size={18} />
                    <span>{error}</span>
                </div>
            )}

            <div className="edit-org-content">

                <form
                    className="edit-org-card"
                    onSubmit={handleSubmit}
                >
                    <div className="edit-org-card-header">
                        <div>
                            <span className="edit-org-section-label">
                                ORGANIZATION
                            </span>

                            <h2>Organization Information</h2>

                            <p>
                                Update the details associated with
                                this organization.
                            </p>
                        </div>
                    </div>

                    {/* Name */}
                    <div className="edit-org-form-group">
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
                            maxLength={100}
                            placeholder="Enter organization name"
                            disabled={saving}
                        />

                        {fieldErrors.name && (
                            <small className="edit-org-field-error">
                                {fieldErrors.name}
                            </small>
                        )}

                        <div className="edit-org-character-count">
                            {formData.name.length}/100
                        </div>
                    </div>

                    {/* Slug */}
                    <div className="edit-org-form-group">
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
                            maxLength={100}
                            placeholder="organization-slug"
                            disabled={saving}
                        />

                        {fieldErrors.slug && (
                            <small className="edit-org-field-error">
                                {fieldErrors.slug}
                            </small>
                        )}

                        <div className="edit-org-help-text">
                            Use lowercase letters, numbers and
                            hyphens.
                        </div>
                    </div>

                    {/* Description */}
                    <div className="edit-org-form-group">
                        <label htmlFor="description">
                            Description
                        </label>

                        <textarea
                            id="description"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            maxLength={255}
                            rows={5}
                            placeholder="Describe this organization..."
                            disabled={saving}
                        />

                        {fieldErrors.description && (
                            <small className="edit-org-field-error">
                                {fieldErrors.description}
                            </small>
                        )}

                        <div className="edit-org-character-count">
                            {formData.description.length}/255
                        </div>
                    </div>

                    {/* Read-only ID */}
                    <div className="edit-org-readonly">
                        <span>Organization ID</span>
                        <strong>#{id}</strong>
                    </div>

                    {/* Actions */}
                    <div className="edit-org-actions">
                        <button
                            type="button"
                            className="edit-org-secondary-button"
                            onClick={() =>
                                navigate(
                                    `/admin/organizations/${id}`
                                )
                            }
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

                {/* Information Card */}
                <aside className="edit-org-info-card">
                    <div className="edit-org-info-icon">
                        <Building2 size={22} />
                    </div>

                    <h3>Editing Organization</h3>

                    <p>
                        Changes made here will update the
                        organization information across RentFlow.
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
                            The organization slug should remain
                            stable because it may be used by
                            integrations and platform references.
                        </p>
                    </div>
                </aside>

            </div>
        </div>
    );
};

export default EditOrganization;