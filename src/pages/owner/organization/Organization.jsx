
import { useEffect, useState } from "react";
import { getMyOrganization } from "../../../services/organizationService";
import "./Organization.css";

const Organization = () => {
    const [organization, setOrganization] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadOrganization = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getMyOrganization();

            if (response.success && response.data) {
                setOrganization(response.data);
            } else {
                setError(
                    response.message || "Unable to load organization."
                );
            }
        } catch (err) {
            console.error("Organization error:", err);

            if (err.response?.status === 401) {
                setError("Your session has expired. Please log in again.");
            } else if (err.response?.status === 403) {
                setError("You don't have permission to view this organization.");
            } else {
                setError("Unable to load organization. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadOrganization();
    }, []);

    const formatDate = (value) => {
        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    if (loading) {
        return (
            <div className="organization-page">
                <div className="organization-header">
                    <div>
                        <h1>My Organization</h1>
                        <p>Loading your organization details...</p>
                    </div>
                </div>

                <div className="organization-loading">
                    <div className="organization-spinner" />
                    <span>Fetching organization details</span>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="organization-page">
                <div className="organization-header">
                    <div>
                        <h1>My Organization</h1>
                        <p>Manage and view your organization information.</p>
                    </div>
                </div>

                <div className="organization-error">
                    <div className="organization-error-icon">!</div>
                    <h2>Unable to load organization</h2>
                    <p>{error}</p>

                    <button
                        type="button"
                        className="organization-primary-button"
                        onClick={loadOrganization}
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    if (!organization) return null;

    const initials = organization.name
        ?.split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join("") || "OR";

    return (
        <div className="organization-page">
            <header className="organization-header">
                <div>
                    <h1>My Organization</h1>
                    <p>
                        View your organization details and primary owner
                        information.
                    </p>
                </div>

                <span
                    className={`organization-status ${
                        organization.status === "ACTIVE"
                            ? "is-active"
                            : "is-inactive"
                    }`}
                >
                    <span className="organization-status-dot" />
                    {organization.status || "Unknown"}
                </span>
            </header>

            <section className="organization-profile-card">
                <div className="organization-avatar">{initials}</div>

                <div className="organization-profile-info">
                    <span className="organization-eyebrow">
                        ORGANIZATION
                    </span>

                    <h2>{organization.name || "Unnamed organization"}</h2>

                    <p>
                        {organization.description ||
                            "Your organization profile and account details."}
                    </p>
                </div>

                <div className="organization-id">
                    <span>Organization ID</span>
                    <strong>#{organization.id}</strong>
                </div>
            </section>

            <section className="organization-details-card">
                <div className="organization-section-heading">
                    <div>
                        <h2>Organization Details</h2>
                        <p>Basic information about your organization.</p>
                    </div>
                </div>

                <div className="organization-details-grid">
                    <div className="organization-detail-item">
                        <span>Organization Name</span>
                        <strong>{organization.name || "—"}</strong>
                    </div>

                    <div className="organization-detail-item">
                        <span>Organization Slug</span>
                        <strong className="organization-slug">
                            {organization.slug || "—"}
                        </strong>
                    </div>

                    <div className="organization-detail-item">
                        <span>Account Status</span>
                        <strong>{organization.status || "—"}</strong>
                    </div>

                    <div className="organization-detail-item">
                        <span>Created On</span>
                        <strong>{formatDate(organization.createdAt)}</strong>
                    </div>

                    <div className="organization-detail-item">
                        <span>Last Updated</span>
                        <strong>{formatDate(organization.updatedAt)}</strong>
                    </div>
                </div>
            </section>

            <section className="organization-details-card">
                <div className="organization-section-heading">
                    <div>
                        <h2>Primary Owner</h2>
                        <p>The owner associated with this organization.</p>
                    </div>
                </div>

                <div className="organization-owner">
                    <div className="organization-owner-avatar">
                        {(organization.ownerName || "O")
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                    </div>

                    <div className="organization-owner-info">
                        <strong>{organization.ownerName || "—"}</strong>
                        <span>{organization.ownerEmail || "—"}</span>
                    </div>

                    <span className="organization-owner-badge">
                        Primary Owner
                    </span>
                </div>
            </section>

            <div className="organization-footer">
                <span>
                    Organization information is managed by the platform
                    administrator.
                </span>

                <button
                    type="button"
                    className="organization-secondary-button"
                    onClick={loadOrganization}
                >
                    Refresh Details
                </button>
            </div>
        </div>
    );
};

export default Organization;
