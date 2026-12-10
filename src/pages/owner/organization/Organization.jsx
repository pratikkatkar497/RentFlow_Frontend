
import { useCallback, useEffect, useRef, useState } from "react";
import { getMyOrganization } from "../../../services/organizationService";
import "./Organization.css";

const Organization = () => {
    const [organization, setOrganization] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [refreshError, setRefreshError] = useState("");

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);
    const hasOrganizationRef = useRef(false);

    const loadOrganization = useCallback(async () => {
        const requestId = ++requestIdRef.current;
        const isInitialLoad = !hasOrganizationRef.current;

        if (isInitialLoad) {
            setLoading(true);
            setError("");
        } else {
            setRefreshing(true);
            setRefreshError("");
        }

        try {
            const response = await getMyOrganization();

            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            if (response?.success && response?.data) {
                hasOrganizationRef.current = true;
                setOrganization(response.data);
                setError("");
                setRefreshError("");
            } else {
                const message =
                    response?.message || "Unable to load organization details.";

                if (isInitialLoad) {
                    setError(message);
                } else {
                    setRefreshError(message);
                }
            }
        } catch (err) {
            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            console.error("Organization error:", err);

            let message = "Unable to load organization. Please try again.";

            if (err.response?.status === 401) {
                message = "Your session has expired. Please log in again.";
            } else if (err.response?.status === 403) {
                message =
                    "You don't have permission to view this organization.";
            } else if (err.response?.data?.message) {
                message = err.response.data.message;
            }

            if (isInitialLoad) {
                setError(message);
            } else {
                setRefreshError(message);
            }
        } finally {
            if (
                mountedRef.current &&
                requestId === requestIdRef.current
            ) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        loadOrganization();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [loadOrganization]);

    const formatDate = (value) => {
        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const getInitials = (value, fallback = "OR") => {
        if (!value || typeof value !== "string") return fallback;

        const initials = value
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((word) => word.charAt(0).toUpperCase())
            .join("");

        return initials || fallback;
    };

    const isActive = organization?.status === "ACTIVE";

    if (loading) {
        return (
            <main className="organization-page">
                <header className="organization-header">
                    <div>
                        <span className="organization-kicker">
                            ACCOUNT SETTINGS
                        </span>
                        <h1>My Organization</h1>
                        <p>
                            View your organization profile and ownership
                            information.
                        </p>
                    </div>
                </header>

                <section
                    className="organization-state-card"
                    aria-live="polite"
                >
                    <span className="organization-spinner" />
                    <h2>Loading organization</h2>
                    <p>Fetching your organization information...</p>
                </section>
            </main>
        );
    }

    if (error && !organization) {
        return (
            <main className="organization-page">
                <header className="organization-header">
                    <div>
                        <span className="organization-kicker">
                            ACCOUNT SETTINGS
                        </span>
                        <h1>My Organization</h1>
                        <p>
                            View your organization profile and ownership
                            information.
                        </p>
                    </div>
                </header>

                <section className="organization-state-card organization-error-card">
                    <div className="organization-state-icon" aria-hidden="true">
                        !
                    </div>
                    <h2>Unable to load organization</h2>
                    <p>{error}</p>
                    <button
                        type="button"
                        className="organization-button organization-button-primary"
                        onClick={loadOrganization}
                        disabled={refreshing}
                    >
                        Try Again
                    </button>
                </section>
            </main>
        );
    }

    if (!organization) return null;

    return (
        <main className="organization-page">
            <header className="organization-header">
                <div>
                    <span className="organization-kicker">
                        ACCOUNT SETTINGS
                    </span>
                    <h1>My Organization</h1>
                    <p>
                        View your organization profile and primary owner
                        information.
                    </p>
                </div>

                <div
                    className={`organization-status ${
                        isActive ? "is-active" : "is-inactive"
                    }`}
                    aria-label={`Organization status: ${
                        organization.status || "Unknown"
                    }`}
                >
                    <span className="organization-status-dot" />
                    {organization.status || "Unknown"}
                </div>
            </header>

            <section className="organization-profile-card">
                <div className="organization-profile-main">
                    <div className="organization-avatar" aria-hidden="true">
                        {getInitials(organization.name)}
                    </div>

                    <div className="organization-profile-info">
                        <span className="organization-eyebrow">
                            ORGANIZATION PROFILE
                        </span>
                        <h2>
                            {organization.name || "Unnamed organization"}
                        </h2>
                        <p>
                            {organization.description ||
                                "Your RentFlow organization account."}
                        </p>
                    </div>
                </div>

                <div className="organization-id">
                    <span>Organization ID</span>
                    <strong>
                        {organization.id != null
                            ? `#${organization.id}`
                            : "—"}
                    </strong>
                </div>
            </section>

            <section className="organization-details-card">
                <div className="organization-section-heading">
                    <div>
                        <span className="organization-section-label">
                            OVERVIEW
                        </span>
                        <h2>Organization Details</h2>
                        <p>
                            Basic information associated with your
                            organization account.
                        </p>
                    </div>
                </div>

                <div className="organization-details-grid">
                    <div className="organization-detail-item">
                        <span className="organization-detail-label">
                            Organization Name
                        </span>
                        <strong>{organization.name || "—"}</strong>
                    </div>

                    <div className="organization-detail-item">
                        <span className="organization-detail-label">
                            Organization Slug
                        </span>
                        <strong className="organization-slug">
                            {organization.slug || "—"}
                        </strong>
                    </div>

                    <div className="organization-detail-item">
                        <span className="organization-detail-label">
                            Account Status
                        </span>
                        <strong>
                            <span
                                className={`organization-inline-status ${
                                    isActive ? "is-active" : "is-inactive"
                                }`}
                            >
                                {organization.status || "Unknown"}
                            </span>
                        </strong>
                    </div>

                    <div className="organization-detail-item">
                        <span className="organization-detail-label">
                            Created On
                        </span>
                        <strong>{formatDate(organization.createdAt)}</strong>
                    </div>

                    <div className="organization-detail-item">
                        <span className="organization-detail-label">
                            Last Updated
                        </span>
                        <strong>{formatDate(organization.updatedAt)}</strong>
                    </div>
                </div>
            </section>

            <section className="organization-details-card">
                <div className="organization-section-heading">
                    <div>
                        <span className="organization-section-label">
                            OWNERSHIP
                        </span>
                        <h2>Primary Owner</h2>
                        <p>
                            Owner account associated with this organization.
                        </p>
                    </div>
                </div>

                <div className="organization-owner">
                    <div className="organization-owner-avatar" aria-hidden="true">
                        {getInitials(organization.ownerName, "O")}
                    </div>

                    <div className="organization-owner-info">
                        <strong>
                            {organization.ownerName ||
                                "Owner information unavailable"}
                        </strong>
                        <span>{organization.ownerEmail || "—"}</span>
                    </div>

                    <span className="organization-owner-badge">
                        Primary Owner
                    </span>
                </div>
            </section>

            <footer className="organization-footer">
                <div className="organization-footer-copy">
                    <span className="organization-footer-mark" aria-hidden="true">
                        i
                    </span>
                    <p>
                        Organization profile information is managed by the
                        platform administrator.
                    </p>
                </div>

                <div className="organization-footer-actions">
                    {refreshError && (
                        <span
                            className="organization-refresh-error"
                            role="alert"
                        >
                            {refreshError}
                        </span>
                    )}

                    <button
                        type="button"
                        className="organization-button organization-button-secondary"
                        onClick={loadOrganization}
                        disabled={refreshing}
                    >
                        {refreshing ? (
                            <>
                                <span className="organization-button-spinner" />
                                Refreshing...
                            </>
                        ) : (
                            <>
                                <span aria-hidden="true">↻</span>
                                Refresh Details
                            </>
                        )}
                    </button>
                </div>
            </footer>
        </main>
    );
};

export default Organization;
