import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle,
  CreditCard,
  Edit3,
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
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { getMyProfile } from "../../services/profileService";
import { getMyProperty } from "../../services/propertyService";
import { getMyActiveLease } from "../../services/leaseService";

import "./Profile.css";

const Profile = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [property, setProperty] = useState(null);
  const [lease, setLease] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  const isTenant = user?.role === "TENANT";
  const isOwner = user?.role === "OWNER";
  const isManager = user?.role === "MANAGER";

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setError("");

    if (!profile) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const profileResponse = await getMyProfile();

      if (
        !profileResponse ||
        !profileResponse.success ||
        !profileResponse.data
      ) {
        throw new Error(profileResponse?.message || "Unable to load profile.");
      }

      const profileData = profileResponse.data;

      setProfile(profileData);

      /*
       * Tenant-only information.
       *
       * We intentionally do not call tenant APIs
       * for OWNER or MANAGER.
       */
      if (profileData.role === "TENANT") {
        const [propertyResult, leaseResult] = await Promise.allSettled([
          getMyProperty(),
          getMyActiveLease(),
        ]);

        if (
          propertyResult.status === "fulfilled" &&
          propertyResult.value?.success
        ) {
          setProperty(propertyResult.value.data || null);
        } else {
          setProperty(null);
        }

        if (leaseResult.status === "fulfilled" && leaseResult.value?.success) {
          setLease(leaseResult.value.data || null);
        } else {
          setLease(null);
        }
      } else {
        setProperty(null);
        setLease(null);
      }
    } catch (err) {
      if (err.response?.status === 401) {
        setError("Your session has expired. Please login again.");
      } else if (err.response?.status === 403) {
        setError("You are not authorized to access this profile.");
      } else {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load profile.",
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleEditProfile = () => {
    if (profile?.role === "TENANT") {
      navigate("/settings/tenant/profile/edit");
    } else {
      navigate("/settings/profile/edit");
    }
  };

  const handleChangePassword = () => {
    if (profile?.role === "TENANT") {
      navigate("/settings/tenant/profile/change-password");
    } else {
      navigate("/settings/profile/change-password");
    }
  };

  const formatRole = (role) => {
    if (!role) {
      return "User";
    }

    return role
      .toLowerCase()
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const getInitials = () => {
    const first = profile?.firstName?.trim()?.charAt(0) || "";

    const last = profile?.lastName?.trim()?.charAt(0) || "";

    return `${first}${last}`.toUpperCase() || "U";
  };

  const formatCurrency = (value) => {
    if (value === null || value === undefined || value === "") {
      return "—";
    }

    const number = Number(value);

    if (Number.isNaN(number)) {
      return "—";
    }

    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(number);
  };

  const formatDate = (date) => {
    if (!date) {
      return "—";
    }

    const parts = date.split("-");

    if (parts.length !== 3) {
      return "—";
    }

    const [year, month, day] = parts;

    const parsedDate = new Date(Number(year), Number(month) - 1, Number(day));

    if (Number.isNaN(parsedDate.getTime())) {
      return "—";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getDaysRemaining = () => {
    if (!lease?.endDate) {
      return null;
    }

    const parts = lease.endDate.split("-");

    if (parts.length !== 3) {
      return null;
    }

    const [year, month, day] = parts;

    const endDate = new Date(Number(year), Number(month) - 1, Number(day));

    const today = new Date();

    today.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);

    return Math.ceil(
      (endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    );
  };

  const daysRemaining = getDaysRemaining();

  const getLeaseStatus = () => {
    if (!lease) {
      return {
        label: "No Active Lease",
        className: "profile-status-neutral",
      };
    }

    if (lease.status === "ACTIVE") {
      if (daysRemaining !== null && daysRemaining <= 30 && daysRemaining >= 0) {
        return {
          label: "Expiring Soon",
          className: "profile-status-warning",
        };
      }

      return {
        label: "Active",
        className: "profile-status-success",
      };
    }

    if (lease.status === "TERMINATED") {
      return {
        label: "Terminated",
        className: "profile-status-danger",
      };
    }

    if (lease.status === "EXPIRED") {
      return {
        label: "Expired",
        className: "profile-status-danger",
      };
    }

    return {
      label: formatRole(lease.status),
      className: "profile-status-neutral",
    };
  };

  const leaseStatus = getLeaseStatus();

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-loading-header">
          <div className="profile-skeleton skeleton-small"></div>
          <div className="profile-skeleton skeleton-title"></div>
          <div className="profile-skeleton skeleton-subtitle"></div>
        </div>

        <div className="profile-loading-grid">
          <div className="profile-card">
            <div className="profile-skeleton profile-skeleton-avatar"></div>
            <div className="profile-skeleton skeleton-line"></div>
            <div className="profile-skeleton skeleton-line"></div>
            <div className="profile-skeleton skeleton-line"></div>
            <div className="profile-skeleton skeleton-line"></div>
          </div>

          <div className="profile-card">
            <div className="profile-skeleton skeleton-section-title"></div>
            <div className="profile-skeleton skeleton-line"></div>
            <div className="profile-skeleton skeleton-line"></div>
            <div className="profile-skeleton skeleton-line"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="profile-page">
        <div className="profile-state-card">
          <div className="profile-state-icon error">!</div>

          <h2>Unable to Load Profile</h2>

          <p>{error}</p>

          <button
            type="button"
            className="profile-primary-button"
            onClick={fetchProfile}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="profile-page">
        <div className="profile-state-card">
          <div className="profile-state-icon">
            <User size={24} />
          </div>

          <h2>Profile Not Found</h2>

          <p>We couldn't find your profile information.</p>

          <button
            type="button"
            className="profile-primary-button"
            onClick={fetchProfile}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      {/* =====================================================
                PAGE HEADER
            ====================================================== */}

      <div className="profile-page-header">
        <div>
          <div className="profile-breadcrumb">
            <span>Account</span>
            <span>/</span>
            <strong>Profile</strong>
          </div>

          <h1>My Profile</h1>

          <p>Manage your personal account information</p>
        </div>

        <div className="profile-header-actions">
          <button
            type="button"
            className="profile-secondary-button"
            onClick={fetchProfile}
            disabled={refreshing}
          >
            {refreshing ? (
              <Loader2 size={17} className="profile-spinner" />
            ) : (
              <RefreshCw size={17} />
            )}
            Refresh
          </button>

          <button
            type="button"
            className="profile-primary-button"
            onClick={handleEditProfile}
          >
            Edit Profile
          </button>
        </div>
      </div>

      {/* =====================================================
                ERROR
            ====================================================== */}

      {error && (
        <div className="profile-alert error">
          <span className="profile-alert-icon">!</span>
          <span>{error}</span>
        </div>
      )}

      {/* =====================================================
                PROFILE MAIN GRID
            ====================================================== */}

      <div className="profile-main-grid">
        {/* =================================================
                    PROFILE IDENTITY
                ================================================== */}

        <div className="profile-card profile-identity-card">
          <div className="profile-identity">
            <div className="profile-avatar">{getInitials()}</div>

            <div className="profile-identity-info">
              <h2>
                {profile.firstName} {profile.lastName}
              </h2>

              <span className="profile-role">{formatRole(profile.role)}</span>

              <span className="profile-email">{profile.email}</span>
            </div>
          </div>

          <div className="profile-account-status">
            <div
              className={`profile-status-indicator ${
                profile.enabled ? "active" : "inactive"
              }`}
            >
              <span></span>

              {profile.enabled ? "Account Active" : "Account Inactive"}
            </div>
          </div>

          <div className="profile-security-card">
            <div className="profile-security-icon">
              <ShieldCheck size={19} />
            </div>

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
            Change Password
          </button>
        </div>

        {/* =================================================
                    PERSONAL INFORMATION
                ================================================== */}

        <div className="profile-card">
          <div className="profile-card-header">
            <div>
              <h2>Personal Information</h2>
              <p>Your basic account information</p>
            </div>
          </div>

          <div className="profile-information-grid">
            <div className="profile-information-item">
              <div className="profile-information-icon">
                <User size={17} />
              </div>

              <div>
                <span>First Name</span>
                <strong>{profile.firstName || "—"}</strong>
              </div>
            </div>

            <div className="profile-information-item">
              <div className="profile-information-icon">
                <User size={17} />
              </div>

              <div>
                <span>Last Name</span>
                <strong>{profile.lastName || "—"}</strong>
              </div>
            </div>

            <div className="profile-information-item">
              <div className="profile-information-icon">
                <Mail size={17} />
              </div>

              <div>
                <span>Email Address</span>
                <strong>{profile.email || "—"}</strong>
              </div>
            </div>

            <div className="profile-information-item">
              <div className="profile-information-icon">
                <Phone size={17} />
              </div>

              <div>
                <span>Phone Number</span>
                <strong>{profile.phone || "—"}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* =================================================
                    ACCOUNT INFORMATION
                ================================================== */}

        <div className="profile-card">
          <div className="profile-card-header">
            <div>
              <h2>Account Information</h2>
              <p>Your system account details</p>
            </div>
          </div>

          <div className="profile-account-list">
            <div className="profile-account-row">
              <span className="profile-account-label">Role</span>

              <span className="profile-role-badge">
                {formatRole(profile.role)}
              </span>
            </div>

            <div className="profile-account-row">
              <span className="profile-account-label">Account Status</span>

              <span
                className={`profile-account-status ${
                  profile.enabled ? "active" : "inactive"
                }`}
              >
                <span></span>

                {profile.enabled ? "Active" : "Inactive"}
              </span>
            </div>

            <div className="profile-account-row">
              <span className="profile-account-label">Organization</span>

              <span className="profile-account-value">
                {profile.organizationName || "—"}
              </span>
            </div>

            <div className="profile-account-row">
              <span className="profile-account-label">Account ID</span>

              <span className="profile-account-value">#{profile.id}</span>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================
                TENANT SECTION
            ====================================================== */}

      {isTenant && (
        <div className="profile-tenant-section">
          <div className="profile-section-heading">
            <div>
              <h2>Rental Information</h2>
              <p>Your current rental and lease information</p>
            </div>
          </div>

          {/* PROPERTY + LEASE */}
          <div className="profile-tenant-grid">
            {/* =========================================
                            CURRENT PROPERTY
                        ========================================== */}

            <div className="profile-card">
              <div className="profile-card-header">
                <div className="profile-card-title-with-icon">
                  <div className="profile-section-icon property">
                    <Home size={19} />
                  </div>

                  <div>
                    <h2>Current Property</h2>
                    <p>Your assigned rental property</p>
                  </div>
                </div>
              </div>

              {property ? (
                <div className="profile-rental-content">
                  <div className="profile-rental-property-name">
                    <h3>{property.propertyName || "—"}</h3>

                    <span>{formatRole(property.propertyType)}</span>
                  </div>

                  <div className="profile-rental-address">
                    <MapPin size={17} />

                    <div>
                      <strong>{property.addressLine1 || "—"}</strong>

                      {property.addressLine2 && (
                        <span>{property.addressLine2}</span>
                      )}

                      <span>
                        {property.city || "—"}
                        {property.state ? `, ${property.state}` : ""}
                      </span>

                      {property.postalCode && (
                        <span>{property.postalCode}</span>
                      )}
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
                    View Property
                    <ArrowLeft size={15} className="profile-arrow-right" />
                  </button>
                </div>
              ) : (
                <div className="profile-no-rental-state">
                  <div className="profile-no-rental-icon">
                    <Home size={21} />
                  </div>

                  <h3>No Property Assigned</h3>

                  <p>You currently don't have an assigned rental property.</p>
                </div>
              )}
            </div>

            {/* =========================================
                            ACTIVE LEASE
                        ========================================== */}

            <div className="profile-card">
              <div className="profile-card-header">
                <div className="profile-card-title-with-icon">
                  <div className="profile-section-icon lease">
                    <CalendarDays size={19} />
                  </div>

                  <div>
                    <h2>Active Lease</h2>
                    <p>Your current lease agreement</p>
                  </div>
                </div>

                {lease && (
                  <span
                    className={`profile-status-badge ${leaseStatus.className}`}
                  >
                    {leaseStatus.label}
                  </span>
                )}
              </div>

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
                      <div className="profile-financial-icon">
                        <IndianRupee size={16} />
                      </div>

                      <div>
                        <span>Monthly Rent</span>
                        <strong>{formatCurrency(lease.monthlyRent)}</strong>
                      </div>
                    </div>

                    <div>
                      <div className="profile-financial-icon">
                        <CreditCard size={16} />
                      </div>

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
                              : daysRemaining === 1
                                ? "1 day remaining"
                                : `${daysRemaining} days remaining`}
                      </strong>
                    </div>

                    <div className="profile-progress">
                      <div
                        className="profile-progress-bar"
                        style={{
                          width:
                            daysRemaining === null
                              ? "0%"
                              : daysRemaining < 0
                                ? "100%"
                                : `${Math.max(
                                    5,
                                    Math.min(
                                      100,
                                      100 - (daysRemaining / 365) * 100,
                                    ),
                                  )}%`,
                        }}
                      ></div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="profile-link-button"
                    onClick={() => navigate("/tenant/lease")}
                  >
                    View Lease
                    <ArrowLeft size={15} className="profile-arrow-right" />
                  </button>
                </div>
              ) : (
                <div className="profile-no-rental-state">
                  <div className="profile-no-rental-icon">
                    <CalendarDays size={21} />
                  </div>

                  <h3>No Active Lease</h3>

                  <p>You currently don't have an active lease agreement.</p>
                </div>
              )}
            </div>
          </div>

          {/* TENANT QUICK ACTIONS */}
          <div className="profile-card profile-tenant-actions">
            <div className="profile-card-header">
              <div>
                <h2>Tenant Quick Actions</h2>
                <p>Access your rental management features</p>
              </div>
            </div>

            <div className="profile-quick-actions">
              <button
                type="button"
                onClick={() => navigate("/tenant/property")}
              >
                <Home size={18} />
                <span>My Property</span>
              </button>

              <button type="button" onClick={() => navigate("/tenant/lease")}>
                <CalendarDays size={18} />
                <span>My Lease</span>
              </button>

              <button
                type="button"
                onClick={() => navigate("/tenant/payments")}
              >
                <CreditCard size={18} />
                <span>My Payments</span>
              </button>

              <button
                type="button"
                onClick={() => navigate("/tenant/maintenance")}
              >
                <Building2 size={18} />
                <span>Maintenance</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================
                OWNER / MANAGER INFORMATION
            ====================================================== */}

      {(isOwner || isManager) && (
        <div className="profile-card profile-role-information">
          <div className="profile-card-header">
            <div className="profile-card-title-with-icon">
              <div className="profile-section-icon organization">
                <Building2 size={19} />
              </div>

              <div>
                <h2>{isOwner ? "Owner Information" : "Manager Information"}</h2>

                <p>Your role and organization access</p>
              </div>
            </div>
          </div>

          <div className="profile-role-information-content">
            <div className="profile-role-info-item">
              <ShieldCheck size={18} />

              <div>
                <span>Access Level</span>

                <strong>
                  {isOwner ? "Property Owner" : "Property Manager"}
                </strong>
              </div>
            </div>

            <div className="profile-role-info-item">
              <Building2 size={18} />

              <div>
                <span>Organization</span>

                <strong>{profile.organizationName || "—"}</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
