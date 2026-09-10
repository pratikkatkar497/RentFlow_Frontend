import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    getTenantById,
    deactivateTenant
} from "../../../services/tenantService";

import "./TenantDetails.css";

const TenantDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [tenant, setTenant] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [deactivating, setDeactivating] = useState(false);
const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);

    useEffect(() => {
        loadTenant();
    }, [id]);

    const handleDeactivate = async () => {
    try {
        setDeactivating(true);
        setError("");

        await deactivateTenant(id);

        setShowDeactivateConfirm(false);

        // Reload updated tenant
        await loadTenant();

    } catch (err) {
        console.error("Failed to deactivate tenant:", err);

        setError(
            err.response?.data?.message ||
            "Failed to deactivate tenant."
        );
    } finally {
        setDeactivating(false);
    }
};

    const loadTenant = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getTenantById(id);

            console.log("GET /tenants/" + id + " response:", response);

            const tenantData = response?.data || response;

            setTenant(tenantData);

        } catch (err) {
            console.error("Failed to load tenant:", err);

            setError(
                err.response?.data?.message ||
                "Failed to load tenant."
            );

            setTenant(null);

        } finally {
            setLoading(false);
        }
    };

    const formatDate = (date) => {
        if (!date) {
            return "-";
        }

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    if (loading) {
        return (
            <div className="tenant-details-page">
                <div className="tenant-details-loading">
                    Loading tenant details...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="tenant-details-page">

                <div className="tenant-details-error">
                    <h3>Unable to load tenant</h3>

                    <p>{error}</p>

                    <div className="tenant-details-error-actions">
                        <button
                            type="button"
                            onClick={loadTenant}
                        >
                            Retry
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate("/tenants")}
                        >
                            Back to Tenants
                        </button>
                    </div>
                </div>

            </div>
        );
    }

    if (!tenant) {
        return (
            <div className="tenant-details-page">

                <div className="tenant-details-error">
                    <h3>Tenant not found</h3>

                    <button
                        type="button"
                        onClick={() => navigate("/tenants")}
                    >
                        Back to Tenants
                    </button>
                </div>

            </div>
        );
    }

    const fullName =
        `${tenant.firstName || ""} ${tenant.lastName || ""}`.trim();

    return (
        <div className="tenant-details-page">

            {/* =========================
                HEADER
            ========================= */}

            <div className="tenant-details-header">

                <button
                    type="button"
                    className="tenant-back-btn"
                    onClick={() => navigate("/tenants")}
                >
                    ← Back to Tenants
                </button>

               <div className="tenant-details-actions">

    {tenant.status === "ACTIVE" && (
        <button
            type="button"
            className="tenant-deactivate-btn"
            onClick={() => setShowDeactivateConfirm(true)}
        >
            Deactivate Tenant
        </button>
    )}

    {tenant.status !== "INACTIVE" && (
        <button
            type="button"
            className="tenant-edit-btn"
            onClick={() => navigate(`/tenants/${tenant.id}/edit`)}
        >
            Edit Tenant
        </button>
    )}

</div>

            </div>

            {/* =========================
                PROFILE
            ========================= */}

            <div className="tenant-profile-card">

                <div className="tenant-profile-avatar">
                    {tenant.firstName
                        ?.charAt(0)
                        .toUpperCase() || "T"}
                </div>

                <div className="tenant-profile-info">

                    <div className="tenant-profile-name-row">

                        <h1>{fullName || "Tenant"}</h1>

                        <span
                            className={`tenant-detail-status ${
                                tenant.status?.toLowerCase()
                            }`}
                        >
                            {tenant.status || "UNKNOWN"}
                        </span>

                    </div>

                    <p>
                        Tenant #{tenant.id}
                    </p>

                </div>

            </div>

            {/* =========================
                INFORMATION
            ========================= */}

            <div className="tenant-details-grid">

                {/* Contact Information */}

                <section className="tenant-details-card">

                    <div className="tenant-section-header">
                        <h2>Contact Information</h2>
                    </div>

                    <div className="tenant-detail-list">

                        <div className="tenant-detail-item">
                            <span>Email</span>
                            <strong>
                                {tenant.email || "-"}
                            </strong>
                        </div>

                        <div className="tenant-detail-item">
                            <span>Phone</span>
                            <strong>
                                {tenant.phone || "-"}
                            </strong>
                        </div>

                    </div>

                </section>

                {/* Property Information */}

                <section className="tenant-details-card">

                    <div className="tenant-section-header">
                        <h2>Property Information</h2>
                    </div>

                    <div className="tenant-detail-list">

                        <div className="tenant-detail-item">
                            <span>Property ID</span>
                            <strong>
                                {tenant.propertyId || "-"}
                            </strong>
                        </div>

                        <div className="tenant-detail-item">
                            <span>Property Name</span>
                            <strong>
                                {tenant.propertyName || "-"}
                            </strong>
                        </div>

                    </div>

                </section>

                {/* Tenant Status */}

                <section className="tenant-details-card">

                    <div className="tenant-section-header">
                        <h2>Tenant Status</h2>
                    </div>

                    <div className="tenant-detail-list">

                        <div className="tenant-detail-item">
                            <span>Status</span>

                            <span
                                className={`tenant-detail-status ${
                                    tenant.status?.toLowerCase()
                                }`}
                            >
                                {tenant.status || "UNKNOWN"}
                            </span>
                        </div>

                        <div className="tenant-detail-item">
                            <span>Tenant ID</span>
                            <strong>
                                #{tenant.id}
                            </strong>
                        </div>

                    </div>

                </section>

                {/* Account Information */}

                <section className="tenant-details-card">

                    <div className="tenant-section-header">
                        <h2>Account Information</h2>
                    </div>

                    <div className="tenant-detail-list">

                        <div className="tenant-detail-item">
                            <span>User ID</span>
                            <strong>
                                {tenant.userId || "-"}
                            </strong>
                        </div>

                        <div className="tenant-detail-item">
                            <span>Created</span>
                            <strong>
                                {formatDate(tenant.createdAt)}
                            </strong>
                        </div>

                    </div>

                </section>

            </div>
{showDeactivateConfirm && (
    <div className="tenant-confirm-overlay">

        <div className="tenant-confirm-dialog">

            <h2>Deactivate Tenant?</h2>

            <p>
                Are you sure you want to deactivate{" "}
                <strong>
                    {tenant.firstName} {tenant.lastName}
                </strong>
                ?
            </p>

            <p className="tenant-confirm-warning">
                This will make the assigned property available
                and disable the tenant's login account.
            </p>

            <div className="tenant-confirm-actions">

                <button
                    type="button"
                    className="tenant-confirm-cancel"
                    onClick={() =>
                        setShowDeactivateConfirm(false)
                    }
                    disabled={deactivating}
                >
                    Cancel
                </button>

                <button
                    type="button"
                    className="tenant-confirm-deactivate"
                    onClick={handleDeactivate}
                    disabled={deactivating}
                >
                    {deactivating
                        ? "Deactivating..."
                        : "Yes, Deactivate"}
                </button>

            </div>

        </div>

    </div>
)}
        </div>
    );
};

export default TenantDetails;