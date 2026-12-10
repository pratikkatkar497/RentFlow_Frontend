
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    AlertCircle,
    Building2,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Edit3,
    Hash,
    Home,
    LoaderCircle,
    Mail,
    MapPin,
    Phone,
    RefreshCw,
    ShieldCheck,
    UserRound,
    UserX,
    X
} from "lucide-react";

import {
    getTenantById,
    deactivateTenant
} from "../../../services/tenantService";

import "./TenantDetails.css";

const getTenantData = (response) => {
    let data = response?.data ?? response;

    // Support the API's common { data: ... } response wrapper.
    if (data?.data && typeof data.data === "object") {
        data = data.data;
    }

    return data;
};

const getErrorMessage = (err, fallback) =>
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback;

const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const getInitials = (firstName, lastName) => {
    const first = firstName?.trim()?.charAt(0) || "";
    const last = lastName?.trim()?.charAt(0) || "";

    return `${first}${last}`.toUpperCase() || "T";
};

const DetailItem = ({ icon: Icon, label, value, multiline = false }) => (
    <div className={`tenant-detail-item${multiline ? " is-multiline" : ""}`}>
        <span className="tenant-detail-label">
            {Icon && <Icon size={15} />}
            {label}
        </span>
        <strong title={value || undefined}>{value || "-"}</strong>
    </div>
);

const DetailSection = ({ icon: Icon, title, description, children }) => (
    <section className="tenant-details-card">
        <div className="tenant-section-header">
            <span className="tenant-section-icon">
                <Icon size={18} />
            </span>
            <div>
                <h2>{title}</h2>
                {description && <p>{description}</p>}
            </div>
        </div>
        <div className="tenant-detail-list">{children}</div>
    </section>
);

const TenantDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const [tenant, setTenant] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [deactivating, setDeactivating] = useState(false);
    const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
    const [successMessage, setSuccessMessage] = useState(
        location.state?.successMessage || ""
    );

    const requestIdRef = useRef(0);
    const deactivateLockRef = useRef(false);

    const loadTenant = useCallback(async ({ silent = false } = {}) => {
        const requestId = ++requestIdRef.current;

        if (silent) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await getTenantById(id);
            const tenantData = getTenantData(response);

            if (requestId !== requestIdRef.current) return;

            if (!tenantData || typeof tenantData !== "object") {
                setTenant(null);
                setError("Tenant information was not found.");
                return;
            }

            setTenant(tenantData);
        } catch (err) {
            if (requestId !== requestIdRef.current) return;

            console.error("Failed to load tenant:", err);
            setError(getErrorMessage(err, "Failed to load tenant."));
            setTenant(null);
        } finally {
            if (requestId === requestIdRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [id]);

    useEffect(() => {
        loadTenant();

        return () => {
            requestIdRef.current += 1;
        };
    }, [loadTenant]);

    const handleDeactivate = async () => {
        if (deactivateLockRef.current || deactivating) return;

        deactivateLockRef.current = true;
        setDeactivating(true);
        setError("");
        setSuccessMessage("");

        try {
            await deactivateTenant(id);

            setShowDeactivateConfirm(false);
            setSuccessMessage("Tenant deactivated successfully.");

            // Refresh the profile to display the latest server-side status.
            await loadTenant({ silent: true });
        } catch (err) {
            console.error("Failed to deactivate tenant:", err);
            setError(getErrorMessage(err, "Failed to deactivate tenant."));
        } finally {
            deactivateLockRef.current = false;
            setDeactivating(false);
        }
    };

    const fullName = useMemo(
        () => `${tenant?.firstName || ""} ${tenant?.lastName || ""}`.trim(),
        [tenant?.firstName, tenant?.lastName]
    );

    const status = String(tenant?.status || "UNKNOWN").toUpperCase();
    const isActive = status === "ACTIVE";
    const canEdit = status !== "INACTIVE";

    const propertyName =
        tenant?.propertyName ||
        tenant?.property?.propertyName ||
        tenant?.property?.name ||
        "-";

    const propertyId =
        tenant?.propertyId ??
        tenant?.property?.id ??
        tenant?.unit?.propertyId ??
        tenant?.unit?.property?.id ??
        "-";

    const unitNumber =
        tenant?.unitNumber ||
        tenant?.unit?.unitNumber ||
        tenant?.unit?.name ||
        "-";

    const moveInDate = tenant?.moveInDate || tenant?.lease?.startDate;

    if (loading) {
        return (
            <main className="tenant-details-page">
                <div className="tenant-details-loading">
                    <LoaderCircle size={30} className="tenant-details-spinner" />
                    <h2>Loading tenant details</h2>
                    <p>Please wait while we retrieve the tenant profile.</p>
                </div>
            </main>
        );
    }

    if (error && !tenant) {
        return (
            <main className="tenant-details-page">
                <div className="tenant-details-state-card">
                    <div className="tenant-state-icon tenant-state-icon-error">
                        <AlertCircle size={25} />
                    </div>
                    <h2>Unable to load tenant</h2>
                    <p>{error}</p>

                    <div className="tenant-details-error-actions">
                        <button
                            type="button"
                            className="tenant-details-primary-btn"
                            onClick={() => loadTenant()}
                        >
                            <RefreshCw size={16} />
                            Try Again
                        </button>
                        <button
                            type="button"
                            className="tenant-details-secondary-btn"
                            onClick={() => navigate("/tenants")}
                        >
                            Back to Tenants
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    if (!tenant) {
        return (
            <main className="tenant-details-page">
                <div className="tenant-details-state-card">
                    <div className="tenant-state-icon">
                        <UserRound size={25} />
                    </div>
                    <h2>Tenant not found</h2>
                    <p>The tenant may have been removed or is no longer accessible.</p>
                    <button
                        type="button"
                        className="tenant-details-primary-btn"
                        onClick={() => navigate("/tenants")}
                    >
                        <ArrowLeft size={16} />
                        Back to Tenants
                    </button>
                </div>
            </main>
        );
    }

    return (
        <main className="tenant-details-page">
            <div className="tenant-details-container">
                <header className="tenant-details-header">
                    <div className="tenant-details-heading">
                        <button
                            type="button"
                            className="tenant-back-btn"
                            onClick={() => navigate("/tenants")}
                        >
                            <ArrowLeft size={17} />
                            Back to Tenants
                        </button>

                        <div>
                            <h1>Tenant Details</h1>
                            <p>View and manage this tenant's profile.</p>
                        </div>
                    </div>

                    <div className="tenant-details-actions">
                        <button
                            type="button"
                            className="tenant-refresh-btn"
                            onClick={() => loadTenant({ silent: true })}
                            disabled={refreshing || deactivating}
                            aria-label="Refresh tenant details"
                            title="Refresh details"
                        >
                            {refreshing ? (
                                <LoaderCircle size={17} className="tenant-details-spinner" />
                            ) : (
                                <RefreshCw size={17} />
                            )}
                        </button>

                        {isActive && (
                            <button
                                type="button"
                                className="tenant-deactivate-btn"
                                onClick={() => setShowDeactivateConfirm(true)}
                                disabled={deactivating}
                            >
                                <UserX size={16} />
                                Deactivate
                            </button>
                        )}

                        {canEdit && (
                            <button
                                type="button"
                                className="tenant-edit-btn"
                                onClick={() => navigate(`/tenants/${tenant.id}/edit`)}
                            >
                                <Edit3 size={16} />
                                Edit Tenant
                            </button>
                        )}
                    </div>
                </header>

                {error && (
                    <div className="tenant-details-alert" role="alert">
                        <AlertCircle size={18} />
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={() => setError("")}
                            aria-label="Dismiss error"
                        >
                            <X size={17} />
                        </button>
                    </div>
                )}

                {successMessage && (
                    <div className="tenant-details-success" role="status">
                        <CheckCircle2 size={18} />
                        <span>{successMessage}</span>
                        <button
                            type="button"
                            onClick={() => setSuccessMessage("")}
                            aria-label="Dismiss message"
                        >
                            <X size={17} />
                        </button>
                    </div>
                )}

                <section className="tenant-profile-card">
                    <div className="tenant-profile-main">
                        <div className="tenant-profile-avatar">
                            {getInitials(tenant.firstName, tenant.lastName)}
                        </div>

                        <div className="tenant-profile-info">
                            <div className="tenant-profile-name-row">
                                <h2>{fullName || "Tenant"}</h2>
                                <span className={`tenant-detail-status ${status.toLowerCase()}`}>
                                    <span className="tenant-status-dot" />
                                    {status}
                                </span>
                            </div>

                            <div className="tenant-profile-meta">
                                <span>
                                    <Hash size={14} />
                                    Tenant ID: {tenant.id ?? id}
                                </span>
                                {tenant.email && (
                                    <span>
                                        <Mail size={14} />
                                        {tenant.email}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="tenant-profile-side">
                        <span className="tenant-profile-side-label">Account status</span>
                        <strong>{isActive ? "Currently active" : status}</strong>
                        <span className="tenant-profile-side-caption">
                            {isActive
                                ? "Tenant account is active."
                                : "Review this tenant's current status."}
                        </span>
                    </div>
                </section>

                <div className="tenant-details-grid">
                    <DetailSection
                        icon={UserRound}
                        title="Personal Information"
                        description="Tenant identity and personal details"
                    >
                        <DetailItem
                            icon={UserRound}
                            label="First Name"
                            value={tenant.firstName}
                        />
                        <DetailItem
                            icon={UserRound}
                            label="Last Name"
                            value={tenant.lastName}
                        />
                        <DetailItem
                            icon={UserRound}
                            label="Gender"
                            value={tenant.gender}
                        />
                        <DetailItem
                            icon={CalendarDays}
                            label="Move-in Date"
                            value={formatDate(moveInDate)}
                        />
                    </DetailSection>

                    <DetailSection
                        icon={Phone}
                        title="Contact Information"
                        description="Contact details for communication"
                    >
                        <DetailItem
                            icon={Mail}
                            label="Email Address"
                            value={tenant.email}
                        />
                        <DetailItem
                            icon={Phone}
                            label="Phone Number"
                            value={tenant.phone}
                        />
                        <DetailItem
                            icon={Phone}
                            label="Emergency Contact"
                            value={tenant.emergencyContact}
                        />
                        <DetailItem
                            icon={MapPin}
                            label="Permanent Address"
                            value={tenant.permanentAddress}
                            multiline
                        />
                    </DetailSection>

                    <DetailSection
                        icon={Building2}
                        title="Property & Unit"
                        description="Current property assignment"
                    >
                        <DetailItem
                            icon={Building2}
                            label="Property Name"
                            value={propertyName}
                        />
                        <DetailItem
                            icon={Hash}
                            label="Property ID"
                            value={propertyId === "-" ? "-" : String(propertyId)}
                        />
                        <DetailItem
                            icon={Home}
                            label="Unit"
                            value={unitNumber}
                        />
                        <DetailItem
                            icon={MapPin}
                            label="Property Address"
                            value={
                                tenant?.propertyAddress ||
                                tenant?.property?.address ||
                                tenant?.property?.fullAddress
                            }
                            multiline
                        />
                    </DetailSection>

                    <DetailSection
                        icon={BriefcaseIcon}
                        title="Professional Information"
                        description="Employment details provided by the tenant"
                    >
                        <DetailItem
                            icon={BriefcaseIcon}
                            label="Occupation"
                            value={tenant.occupation}
                        />
                        <DetailItem
                            icon={Building2}
                            label="Company"
                            value={tenant.companyName}
                        />
                        <DetailItem
                            icon={ShieldCheck}
                            label="Aadhaar Number"
                            value={tenant.aadhaarNumber}
                        />
                    </DetailSection>

                    <DetailSection
                        icon={ShieldCheck}
                        title="Account Information"
                        description="Tenant account and record details"
                    >
                        <DetailItem
                            icon={Hash}
                            label="Tenant ID"
                            value={tenant.id ?? id}
                        />
                        <DetailItem
                            icon={Hash}
                            label="User ID"
                            value={tenant.userId}
                        />
                        <DetailItem
                            icon={Clock3}
                            label="Created On"
                            value={formatDate(tenant.createdAt)}
                        />
                        <DetailItem
                            icon={Clock3}
                            label="Last Updated"
                            value={formatDate(tenant.updatedAt)}
                        />
                    </DetailSection>

                    <DetailSection
                        icon={CheckCircle2}
                        title="Tenant Status"
                        description="Current tenant account state"
                    >
                        <div className="tenant-detail-item">
                            <span className="tenant-detail-label">
                                <ShieldCheck size={15} />
                                Current Status
                            </span>
                            <span className={`tenant-detail-status ${status.toLowerCase()}`}>
                                <span className="tenant-status-dot" />
                                {status}
                            </span>
                        </div>
                        <DetailItem
                            icon={CalendarDays}
                            label="Move-in Date"
                            value={formatDate(moveInDate)}
                        />
                    </DetailSection>
                </div>

                <div className="tenant-details-footer">
                    <span>
                        <ShieldCheck size={15} />
                        Tenant information is managed securely within RentFlow.
                    </span>
                    <span>Tenant #{tenant.id ?? id}</span>
                </div>
            </div>

            {showDeactivateConfirm && (
                <div
                    className="tenant-confirm-overlay"
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !deactivating
                        ) {
                            setShowDeactivateConfirm(false);
                        }
                    }}
                >
                    <section
                        className="tenant-confirm-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="tenant-confirm-title"
                    >
                        <div className="tenant-confirm-icon">
                            <UserX size={23} />
                        </div>

                        <button
                            type="button"
                            className="tenant-confirm-close"
                            onClick={() => setShowDeactivateConfirm(false)}
                            disabled={deactivating}
                            aria-label="Close confirmation"
                        >
                            <X size={18} />
                        </button>

                        <h2 id="tenant-confirm-title">Deactivate Tenant?</h2>
                        <p className="tenant-confirm-description">
                            Are you sure you want to deactivate{" "}
                            <strong>{fullName || "this tenant"}</strong>?
                        </p>

                        <p className="tenant-confirm-warning">
                            This will make the assigned property available
                            and disable the tenant's login account.
                        </p>

                        <div className="tenant-confirm-actions">
                            <button
                                type="button"
                                className="tenant-confirm-cancel"
                                onClick={() => setShowDeactivateConfirm(false)}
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
                                {deactivating ? (
                                    <>
                                        <LoaderCircle
                                            size={16}
                                            className="tenant-details-spinner"
                                        />
                                        Deactivating...
                                    </>
                                ) : (
                                    <>
                                        <UserX size={16} />
                                        Yes, Deactivate
                                    </>
                                )}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
};

// Keep the icon reference local to the detail section.
function BriefcaseIcon(props) {
    return <Building2 {...props} />;
}

export default TenantDetails;
