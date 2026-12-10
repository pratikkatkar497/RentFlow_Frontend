
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    ArrowLeft,
    CheckCircle,
    AlertCircle,
    Loader2,
    Save,
    User,
    Mail,
    ShieldCheck,
    Building2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
    getMyProfile,
    updateMyProfile,
} from "../../services/profileService";

import "./EditProfile.css";

const INITIAL_FORM = {
    firstName: "",
    lastName: "",
    phone: "",
};

const formatRole = (role) => {
    if (!role) return "User";

    return role
        .toLowerCase()
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
};

const getErrorMessage = (err, fallback) => {
    if (err?.response?.status === 401) {
        return "Your session has expired. Please log in again.";
    }

    if (err?.response?.status === 403) {
        return "You are not authorized to perform this action.";
    }

    return (
        err?.response?.data?.message ||
        err?.message ||
        fallback
    );
};

const EditProfile = () => {
    const navigate = useNavigate();

    const [profile, setProfile] = useState(null);
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);
    const savingRef = useRef(false);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, []);

    const applyProfile = useCallback((data) => {
        setProfile(data);
        setFormData({
            firstName: data.firstName || "",
            lastName: data.lastName || "",
            phone: data.phone || "",
        });
    }, []);

    const fetchProfile = useCallback(async () => {
        const requestId = ++requestIdRef.current;

        setLoading(true);
        setError("");

        try {
            const response = await getMyProfile();

            if (
                !response ||
                response.success !== true ||
                !response.data
            ) {
                throw new Error(
                    response?.message || "Unable to load profile."
                );
            }

            if (
                mountedRef.current &&
                requestId === requestIdRef.current
            ) {
                applyProfile(response.data);
            }
        } catch (err) {
            if (
                mountedRef.current &&
                requestId === requestIdRef.current
            ) {
                setError(
                    getErrorMessage(err, "Unable to load profile.")
                );
            }
        } finally {
            if (
                mountedRef.current &&
                requestId === requestIdRef.current
            ) {
                setLoading(false);
            }
        }
    }, [applyProfile]);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    const handleCancel = () => {
        navigate(
            profile?.role === "TENANT"
                ? "/settings/tenant/profile"
                : "/settings/profile"
        );
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        const nextValue =
            name === "phone"
                ? value.replace(/\D/g, "").slice(0, 10)
                : value;

        setFormData((current) => ({
            ...current,
            [name]: nextValue,
        }));

        setErrors((current) => ({
            ...current,
            [name]: "",
        }));

        setError("");
        setSuccess("");
    };

    const validateForm = () => {
        const nextErrors = {};
        const firstName = formData.firstName.trim();
        const lastName = formData.lastName.trim();
        const phone = formData.phone.trim();

        if (!firstName) {
            nextErrors.firstName = "First name is required.";
        } else if (firstName.length > 50) {
            nextErrors.firstName =
                "First name must not exceed 50 characters.";
        }

        if (!lastName) {
            nextErrors.lastName = "Last name is required.";
        } else if (lastName.length > 50) {
            nextErrors.lastName =
                "Last name must not exceed 50 characters.";
        }

        if (!phone) {
            nextErrors.phone = "Phone number is required.";
        } else if (!/^[6-9][0-9]{9}$/.test(phone)) {
            nextErrors.phone =
                "Enter a valid 10-digit Indian mobile number.";
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (savingRef.current || !validateForm()) return;

        savingRef.current = true;
        setSaving(true);
        setError("");
        setSuccess("");

        try {
            const requestData = {
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                phone: formData.phone.trim(),
            };

            const response = await updateMyProfile(requestData);

            if (
                !response ||
                response.success !== true ||
                !response.data
            ) {
                throw new Error(
                    response?.message || "Unable to update profile."
                );
            }

            if (mountedRef.current) {
                applyProfile(response.data);
                setErrors({});
                setSuccess("Your profile has been updated successfully.");
            }
        } catch (err) {
            if (mountedRef.current) {
                setError(
                    getErrorMessage(err, "Unable to update profile.")
                );
            }
        } finally {
            savingRef.current = false;

            if (mountedRef.current) {
                setSaving(false);
            }
        }
    };

    const getInitials = () => {
        const first = formData.firstName.trim().charAt(0);
        const last = formData.lastName.trim().charAt(0);

        return `${first}${last}`.toUpperCase() || "U";
    };

    if (loading) {
        return (
            <div className="edit-profile-page">
                <div className="edit-profile-header">
                    <div className="edit-profile-heading-skeleton">
                        <div className="skeleton skeleton-back" />
                        <div>
                            <div className="skeleton skeleton-title" />
                            <div className="skeleton skeleton-subtitle" />
                        </div>
                    </div>
                </div>

                <div className="edit-profile-layout">
                    <section className="edit-profile-card">
                        <div className="skeleton skeleton-avatar" />
                        <div className="skeleton skeleton-input" />
                        <div className="skeleton skeleton-input" />
                        <div className="skeleton skeleton-input" />
                        <div className="skeleton skeleton-button" />
                    </section>

                    <section className="edit-profile-card">
                        <div className="skeleton skeleton-section-title" />
                        <div className="skeleton skeleton-info" />
                        <div className="skeleton skeleton-info" />
                        <div className="skeleton skeleton-info" />
                    </section>
                </div>
            </div>
        );
    }

    if (error && !profile) {
        return (
            <div className="edit-profile-page">
                <div className="edit-profile-header">
                    <button
                        type="button"
                        className="edit-profile-back-button"
                        onClick={handleCancel}
                    >
                        <ArrowLeft size={18} />
                        Back to Profile
                    </button>
                </div>

                <div className="edit-profile-state-card">
                    <div className="edit-profile-state-icon error">
                        <AlertCircle size={25} />
                    </div>
                    <h2>Unable to Load Profile</h2>
                    <p>{error}</p>
                    <button
                        type="button"
                        className="edit-profile-primary-button"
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
            <div className="edit-profile-page">
                <div className="edit-profile-state-card">
                    <div className="edit-profile-state-icon">
                        <User size={25} />
                    </div>
                    <h2>Profile Not Found</h2>
                    <p>We couldn't find your profile information.</p>
                    <button
                        type="button"
                        className="edit-profile-primary-button"
                        onClick={handleCancel}
                    >
                        Back to Profile
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="edit-profile-page">
            <header className="edit-profile-header">
                <div className="edit-profile-header-left">
                    <button
                        type="button"
                        className="edit-profile-back-button"
                        onClick={handleCancel}
                        disabled={saving}
                    >
                        <ArrowLeft size={18} />
                        <span>Back</span>
                    </button>

                    <div>
                        <div className="edit-profile-eyebrow">
                            ACCOUNT SETTINGS
                        </div>
                        <h1>Edit Profile</h1>
                        <p>Manage your personal information and account details.</p>
                    </div>
                </div>
            </header>

            {success && (
                <div className="edit-profile-alert success" role="status">
                    <CheckCircle size={19} />
                    <span>{success}</span>
                </div>
            )}

            {error && (
                <div className="edit-profile-alert error" role="alert">
                    <AlertCircle size={19} />
                    <span>{error}</span>
                </div>
            )}

            <main className="edit-profile-layout">
                <section className="edit-profile-card personal-card">
                    <div className="edit-profile-card-header">
                        <div>
                            <span className="edit-profile-section-label">
                                PERSONAL DETAILS
                            </span>
                            <h2>Personal Information</h2>
                            <p>
                                Keep your contact information accurate and up to date.
                            </p>
                        </div>
                        <div className="edit-profile-header-icon">
                            <User size={21} />
                        </div>
                    </div>

                    <div className="edit-profile-avatar-section">
                        <div className="edit-profile-avatar">
                            {getInitials()}
                        </div>
                        <div className="edit-profile-avatar-copy">
                            <h3>
                                {formData.firstName || "Your Name"}{" "}
                                {formData.lastName}
                            </h3>
                            <span className="edit-profile-role">
                                {formatRole(profile.role)}
                            </span>
                            <span className="edit-profile-avatar-caption">
                                Your profile identity
                            </span>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} noValidate>
                        <div className="edit-profile-form-grid">
                            <div className="edit-profile-form-group">
                                <label htmlFor="firstName">
                                    First Name <span>*</span>
                                </label>
                                <input
                                    id="firstName"
                                    name="firstName"
                                    type="text"
                                    value={formData.firstName}
                                    onChange={handleChange}
                                    placeholder="Enter first name"
                                    maxLength={50}
                                    autoComplete="given-name"
                                    aria-invalid={Boolean(errors.firstName)}
                                    aria-describedby={
                                        errors.firstName ? "firstName-error" : undefined
                                    }
                                    disabled={saving}
                                />
                                {errors.firstName && (
                                    <p className="field-error" id="firstName-error">
                                        {errors.firstName}
                                    </p>
                                )}
                                <span className="field-hint">
                                    {formData.firstName.length}/50 characters
                                </span>
                            </div>

                            <div className="edit-profile-form-group">
                                <label htmlFor="lastName">
                                    Last Name <span>*</span>
                                </label>
                                <input
                                    id="lastName"
                                    name="lastName"
                                    type="text"
                                    value={formData.lastName}
                                    onChange={handleChange}
                                    placeholder="Enter last name"
                                    maxLength={50}
                                    autoComplete="family-name"
                                    aria-invalid={Boolean(errors.lastName)}
                                    aria-describedby={
                                        errors.lastName ? "lastName-error" : undefined
                                    }
                                    disabled={saving}
                                />
                                {errors.lastName && (
                                    <p className="field-error" id="lastName-error">
                                        {errors.lastName}
                                    </p>
                                )}
                                <span className="field-hint">
                                    {formData.lastName.length}/50 characters
                                </span>
                            </div>

                            <div className="edit-profile-form-group full-width">
                                <label htmlFor="phone">
                                    Phone Number <span>*</span>
                                </label>
                                <div className="edit-profile-input-wrap">
                                    <span className="edit-profile-input-prefix">
                                        +91
                                    </span>
                                    <input
                                        id="phone"
                                        name="phone"
                                        type="tel"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        placeholder="Enter 10-digit mobile number"
                                        maxLength={10}
                                        inputMode="numeric"
                                        autoComplete="tel-national"
                                        aria-invalid={Boolean(errors.phone)}
                                        aria-describedby={
                                            errors.phone ? "phone-error" : "phone-hint"
                                        }
                                        disabled={saving}
                                    />
                                </div>
                                {errors.phone ? (
                                    <p className="field-error" id="phone-error">
                                        {errors.phone}
                                    </p>
                                ) : (
                                    <span className="field-hint" id="phone-hint">
                                        Enter a valid 10-digit Indian mobile number.
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="edit-profile-form-actions">
                            <button
                                type="button"
                                className="edit-profile-secondary-button"
                                onClick={handleCancel}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="edit-profile-primary-button"
                                disabled={saving}
                            >
                                {saving ? (
                                    <>
                                        <Loader2
                                            size={18}
                                            className="edit-profile-spinner"
                                        />
                                        Saving Changes...
                                    </>
                                ) : (
                                    <>
                                        <Save size={18} />
                                        Save Changes
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </section>

                <aside className="edit-profile-card account-card">
                    <div className="edit-profile-card-header">
                        <div>
                            <span className="edit-profile-section-label">
                                ACCOUNT OVERVIEW
                            </span>
                            <h2>Account Information</h2>
                            <p>
                                These details are managed by your account settings.
                            </p>
                        </div>
                        <div className="edit-profile-header-icon">
                            <ShieldCheck size={21} />
                        </div>
                    </div>

                    <div className="account-info-list">
                        <div className="account-info-item">
                            <div className="account-info-leading-icon">
                                <Mail size={17} />
                            </div>
                            <div className="account-info-copy">
                                <span className="account-info-label">
                                    Email Address
                                </span>
                                <span className="account-info-value">
                                    {profile.email || "—"}
                                </span>
                            </div>
                        </div>

                        <div className="account-info-item">
                            <div className="account-info-leading-icon">
                                <User size={17} />
                            </div>
                            <div className="account-info-copy">
                                <span className="account-info-label">Role</span>
                                <span className="account-info-value role-value">
                                    {formatRole(profile.role)}
                                </span>
                            </div>
                        </div>

                        <div className="account-info-item">
                            <div className="account-info-leading-icon">
                                <ShieldCheck size={17} />
                            </div>
                            <div className="account-info-copy">
                                <span className="account-info-label">
                                    Account Status
                                </span>
                                <span
                                    className={`account-status ${
                                        profile.enabled ? "active" : "inactive"
                                    }`}
                                >
                                    <span className="status-dot" />
                                    {profile.enabled ? "Active" : "Inactive"}
                                </span>
                            </div>
                        </div>

                        <div className="account-info-item">
                            <div className="account-info-leading-icon">
                                <Building2 size={17} />
                            </div>
                            <div className="account-info-copy">
                                <span className="account-info-label">
                                    Organization
                                </span>
                                <span className="account-info-value">
                                    {profile.organizationName || "—"}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="edit-profile-readonly-note">
                        <div className="readonly-note-icon">
                            <ShieldCheck size={18} />
                        </div>
                        <div>
                            <strong>Protected account details</strong>
                            <p>
                                Email, role, account status, and organization
                                are managed by the system and cannot be edited here.
                            </p>
                        </div>
                    </div>
                </aside>
            </main>
        </div>
    );
};

export default EditProfile;
