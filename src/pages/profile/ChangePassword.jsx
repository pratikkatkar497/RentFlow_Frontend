
import React, { useState } from "react";
import {
    ArrowLeft,
    CheckCircle,
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
    Lock,
    ShieldCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { changePassword } from "../../services/profileService";

import "./ChangePassword.css";

const ChangePassword = () => {

    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });

    const [showPasswords, setShowPasswords] = useState({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false,
    });

    const [errors, setErrors] = useState({});
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [saving, setSaving] = useState(false);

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

        setError("");
        setSuccess("");
    };

    const togglePasswordVisibility = (field) => {

        setShowPasswords((previous) => ({
            ...previous,
            [field]: !previous[field],
        }));
    };

    const validateForm = () => {

        const newErrors = {};

        const currentPassword =
            formData.currentPassword.trim();

        const newPassword =
            formData.newPassword;

        const confirmPassword =
            formData.confirmPassword;

        if (!currentPassword) {
            newErrors.currentPassword =
                "Current password is required.";
        }

        if (!newPassword) {
            newErrors.newPassword =
                "New password is required.";
        } else if (newPassword.length < 8) {
            newErrors.newPassword =
                "Password must contain at least 8 characters.";
        } else if (newPassword.length > 100) {
            newErrors.newPassword =
                "Password must not exceed 100 characters.";
        }

        if (!confirmPassword) {
            newErrors.confirmPassword =
                "Please confirm your new password.";
        } else if (newPassword !== confirmPassword) {
            newErrors.confirmPassword =
                "Passwords do not match.";
        }

        if (
            currentPassword &&
            newPassword &&
            currentPassword === newPassword
        ) {
            newErrors.newPassword =
                "New password must be different from current password.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (event) => {

        event.preventDefault();

        setError("");
        setSuccess("");

        if (!validateForm()) {
            return;
        }

        setSaving(true);

        try {

            const requestData = {
                currentPassword:
                    formData.currentPassword,
                newPassword:
                    formData.newPassword,
                confirmPassword:
                    formData.confirmPassword,
            };

            const response =
                await changePassword(requestData);

            if (
                !response ||
                !response.success
            ) {
                throw new Error(
                    response?.message ||
                    "Unable to change password."
                );
            }

            setFormData({
                currentPassword: "",
                newPassword: "",
                confirmPassword: "",
            });

            setErrors({});

            setSuccess(
                "Your password has been changed successfully."
            );

        } catch (err) {

            if (err.response?.status === 401) {
                setError(
                    "Your session has expired. Please login again."
                );
            } else if (err.response?.status === 403) {
                setError(
                    "You are not authorized to change your password."
                );
            } else if (err.response?.status === 400) {
                setError(
                    err.response?.data?.message ||
                    "Current password is incorrect or the entered information is invalid."
                );
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to change password."
                );
            }

        } finally {
            setSaving(false);
        }
    };

    const handleBack = () => {

        const savedUser =
            localStorage.getItem("rentflow_user");

        if (savedUser) {

            try {

                const user = JSON.parse(savedUser);

                if (user.role === "TENANT") {
                    navigate("/settings/tenant/profile");
                    return;
                }

            } catch (e) {
                console.error(
                    "Unable to read saved user.",
                    e
                );
            }
        }

        navigate("/settings/profile");
    };

    return (
        <div className="change-password-page">

            {/* HEADER */}

            <div className="change-password-header">

                <div className="change-password-header-left">

                    <button
                        type="button"
                        className="change-password-back-button"
                        onClick={handleBack}
                    >
                        <ArrowLeft size={18} />
                        Back to Profile
                    </button>

                    <div>
                        <h1>Change Password</h1>

                        <p>
                            Update your password to keep your
                            account secure.
                        </p>
                    </div>

                </div>

            </div>

            {/* ALERTS */}

            {success && (
                <div className="change-password-alert success">
                    <CheckCircle size={19} />
                    <span>{success}</span>
                </div>
            )}

            {error && (
                <div className="change-password-alert error">
                    <span className="alert-error-icon">
                        !
                    </span>

                    <span>{error}</span>
                </div>
            )}

            <div className="change-password-layout">

                {/* PASSWORD FORM */}

                <div className="change-password-card">

                    <div className="change-password-card-header">

                        <div className="change-password-card-icon">
                            <KeyRound size={22} />
                        </div>

                        <div>
                            <h2>Update Password</h2>

                            <p>
                                Enter your current password and
                                choose a new secure password.
                            </p>
                        </div>

                    </div>

                    <form
                        onSubmit={handleSubmit}
                        noValidate
                    >

                        {/* CURRENT PASSWORD */}

                        <div className="change-password-form-group">

                            <label htmlFor="currentPassword">
                                Current Password
                                <span>*</span>
                            </label>

                            <div className="change-password-input-wrapper">

                                <Lock
                                    size={18}
                                    className="change-password-input-icon"
                                />

                                <input
                                    id="currentPassword"
                                    name="currentPassword"
                                    type={
                                        showPasswords.currentPassword
                                            ? "text"
                                            : "password"
                                    }
                                    value={
                                        formData.currentPassword
                                    }
                                    onChange={handleChange}
                                    placeholder="Enter current password"
                                    autoComplete="current-password"
                                    className={
                                        errors.currentPassword
                                            ? "input-error"
                                            : ""
                                    }
                                />

                                <button
                                    type="button"
                                    className="password-visibility-button"
                                    onClick={() =>
                                        togglePasswordVisibility(
                                            "currentPassword"
                                        )
                                    }
                                    aria-label={
                                        showPasswords.currentPassword
                                            ? "Hide current password"
                                            : "Show current password"
                                    }
                                >
                                    {showPasswords.currentPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>

                            </div>

                            {errors.currentPassword && (
                                <p className="field-error">
                                    {errors.currentPassword}
                                </p>
                            )}

                        </div>

                        {/* NEW PASSWORD */}

                        <div className="change-password-form-group">

                            <label htmlFor="newPassword">
                                New Password
                                <span>*</span>
                            </label>

                            <div className="change-password-input-wrapper">

                                <Lock
                                    size={18}
                                    className="change-password-input-icon"
                                />

                                <input
                                    id="newPassword"
                                    name="newPassword"
                                    type={
                                        showPasswords.newPassword
                                            ? "text"
                                            : "password"
                                    }
                                    value={
                                        formData.newPassword
                                    }
                                    onChange={handleChange}
                                    placeholder="Enter new password"
                                    autoComplete="new-password"
                                    className={
                                        errors.newPassword
                                            ? "input-error"
                                            : ""
                                    }
                                />

                                <button
                                    type="button"
                                    className="password-visibility-button"
                                    onClick={() =>
                                        togglePasswordVisibility(
                                            "newPassword"
                                        )
                                    }
                                    aria-label={
                                        showPasswords.newPassword
                                            ? "Hide new password"
                                            : "Show new password"
                                    }
                                >
                                    {showPasswords.newPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>

                            </div>

                            <small>
                                Password must contain at least
                                8 characters.
                            </small>

                            {errors.newPassword && (
                                <p className="field-error">
                                    {errors.newPassword}
                                </p>
                            )}

                        </div>

                        {/* CONFIRM PASSWORD */}

                        <div className="change-password-form-group">

                            <label htmlFor="confirmPassword">
                                Confirm New Password
                                <span>*</span>
                            </label>

                            <div className="change-password-input-wrapper">

                                <Lock
                                    size={18}
                                    className="change-password-input-icon"
                                />

                                <input
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    type={
                                        showPasswords.confirmPassword
                                            ? "text"
                                            : "password"
                                    }
                                    value={
                                        formData.confirmPassword
                                    }
                                    onChange={handleChange}
                                    placeholder="Confirm new password"
                                    autoComplete="new-password"
                                    className={
                                        errors.confirmPassword
                                            ? "input-error"
                                            : ""
                                    }
                                />

                                <button
                                    type="button"
                                    className="password-visibility-button"
                                    onClick={() =>
                                        togglePasswordVisibility(
                                            "confirmPassword"
                                        )
                                    }
                                    aria-label={
                                        showPasswords.confirmPassword
                                            ? "Hide confirm password"
                                            : "Show confirm password"
                                    }
                                >
                                    {showPasswords.confirmPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>

                            </div>

                            {errors.confirmPassword && (
                                <p className="field-error">
                                    {errors.confirmPassword}
                                </p>
                            )}

                        </div>

                        {/* ACTIONS */}

                        <div className="change-password-form-actions">

                            <button
                                type="button"
                                className="change-password-secondary-button"
                                onClick={handleBack}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="change-password-primary-button"
                                disabled={saving}
                            >
                                {saving ? (
                                    <>
                                        <Loader2
                                            size={18}
                                            className="change-password-spinner"
                                        />
                                        Updating...
                                    </>
                                ) : (
                                    <>
                                        <ShieldCheck size={18} />
                                        Change Password
                                    </>
                                )}
                            </button>

                        </div>

                    </form>

                </div>

                {/* SECURITY INFORMATION */}

                <div className="change-password-card security-card">

                    <div className="change-password-card-header">

                        <div className="change-password-card-icon">
                            <ShieldCheck size={22} />
                        </div>

                        <div>
                            <h2>Password Security</h2>

                            <p>
                                Follow these recommendations to
                                protect your RentFlow account.
                            </p>
                        </div>

                    </div>

                    <div className="password-security-list">

                        <div className="password-security-item">
                            <CheckCircle size={18} />
                            <span>
                                Use at least 8 characters.
                            </span>
                        </div>

                        <div className="password-security-item">
                            <CheckCircle size={18} />
                            <span>
                                Use a combination of letters,
                                numbers and special characters.
                            </span>
                        </div>

                        <div className="password-security-item">
                            <CheckCircle size={18} />
                            <span>
                                Avoid using easily guessed
                                information.
                            </span>
                        </div>

                        <div className="password-security-item">
                            <CheckCircle size={18} />
                            <span>
                                Do not reuse your password on
                                other websites.
                            </span>
                        </div>

                    </div>

                    <div className="password-security-note">

                        <strong>
                            Important
                        </strong>

                        <p>
                            RentFlow will never ask you to share
                            your password with another person.
                        </p>

                    </div>

                </div>

            </div>

        </div>
    );
};

export default ChangePassword;

