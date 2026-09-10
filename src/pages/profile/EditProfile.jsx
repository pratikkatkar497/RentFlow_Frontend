
import React, { useEffect, useState } from "react";
import {
    ArrowLeft,
    CheckCircle,
    Loader2,
    Save,
    User,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
    getMyProfile,
    updateMyProfile,
} from "../../services/profileService";

import "./EditProfile.css";

const EditProfile = () => {

    const navigate = useNavigate();

    const [profile, setProfile] = useState(null);

    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        phone: "",
    });

    const [errors, setErrors] = useState({});

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {

        setLoading(true);
        setError("");

        try {

            const response = await getMyProfile();

            if (
                !response ||
                !response.success ||
                !response.data
            ) {
                throw new Error(
                    response?.message ||
                    "Unable to load profile."
                );
            }

            const data = response.data;

            setProfile(data);

            setFormData({
                firstName: data.firstName || "",
                lastName: data.lastName || "",
                phone: data.phone || "",
            });

        } catch (err) {

            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You are not authorized to access this profile."
                );
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load profile."
                );
            }

        } finally {
            setLoading(false);
        }
    };

    const handleChange = (event) => {

        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: "",
        }));

        setSuccess("");
        setError("");
    };

    const validateForm = () => {

        const newErrors = {};

        const firstName = formData.firstName.trim();
        const lastName = formData.lastName.trim();
        const phone = formData.phone.trim();

        if (!firstName) {
            newErrors.firstName =
                "First name is required.";
        } else if (firstName.length > 50) {
            newErrors.firstName =
                "First name must not exceed 50 characters.";
        }

        if (!lastName) {
            newErrors.lastName =
                "Last name is required.";
        } else if (lastName.length > 50) {
            newErrors.lastName =
                "Last name must not exceed 50 characters.";
        }

        if (!phone) {
            newErrors.phone =
                "Phone number is required.";
        } else if (!/^[6-9][0-9]{9}$/.test(phone)) {
            newErrors.phone =
                "Enter a valid 10-digit Indian mobile number.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (event) => {

        event.preventDefault();

        setSuccess("");
        setError("");

        if (!validateForm()) {
            return;
        }

        setSaving(true);

        try {

            const requestData = {
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                phone: formData.phone.trim(),
            };

            const response =
                await updateMyProfile(requestData);

            if (
                !response ||
                !response.success ||
                !response.data
            ) {
                throw new Error(
                    response?.message ||
                    "Unable to update profile."
                );
            }

            const updatedProfile = response.data;

            setProfile(updatedProfile);

            setFormData({
                firstName: updatedProfile.firstName || "",
                lastName: updatedProfile.lastName || "",
                phone: updatedProfile.phone || "",
            });

            setSuccess(
                "Profile updated successfully."
            );

        } catch (err) {

            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You are not authorized to update this profile."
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
                    "Unable to update profile."
                );
            }

        } finally {
            setSaving(false);
        }
    };

  const handleCancel = () => {
    if (profile?.role === "TENANT") {
        navigate("/settings/tenant/profile");
    } else {
        navigate("/settings/profile");
    }
};

    const getInitials = () => {

        const first =
            formData.firstName?.trim()?.charAt(0) || "";

        const last =
            formData.lastName?.trim()?.charAt(0) || "";

        return `${first}${last}`.toUpperCase() || "U";
    };

    const formatRole = (role) => {

        if (!role) {
            return "User";
        }

        return role
            .toLowerCase()
            .split("_")
            .map(
                (word) =>
                    word.charAt(0).toUpperCase() +
                    word.slice(1)
            )
            .join(" ");
    };

    if (loading) {
        return (
            <div className="edit-profile-page">

                <div className="edit-profile-header">
                    <div className="edit-profile-heading-skeleton">
                        <div className="skeleton skeleton-back"></div>

                        <div>
                            <div className="skeleton skeleton-title"></div>
                            <div className="skeleton skeleton-subtitle"></div>
                        </div>
                    </div>
                </div>

                <div className="edit-profile-layout">

                    <div className="edit-profile-card">

                        <div className="edit-profile-skeleton-avatar"></div>

                        <div className="skeleton skeleton-input"></div>
                        <div className="skeleton skeleton-input"></div>
                        <div className="skeleton skeleton-input"></div>

                        <div className="edit-profile-skeleton-buttons">
                            <div className="skeleton skeleton-button"></div>
                            <div className="skeleton skeleton-button"></div>
                        </div>

                    </div>

                    <div className="edit-profile-card">

                        <div className="skeleton skeleton-section-title"></div>
                        <div className="skeleton skeleton-info"></div>
                        <div className="skeleton skeleton-info"></div>
                        <div className="skeleton skeleton-info"></div>

                    </div>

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
                        !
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
                        <User size={24} />
                    </div>

                    <h2>Profile Not Found</h2>

                    <p>
                        We couldn't find your profile information.
                    </p>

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

            {/* HEADER */}

            <div className="edit-profile-header">

                <div className="edit-profile-header-left">

                    <button
                        type="button"
                        className="edit-profile-back-button"
                        onClick={handleCancel}
                    >
                        <ArrowLeft size={18} />
                        Back
                    </button>

                    <div>
                        <h1>Edit Profile</h1>

                        <p>
                            Update your personal information
                        </p>
                    </div>

                </div>

            </div>

            {/* SUCCESS */}

            {success && (
                <div className="edit-profile-alert success">
                    <CheckCircle size={19} />
                    <span>{success}</span>
                </div>
            )}

            {/* ERROR */}

            {error && (
                <div className="edit-profile-alert error">
                    <span className="alert-error-icon">
                        !
                    </span>

                    <span>{error}</span>
                </div>
            )}

            <div className="edit-profile-layout">

                {/* PERSONAL INFORMATION */}

                <div className="edit-profile-card">

                    <div className="edit-profile-card-header">

                        <div>
                            <h2>
                                Personal Information
                            </h2>

                            <p>
                                Keep your account information
                                up to date.
                            </p>
                        </div>

                    </div>

                    {/* AVATAR */}

                    <div className="edit-profile-avatar-section">

                        <div className="edit-profile-avatar">
                            {getInitials()}
                        </div>

                        <div>

                            <h3>
                                {formData.firstName || "Your Name"}{" "}
                                {formData.lastName}
                            </h3>

                            <span>
                                {formatRole(profile.role)}
                            </span>

                        </div>

                    </div>

                    <form
                        onSubmit={handleSubmit}
                        noValidate
                    >

                        <div className="edit-profile-form-grid">

                            {/* FIRST NAME */}

                            <div className="edit-profile-form-group">

                                <label htmlFor="firstName">
                                    First Name
                                    <span>*</span>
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
                                    className={
                                        errors.firstName
                                            ? "input-error"
                                            : ""
                                    }
                                />

                                {errors.firstName && (
                                    <p className="field-error">
                                        {errors.firstName}
                                    </p>
                                )}

                            </div>

                            {/* LAST NAME */}

                            <div className="edit-profile-form-group">

                                <label htmlFor="lastName">
                                    Last Name
                                    <span>*</span>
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
                                    className={
                                        errors.lastName
                                            ? "input-error"
                                            : ""
                                    }
                                />

                                {errors.lastName && (
                                    <p className="field-error">
                                        {errors.lastName}
                                    </p>
                                )}

                            </div>

                            {/* PHONE */}

                            <div className="edit-profile-form-group full-width">

                                <label htmlFor="phone">
                                    Phone Number
                                    <span>*</span>
                                </label>

                                <input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="Enter 10-digit mobile number"
                                    maxLength={10}
                                    inputMode="numeric"
                                    autoComplete="tel"
                                    className={
                                        errors.phone
                                            ? "input-error"
                                            : ""
                                    }
                                />

                                <small>
                                    Enter a valid 10-digit Indian
                                    mobile number.
                                </small>

                                {errors.phone && (
                                    <p className="field-error">
                                        {errors.phone}
                                    </p>
                                )}

                            </div>

                        </div>

                        {/* ACTIONS */}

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
                                        Saving...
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

                </div>

                {/* ACCOUNT INFORMATION */}

                <div className="edit-profile-card account-card">

                    <div className="edit-profile-card-header">

                        <div>
                            <h2>
                                Account Information
                            </h2>

                            <p>
                                Some account details cannot
                                be changed here.
                            </p>
                        </div>

                    </div>

                    <div className="account-info-list">

                        <div className="account-info-item">

                            <span className="account-info-label">
                                Email Address
                            </span>

                            <span className="account-info-value">
                                {profile.email || "—"}
                            </span>

                        </div>

                        <div className="account-info-item">

                            <span className="account-info-label">
                                Role
                            </span>

                            <span className="account-info-value role-value">
                                {formatRole(profile.role)}
                            </span>

                        </div>

                        <div className="account-info-item">

                            <span className="account-info-label">
                                Account Status
                            </span>

                            <span
                                className={`account-status ${
                                    profile.enabled
                                        ? "active"
                                        : "inactive"
                                }`}
                            >
                                <span className="status-dot"></span>

                                {profile.enabled
                                    ? "Active"
                                    : "Inactive"}
                            </span>

                        </div>

                        <div className="account-info-item">

                            <span className="account-info-label">
                                Organization
                            </span>

                            <span className="account-info-value">
                                {profile.organizationName || "—"}
                            </span>

                        </div>

                    </div>

                    <div className="edit-profile-readonly-note">

                        <div className="readonly-note-icon">
                            <User size={17} />
                        </div>

                        <div>

                            <strong>
                                Account details are protected
                            </strong>

                            <p>
                                Email, role, account status, and
                                organization are managed by the
                                system and cannot be edited from
                                this page.
                            </p>

                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
};

export default EditProfile;

