
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    ArrowRight,
    Building2,
    CalendarDays,
    CheckCircle2,
    CreditCard,
    Home,
    IndianRupee,
    KeyRound,
    Loader2,
    Mail,
    MapPin,
    Phone,
    RefreshCw,
    ShieldCheck,
    User,
    Users,
    AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { getMyProfile } from "../../services/profileService";
import { getMyProperty } from "../../services/propertyService";
import { getMyActiveLease } from "../../services/leaseService";

import "./Profile.css";

const getApiData = (response) => {
    if (!response) return null;
    if (response.success === false) {
        throw new Error(response.message || "The request could not be completed.");
    }

    return response.data ?? response;
};
const hasProfileRef = useRef(false);
const formatRole = (role) => {
    if (!role) return "User";

    return String(role)
        .toLowerCase()
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
};

const formatCurrency = (value) => {
    if (value === null || value === undefined || value === "") return "—";

    const amount = Number(value);
    if (!Number.isFinite(amount)) return "—";

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(amount);
};

const parseDateOnly = (value) => {
    if (!value) return null;

    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
    if (!match) return null;

    const [, year, month, day] = match;
    const date = new Date(Number(year), Number(month) - 1, Number(day));

    return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value) => {
    const date = parseDateOnly(value);
    if (!date) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getInitials = (profile) => {
    const first = profile?.firstName?.trim()?.charAt(0) || "";
    const last = profile?.lastName?.trim()?.charAt(0) || "";
    return `${first}${last}`.toUpperCase() || "U";
};

const ProfileInfoItem = ({ icon: Icon, label, value }) => (
    <div className="profile-information-item">
        <span className="profile-information-icon">
            <Icon size={17} />
        </span>
        <div className="profile-information-copy">
            <span>{label}</span>
            <strong title={value || undefined}>{value || "—"}</strong>
        </div>
    </div>
);

const SectionHeader = ({ icon: Icon, title, description, action }) => (
    <div className="profile-card-header">
        <div className="profile-card-heading">
            {Icon && (
                <span className="profile-section-icon">
                    <Icon size={19} />
                </span>
            )}
            <div>
                <h2>{title}</h2>
                <p>{description}</p>
            </div>
        </div>
        {action}
    </div>
);

const LoadingState = () => (
    <main className="profile-page">
        <div className="profile-loading-heading">
            <span className="profile-skeleton skeleton-eyebrow" />
            <span className="profile-skeleton skeleton-title" />
            <span className="profile-skeleton skeleton-subtitle" />
        </div>

        <div className="profile-loading-grid">
            <section className="profile-card profile-skeleton-card">
                <span className="profile-skeleton skeleton-avatar" />
                <span className="profile-skeleton skeleton-line wide" />
                <span className="profile-skeleton skeleton-line" />
                <span className="profile-skeleton skeleton-line" />
                <span className="profile-skeleton skeleton-line wide" />
            </section>
            <section className="profile-card profile-skeleton-card">
                <span className="profile-skeleton skeleton-section-title" />
                <span className="profile-skeleton skeleton-line wide" />
                <span className="profile-skeleton skeleton-line" />
                <span className="profile-skeleton skeleton-line wide" />
            </section>
        </div>
    </main>
);

const Profile = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [profile, setProfile] = useState(null);
    const [property, setProperty] = useState(null);
    const [lease, setLease] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);

    const role = profile?.role || user?.role;
    const isTenant = role === "TENANT";
    const isOwner = role === "OWNER";
    const isManager = role === "MANAGER";

    const loadProfile = useCallback(async (isRefresh = false) => {
        const requestId = ++requestIdRef.current;

        if (isRefresh && hasProfileRef.current) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const profileResponse = await getMyProfile();
            const profileData = getApiData(profileResponse);

            if (!profileData || typeof profileData !== "object") {
                throw new Error("Unable to load profile information.");
            }

            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            setProfile(profileData);
            hasProfileRef.current = true;
            if (profileData.role === "TENANT") {
                const [propertyResult, leaseResult] = await Promise.allSettled([
                    getMyProperty(),
                    getMyActiveLease(),
                ]);

                if (!mountedRef.current || requestId !== requestIdRef.current) {
                    return;
                }

                setProperty(
                    propertyResult.status === "fulfilled"
                        ? getApiDataSafely(propertyResult.value)
                        : null
                );

                setLease(
                    leaseResult.status === "fulfilled"
                        ? getApiDataSafely(leaseResult.value)
                        : null
                );
            } else {
                setProperty(null);
                setLease(null);
            }
        } catch (err) {
            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            if (err?.response?.status === 401) {
                setError("Your session has expired. Please log in again.");
            } else if (err?.response?.status === 403) {
                setError("You are not authorized to access this profile.");
            } else {
                setError(
                    err?.response?.data?.message ||
                    err?.message ||
                    "Unable to load your profile. Please try again."
                );
            }
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        loadProfile();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [loadProfile]);

    const handleEditProfile = () => {
        navigate(
            role === "TENANT"
                ? "/settings/tenant/profile/edit"
                : "/settings/profile/edit"
        );
    };

    const handleChangePassword = () => {
        navigate(
            role === "TENANT"
                ? "/settings/tenant/profile/change-password"
                : "/settings/profile/change-password"
        );
    };

    const daysRemaining = useMemo(() => {
        const endDate = parseDateOnly(lease?.endDate);
        if (!endDate) return null;

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        endDate.setHours(0, 0, 0, 0);

        return Math.ceil((endDate.getTime() - today.getTime()) / 86400000);
    }, [lease?.endDate]);

    const leaseStatus = useMemo(() => {
        if (!lease) {
            return { label: "No Active Lease", tone: "neutral" };
        }

        if (lease.status === "ACTIVE") {
            if (daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 30) {
                return { label: "Expiring Soon", tone: "warning" };
            }
            return { label: "Active", tone: "success" };
        }

        if (lease.status === "TERMINATED" || lease.status === "EXPIRED") {
            return { label: formatRole(lease.status), tone: "danger" };
        }

        return { label: formatRole(lease.status), tone: "neutral" };
    }, [lease, daysRemaining]);

    const leaseProgress = useMemo(() => {
        if (daysRemaining === null) return 0;
        if (daysRemaining < 0) return 100;

        return Math.max(5, Math.min(100, 100 - (daysRemaining / 365) * 100));
    }, [daysRemaining]);

    if (loading && !profile) {
        return <LoadingState />;
    }

    if (!profile && error) {
        return (
            <main className="profile-page">
                <section className="profile-state-card">
                    <span className="profile-state-icon error">
                        <AlertCircle size={25} />
                    </span>
                    <h2>Unable to load your profile</h2>
                    <p>{error}</p>
                    <button
                        type="button"
                        className="profile-primary-button"
                        onClick={() => loadProfile()}
                    >
                        <RefreshCw size={16} />
                        Try again
                    </button>
                </section>
            </main>
        );
    }

    if (!profile) {
        return (
            <main className="profile-page">
                <section className="profile-state-card">
                    <span className="profile-state-icon">
                        <User size={25} />
                    </span>
                    <h2>Profile not found</h2>
                    <p>We couldn't find your profile information.</p>
                    <button
                        type="button"
                        className="profile-primary-button"
                        onClick={() => loadProfile()}
                    >
                        <RefreshCw size={16} />
                        Try again
                    </button>
                </section>
            </main>
        );
    }

    return (
        <main className="profile-page">
            <header className="profile-page-header">
                <div className="profile-heading-copy">
                    <div className="profile-breadcrumb">
                        <span>Account</span>
                        <span>/</span>
                        <strong>Profile</strong>
                    </div>
                    <h1>My Profile</h1>
                    <p>View and manage your personal account information.</p>
                </div>

                <div className="profile-header-actions">
                    <button
                        type="button"
                        className="profile-secondary-button"
                        onClick={() => loadProfile(true)}
                        disabled={refreshing}
                    >
                        {refreshing ? (
                            <Loader2 size={17} className="profile-spinner" />
                        ) : (
                            <RefreshCw size={17} />
                        )}
                        {refreshing ? "Refreshing" : "Refresh"}
                    </button>
                    <button
                        type="button"
                        className="profile-primary-button"
                        onClick={handleEditProfile}
                    >
                        <User size={16} />
                        Edit Profile
                    </button>
                </div>
            </header>

            {error && (
                <div className="profile-alert error" role="alert">
                    <AlertCircle size={17} />
                    <span>{error}</span>
                    <button type="button" onClick={() => loadProfile(true)}>
                        Retry
                    </button>
                </div>
            )}

            <div className="profile-main-grid">
                <section className="profile-card profile-identity-card">
                    <div className="profile-identity">
                        <div className="profile-avatar">{getInitials(profile)}</div>
                        <div className="profile-identity-info">
                            <h2>
                                {[profile.firstName, profile.lastName]
                                    .filter(Boolean)
                                    .join(" ") || "RentFlow User"}
                            </h2>
                            <span className="profile-role">{formatRole(profile.role)}</span>
                            <span className="profile-email">{profile.email || "—"}</span>
                        </div>
                    </div>

                    <div className={`profile-account-status ${profile.enabled ? "active" : "inactive"}`}>
                        <span />
                        {profile.enabled ? "Account Active" : "Account Inactive"}
                    </div>

                    <div className="profile-security-card">
                        <span className="profile-security-icon">
                            <ShieldCheck size={20} />
                        </span>
                        <div>
                            <strong>Account Security</strong>
                            <p>Your account is protected with secure authentication.</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="profile-change-password-button"
                        onClick={handleChangePassword}
                    >
                        <KeyRound size={16} />
                        Change Password
                        <ArrowRight size={16} />
                    </button>
                </section>

                <section className="profile-card profile-personal-card">
                    <SectionHeader
                        title="Personal Information"
                        description="Your basic account information"
                    />
                    <div className="profile-information-grid">
                        <ProfileInfoItem
                            icon={User}
                            label="First Name"
                            value={profile.firstName}
                        />
                        <ProfileInfoItem
                            icon={User}
                            label="Last Name"
                            value={profile.lastName}
                        />
                        <ProfileInfoItem
                            icon={Mail}
                            label="Email Address"
                            value={profile.email}
                        />
                        <ProfileInfoItem
                            icon={Phone}
                            label="Phone Number"
                            value={profile.phone}
                        />
                    </div>
                </section>

                <section className="profile-card profile-account-card">
                    <SectionHeader
                        title="Account Information"
                        description="Your RentFlow account details"
                        icon={ShieldCheck}
                    />
                    <div className="profile-account-list">
                        <div className="profile-account-row">
                            <span>Role</span>
                            <span className="profile-role-badge">{formatRole(profile.role)}</span>
                        </div>
                        <div className="profile-account-row">
                            <span>Account Status</span>
                            <strong className={`profile-account-value-status ${profile.enabled ? "active" : "inactive"}`}>
                                <i />
                                {profile.enabled ? "Active" : "Inactive"}
                            </strong>
                        </div>
                        <div className="profile-account-row">
                            <span>Organization</span>
                            <strong>{profile.organizationName || "—"}</strong>
                        </div>
                        <div className="profile-account-row">
                            <span>Account ID</span>
                            <strong>#{profile.id ?? "—"}</strong>
                        </div>
                    </div>
                </section>
            </div>

            {isTenant && (
                <section className="profile-tenant-section">
                    <div className="profile-section-heading">
                        <div>
                            <span className="profile-section-eyebrow">TENANT ACCOUNT</span>
                            <h2>Rental Information</h2>
                            <p>Your current property and lease details.</p>
                        </div>
                    </div>

                    <div className="profile-tenant-grid">
                        <section className="profile-card">
                            <SectionHeader
                                icon={Home}
                                title="Current Property"
                                description="Your assigned rental property"
                            />

                            {property ? (
                                <div className="profile-rental-content">
                                    <div className="profile-rental-property-name">
                                        <h3>{property.propertyName || "Property"}</h3>
                                        {property.propertyType && (
                                            <span>{formatRole(property.propertyType)}</span>
                                        )}
                                    </div>

                                    <div className="profile-rental-address">
                                        <MapPin size={18} />
                                        <div>
                                            <strong>{property.addressLine1 || "Address not available"}</strong>
                                            {property.addressLine2 && <span>{property.addressLine2}</span>}
                                            <span>
                                                {[property.city, property.state]
                                                    .filter(Boolean)
                                                    .join(", ") || "—"}
                                            </span>
                                            {property.postalCode && <span>{property.postalCode}</span>}
                                        </div>
                                    </div>

                                    <div className="profile-rental-stats">
                                        <div>
                                            <span>Monthly Rent</span>
                                            <strong>{formatCurrency(property.monthlyRent)}</strong>
                                        </div>
                                        <div>
                                            <span>Bedrooms</span>
                                            <strong>{property.bedrooms ?? "—"}</strong>
                                        </div>
                                        <div>
                                            <span>Bathrooms</span>
                                            <strong>{property.bathrooms ?? "—"}</strong>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        className="profile-link-button"
                                        onClick={() => navigate("/tenant/property")}
                                    >
                                        View Property <ArrowRight size={16} />
                                    </button>
                                </div>
                            ) : (
                                <div className="profile-no-rental-state">
                                    <span><Home size={23} /></span>
                                    <h3>No Property Assigned</h3>
                                    <p>You currently don't have an assigned rental property.</p>
                                </div>
                            )}
                        </section>

                        <section className="profile-card">
                            <SectionHeader
                                icon={CalendarDays}
                                title="Active Lease"
                                description="Your current lease agreement"
                                action={
                                    lease && (
                                        <span className={`profile-status-badge ${leaseStatus.tone}`}>
                                            {leaseStatus.label}
                                        </span>
                                    )
                                }
                            />

                            {lease ? (
                                <div className="profile-lease-content">
                                    <div className="profile-lease-property">
                                        <Building2 size={18} />
                                        <div>
                                            <span>Property</span>
                                            <strong>{lease.propertyName || "—"}</strong>
                                        </div>
                                    </div>

                                    <div className="profile-lease-dates">
                                        <div>
                                            <span>Start Date</span>
                                            <strong>{formatDate(lease.startDate)}</strong>
                                        </div>
                                        <div>
                                            <span>End Date</span>
                                            <strong>{formatDate(lease.endDate)}</strong>
                                        </div>
                                    </div>

                                    <div className="profile-lease-financial">
                                        <div>
                                            <span className="profile-financial-icon"><IndianRupee size={16} /></span>
                                            <div>
                                                <span>Monthly Rent</span>
                                                <strong>{formatCurrency(lease.monthlyRent)}</strong>
                                            </div>
                                        </div>
                                        <div>
                                            <span className="profile-financial-icon"><CreditCard size={16} /></span>
                                            <div>
                                                <span>Security Deposit</span>
                                                <strong>{formatCurrency(lease.securityDeposit)}</strong>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="profile-lease-validity">
                                        <div className="profile-lease-validity-header">
                                            <span>Lease Validity</span>
                                            <strong>
                                                {daysRemaining === null
                                                    ? "—"
                                                    : daysRemaining < 0
                                                        ? "Expired"
                                                        : daysRemaining === 0
                                                            ? "Ends Today"
                                                            : `${daysRemaining} day${daysRemaining === 1 ? "" : "s"} remaining`}
                                            </strong>
                                        </div>
                                        <div className="profile-progress">
                                            <div
                                                className="profile-progress-bar"
                                                style={{ width: `${leaseProgress}%` }}
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        className="profile-link-button"
                                        onClick={() => navigate("/tenant/lease")}
                                    >
                                        View Lease <ArrowRight size={16} />
                                    </button>
                                </div>
                            ) : (
                                <div className="profile-no-rental-state">
                                    <span><CalendarDays size={23} /></span>
                                    <h3>No Active Lease</h3>
                                    <p>You currently don't have an active lease agreement.</p>
                                </div>
                            )}
                        </section>
                    </div>

                    <section className="profile-card profile-tenant-actions">
                        <SectionHeader
                            icon={Users}
                            title="Tenant Quick Actions"
                            description="Quick access to your rental management features"
                        />
                        <div className="profile-quick-actions">
                            <button type="button" onClick={() => navigate("/tenant/property")}>
                                <Home size={18} />
                                <span>My Property</span>
                                <ArrowRight size={15} />
                            </button>
                            <button type="button" onClick={() => navigate("/tenant/lease")}>
                                <CalendarDays size={18} />
                                <span>My Lease</span>
                                <ArrowRight size={15} />
                            </button>
                            <button type="button" onClick={() => navigate("/tenant/payments")}>
                                <CreditCard size={18} />
                                <span>My Payments</span>
                                <ArrowRight size={15} />
                            </button>
                            <button type="button" onClick={() => navigate("/tenant/maintenance")}>
                                <Building2 size={18} />
                                <span>Maintenance</span>
                                <ArrowRight size={15} />
                            </button>
                        </div>
                    </section>
                </section>
            )}

            {(isOwner || isManager) && (
                <section className="profile-card profile-role-information">
                    <SectionHeader
                        icon={Building2}
                        title={isOwner ? "Owner Information" : "Manager Information"}
                        description="Your role and organization access"
                    />
                    <div className="profile-role-information-content">
                        <div className="profile-role-info-item">
                            <ShieldCheck size={19} />
                            <div>
                                <span>Access Level</span>
                                <strong>{isOwner ? "Property Owner" : "Property Manager"}</strong>
                            </div>
                        </div>
                        <div className="profile-role-info-item">
                            <Building2 size={19} />
                            <div>
                                <span>Organization</span>
                                <strong>{profile.organizationName || "—"}</strong>
                            </div>
                        </div>
                    </div>
                </section>
            )}
        </main>
    );
};

const getApiDataSafely = (response) => {
    try {
        return getApiData(response);
    } catch {
        return null;
    }
};

export default Profile;
