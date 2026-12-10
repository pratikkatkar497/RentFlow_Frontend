
import React, { useEffect, useRef, useState } from "react";
import {
    ArrowLeft,
    CheckCircle,
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
    Lock,
    ShieldCheck,
    AlertCircle,
    Check,
    X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { changePassword } from "../../services/profileService";

import "./ChangePassword.css";

const INITIAL_FORM = {
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
};

const PASSWORD_RULES = [
    {
        label: "At least 8 characters",
        test: (value) => value.length >= 8,
    },
    {
        label: "No more than 100 characters",
        test: (value) => value.length <= 100,
    },
    {
        label: "Different from your current password",
        test: (value, current) => !value || !current || value !== current,
    },
];

const getErrorMessage = (err) => {
    const status = err?.response?.status;

    if (status === 401) {
        return "Your session has expired. Please log in again.";
    }

    if (status === 403) {
        return "You are not authorized to change your password.";
    }

    if (status === 400) {
        return (
            err?.response?.data?.message ||
            "Your current password may be incorrect, or the entered information is invalid."
        );
    }

    return (
        err?.response?.data?.message ||
        err?.message ||
        "Unable to change your password. Please try again."
    );
};

const ChangePassword = () => {
    const navigate = useNavigate();

    const [formData, setFormData] = useState(INITIAL_FORM);
    const [showPasswords, setShowPasswords] = useState({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false,
    });

    const [errors, setErrors] = useState({});
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [saving, setSaving] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const mountedRef = useRef(false);
    const savingRef = useRef(false);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
        };
    }, []);

    const handleBack = () => {
        let isTenant = false;

        try {
            const savedUser = localStorage.getItem("rentflow_user");
            const user = savedUser ? JSON.parse(savedUser) : null;
            isTenant = user?.role === "TENANT";
        } catch {
            isTenant = false;
        }

        navigate(
            isTenant
                ? "/settings/tenant/profile"
                : "/settings/profile"
        );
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

        setError("");
        setSuccess("");
        setSubmitted(false);
    };

    const togglePasswordVisibility = (field) => {
        setShowPasswords((previous) => ({
            ...previous,
            [field]: !previous[field],
        }));
    };

    const validateForm = () => {
        const nextErrors = {};
        const {
            currentPassword,
            newPassword,
            confirmPassword,
        } = formData;

        if (!currentPassword.trim()) {
            nextErrors.currentPassword =
                "Current password is required.";
        }

        if (!newPassword) {
            nextErrors.newPassword =
                "New password is required.";
        } else if (newPassword.length < 8) {
            nextErrors.newPassword =
                "Password must contain at least 8 characters.";
        } else if (newPassword.length > 100) {
            nextErrors.newPassword =
                "Password must not exceed 100 characters.";
        } else if (currentPassword && newPassword === currentPassword) {
            nextErrors.newPassword =
                "New password must be different from current password.";
        }

        if (!confirmPassword) {
            nextErrors.confirmPassword =
                "Please confirm your new password.";
        } else if (newPassword !== confirmPassword) {
            nextErrors.confirmPassword =
                "Passwords do not match.";
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (savingRef.current) return;

        setError("");
        setSuccess("");
        setSubmitted(true);

        if (!validateForm()) return;

        savingRef.current = true;
        setSaving(true);

        try {
            const requestData = {
                currentPassword: formData.currentPassword,
                newPassword: formData.newPassword,
                confirmPassword: formData.confirmPassword,
            };

            const response = await changePassword(requestData);

            if (!response || response.success !== true) {
                throw new Error(
                    response?.message || "Unable to change password."
                );
            }

            if (mountedRef.current) {
                setFormData(INITIAL_FORM);
                setErrors({});
                setShowPasswords({
                    currentPassword: false,
                    newPassword: false,
                    confirmPassword: false,
                });
                setSubmitted(false);
                setSuccess(
                    response.message ||
                    "Your password has been changed successfully."
                );
            }
        } catch (err) {
            if (mountedRef.current) {
                setError(getErrorMessage(err));
            }
        } finally {
            savingRef.current = false;

            if (mountedRef.current) {
                setSaving(false);
            }
        }
    };

    const getPasswordRuleStatus = (rule) => {
        return rule.test(
            formData.newPassword,
            formData.currentPassword
        );
    };

    const getFieldClass = (field) => {
        return errors[field] ? "input-error" : "";
    };

    const renderPasswordField = ({
        name,
        label,
        placeholder,
        autoComplete,
        hint,
    }) => (
        <div className="change-password-form-group" key={name}>
            <label htmlFor={name}>
                {label}
                <span>*</span>
            </label>

            <div className="change-password-input-wrapper">
                <Lock
                    size={18}
                    className="change-password-input-icon"
                    aria-hidden="true"
                />

                <input
                    id={name}
                    name={name}
                    type={showPasswords[name] ? "text" : "password"}
                    value={formData[name]}
                    onChange={handleChange}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    maxLength={name === "currentPassword" ? undefined : 100}
                    className={getFieldClass(name)}
                    aria-invalid={Boolean(errors[name])}
                    aria-describedby={
                        errors[name]
                            ? `${name}-error`
                            : hint
                                ? `${name}-hint`
                                : undefined
                    }
                    disabled={saving}
                    required
                />

                <button
                    type="button"
                    className="password-visibility-button"
                    onClick={() => togglePasswordVisibility(name)}
                    aria-label={
                        showPasswords[name]
                            ? `Hide ${label.toLowerCase()}`
                            : `Show ${label.toLowerCase()}`
                    }
                    aria-pressed={showPasswords[name]}
                    disabled={saving}
                >
                    {showPasswords[name] ? (
                        <EyeOff size={18} />
                    ) : (
                        <Eye size={18} />
                    )}
                </button>
            </div>

            {hint && !errors[name] && (
                <small id={`${name}-hint`}>{hint}</small>
            )}

            {errors[name] && (
                <p className="field-error" id={`${name}-error`}>
                    <AlertCircle size={13} />
                    {errors[name]}
                </p>
            )}
        </div>
    );

    return (
        <div className="change-password-page">
            <header className="change-password-header">
                <div className="change-password-header-left">
                    <button
                        type="button"
                        className="change-password-back-button"
                        onClick={handleBack}
                        disabled={saving}
                    >
                        <ArrowLeft size={18} />
                        <span>Back to Profile</span>
                    </button>

                    <div className="change-password-heading">
                        <span className="change-password-eyebrow">
                            ACCOUNT SECURITY
                        </span>
                        <h1>Change Password</h1>
                        <p>
                            Update your password to help keep your RentFlow
                            account secure.
                        </p>
                    </div>
                </div>
            </header>

            {success && (
                <div
                    className="change-password-alert success"
                    role="status"
                    aria-live="polite"
                >
                    <CheckCircle size={20} />
                    <span>{success}</span>
                </div>
            )}

            {error && (
                <div
                    className="change-password-alert error"
                    role="alert"
                >
                    <AlertCircle size={20} />
                    <span>{error}</span>
                </div>
            )}

            <main className="change-password-layout">
                <section className="change-password-card password-form-card">
                    <div className="change-password-card-header">
                        <div className="change-password-card-icon">
                            <KeyRound size={22} />
                        </div>

                        <div>
                            <h2>Update Password</h2>
                            <p>
                                Enter your current password and choose a
                                new password.
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} noValidate>
                        {renderPasswordField({
                            name: "currentPassword",
                            label: "Current Password",
                            placeholder: "Enter current password",
                            autoComplete: "current-password",
                        })}

                        {renderPasswordField({
                            name: "newPassword",
                            label: "New Password",
                            placeholder: "Enter new password",
                            autoComplete: "new-password",
                            hint: "Use a password between 8 and 100 characters.",
                        })}

                        {formData.newPassword && (
                            <div className="password-rules">
                                <span className="password-rules-title">
                                    Password requirements
                                </span>

                                <div className="password-rules-list">
                                    {PASSWORD_RULES.map((rule) => {
                                        const passed =
                                            getPasswordRuleStatus(rule);

                                        return (
                                            <div
                                                className={`password-rule ${
                                                    passed ? "passed" : ""
                                                }`}
                                                key={rule.label}
                                            >
                                                {passed ? (
                                                    <Check size={14} />
                                                ) : (
                                                    <X size={14} />
                                                )}
                                                <span>{rule.label}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {renderPasswordField({
                            name: "confirmPassword",
                            label: "Confirm New Password",
                            placeholder: "Re-enter new password",
                            autoComplete: "new-password",
                        })}

                        {formData.confirmPassword && (
                            <div
                                className={`password-match-indicator ${
                                    formData.newPassword ===
                                    formData.confirmPassword
                                        ? "matched"
                                        : "not-matched"
                                }`}
                            >
                                {formData.newPassword ===
                                formData.confirmPassword ? (
                                    <>
                                        <CheckCircle size={15} />
                                        Passwords match
                                    </>
                                ) : (
                                    <>
                                        <AlertCircle size={15} />
                                        Passwords do not match
                                    </>
                                )}
                            </div>
                        )}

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
                </section>

                <aside className="change-password-card security-card">
                    <div className="change-password-card-header">
                        <div className="change-password-card-icon security-icon">
                            <ShieldCheck size={22} />
                        </div>

                        <div>
                            <h2>Password Security</h2>
                            <p>
                                A few simple practices help protect your
                                RentFlow account.
                            </p>
                        </div>
                    </div>

                    <div className="password-security-list">
                        <div className="password-security-item">
                            <CheckCircle size={18} />
                            <span>
                                Use at least 8 characters and avoid very
                                short passwords.
                            </span>
                        </div>

                        <div className="password-security-item">
                            <CheckCircle size={18} />
                            <span>
                                Use a combination of letters, numbers,
                                and special characters.
                            </span>
                        </div>

                        <div className="password-security-item">
                            <CheckCircle size={18} />
                            <span>
                                Avoid using names, birthdays, or other
                                easily guessed information.
                            </span>
                        </div>

                        <div className="password-security-item">
                            <CheckCircle size={18} />
                            <span>
                                Do not reuse your RentFlow password on
                                other websites.
                            </span>
                        </div>
                    </div>

                    <div className="password-security-note">
                        <div className="password-security-note-icon">
                            <Lock size={17} />
                        </div>
                        <div>
                            <strong>Keep your password private</strong>
                            <p>
                                RentFlow will never ask you to share your
                                password with another person.
                            </p>
                        </div>
                    </div>
                </aside>
            </main>
        </div>
    );
};

export default ChangePassword;
