import { useState } from "react";
import {
    Building2,
    Eye,
    EyeOff,
    Loader2,
    LockKeyhole,
    Mail,
    Phone,
    User
} from "lucide-react";
import {
    Link,
    useNavigate
} from "react-router-dom";

import { register as registerApi } from "../../services/authService";

import "./Register.css";

const initialFormData = {

    firstName: "",
    lastName: "",
    organizationName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
};

const Register = () => {

    const navigate = useNavigate();

    const [formData, setFormData] =
        useState(initialFormData);

    const [errors, setErrors] =
        useState({});

    const [generalError, setGeneralError] =
        useState("");

    const [loading, setLoading] =
        useState(false);

    const [showPassword, setShowPassword] =
        useState(false);

    const [showConfirmPassword, setShowConfirmPassword] =
        useState(false);

    const handleChange = (event) => {

        const {
            name,
            value
        } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: ""
        }));

        setGeneralError("");
    };

    const validate = () => {

        const validationErrors = {};

        const firstName =
            formData.firstName.trim();

        const lastName =
            formData.lastName.trim();

        const organizationName =
            formData.organizationName.trim();

        const email =
            formData.email.trim();

        const phone =
            formData.phone.trim();

        const password =
            formData.password;

        if (!firstName) {

            validationErrors.firstName =
                "First name is required";

        } else if (firstName.length > 50) {

            validationErrors.firstName =
                "First name must not exceed 50 characters";
        }

        if (!lastName) {

            validationErrors.lastName =
                "Last name is required";

        } else if (lastName.length > 50) {

            validationErrors.lastName =
                "Last name must not exceed 50 characters";
        }

        if (!organizationName) {

            validationErrors.organizationName =
                "Organization name is required";

        } else if (organizationName.length > 100) {

            validationErrors.organizationName =
                "Organization name must not exceed 100 characters";
        }

        if (!email) {

            validationErrors.email =
                "Email is required";

        } else if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {

            validationErrors.email =
                "Please enter a valid email";

        } else if (email.length > 150) {

            validationErrors.email =
                "Email must not exceed 150 characters";
        }

        if (!phone) {

            validationErrors.phone =
                "Phone number is required";

        } else if (
            !/^[6-9][0-9]{9}$/.test(phone)
        ) {

            validationErrors.phone =
                "Please enter a valid 10-digit mobile number";
        }

        if (!password) {

            validationErrors.password =
                "Password is required";

        } else if (
            password.length < 8 ||
            password.length > 20
        ) {

            validationErrors.password =
                "Password must be between 8 and 20 characters";
        }

        if (!formData.confirmPassword) {

            validationErrors.confirmPassword =
                "Please confirm your password";

        } else if (
            formData.password !==
            formData.confirmPassword
        ) {

            validationErrors.confirmPassword =
                "Passwords do not match";
        }

        setErrors(validationErrors);

        return (
            Object.keys(validationErrors).length === 0
        );
    };

    const handleSubmit = async (event) => {

        event.preventDefault();

        setGeneralError("");

        if (!validate()) {
            return;
        }

        setLoading(true);

        try {

            const response =
                await registerApi({

                    firstName:
                        formData.firstName.trim(),

                    lastName:
                        formData.lastName.trim(),

                    organizationName:
                        formData.organizationName.trim(),

                    email:
                        formData.email.trim().toLowerCase(),

                    password:
                        formData.password,

                    phone:
                        formData.phone.trim()
                });

            if (!response?.success) {

                throw new Error(
                    response?.message ||
                    "Registration failed"
                );
            }

            navigate("/login", {

                replace: true,

                state: {
                    registrationSuccess:
                        "Account created successfully. Please login to continue."
                }
            });

        } catch (error) {

            const responseData =
                error.response?.data;

            if (
                responseData?.errors &&
                typeof responseData.errors === "object"
            ) {

                setErrors(
                    responseData.errors
                );

            } else {

                setGeneralError(
                    responseData?.message ||
                    error.message ||
                    "Registration failed. Please try again."
                );
            }

        } finally {

            setLoading(false);
        }
    };

    return (
        <div className="register-page">

            <div className="register-card">

                {/* Header */}

                <div className="register-header">

                    <div className="register-logo">
                        <Building2 size={24} />
                    </div>

                    <h1>
                        Create your RentFlow account
                    </h1>

                    <p>
                        Set up your organization and
                        start managing your rentals.
                    </p>

                </div>

                {/* General Error */}

                {generalError && (

                    <div
                        className="register-alert register-alert-error"
                        role="alert"
                    >
                        {generalError}
                    </div>
                )}

                {/* Form */}

                <form
                    className="register-form"
                    onSubmit={handleSubmit}
                    noValidate
                >

                    {/* Name */}

                    <div className="register-form-row">

                        <div className="register-form-group">

                            <label htmlFor="firstName">
                                First name
                            </label>

                            <div className="register-input-wrapper">

                                <User
                                    size={18}
                                    className="register-input-icon"
                                />

                                <input
                                    id="firstName"
                                    name="firstName"
                                    type="text"
                                    value={formData.firstName}
                                    onChange={handleChange}
                                    placeholder="First name"
                                    autoComplete="given-name"
                                    disabled={loading}
                                />

                            </div>

                            {errors.firstName && (
                                <span className="register-field-error">
                                    {errors.firstName}
                                </span>
                            )}

                        </div>

                        <div className="register-form-group">

                            <label htmlFor="lastName">
                                Last name
                            </label>

                            <div className="register-input-wrapper">

                                <User
                                    size={18}
                                    className="register-input-icon"
                                />

                                <input
                                    id="lastName"
                                    name="lastName"
                                    type="text"
                                    value={formData.lastName}
                                    onChange={handleChange}
                                    placeholder="Last name"
                                    autoComplete="family-name"
                                    disabled={loading}
                                />

                            </div>

                            {errors.lastName && (
                                <span className="register-field-error">
                                    {errors.lastName}
                                </span>
                            )}

                        </div>

                    </div>

                    {/* Organization */}

                    <div className="register-form-group">

                        <label htmlFor="organizationName">
                            Organization name
                        </label>

                        <div className="register-input-wrapper">

                            <Building2
                                size={18}
                                className="register-input-icon"
                            />

                            <input
                                id="organizationName"
                                name="organizationName"
                                type="text"
                                value={formData.organizationName}
                                onChange={handleChange}
                                placeholder="e.g. Pratik Properties"
                                autoComplete="organization"
                                disabled={loading}
                            />

                        </div>

                        <span className="register-field-hint">
                            This will be your RentFlow organization.
                        </span>

                        {errors.organizationName && (
                            <span className="register-field-error">
                                {errors.organizationName}
                            </span>
                        )}

                    </div>

                    {/* Email */}

                    <div className="register-form-group">

                        <label htmlFor="email">
                            Email address
                        </label>

                        <div className="register-input-wrapper">

                            <Mail
                                size={18}
                                className="register-input-icon"
                            />

                            <input
                                id="email"
                                name="email"
                                type="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="you@example.com"
                                autoComplete="email"
                                disabled={loading}
                            />

                        </div>

                        {errors.email && (
                            <span className="register-field-error">
                                {errors.email}
                            </span>
                        )}

                    </div>

                    {/* Phone */}

                    <div className="register-form-group">

                        <label htmlFor="phone">
                            Mobile number
                        </label>

                        <div className="register-input-wrapper">

                            <Phone
                                size={18}
                                className="register-input-icon"
                            />

                            <input
                                id="phone"
                                name="phone"
                                type="tel"
                                inputMode="numeric"
                                maxLength={10}
                                value={formData.phone}
                                onChange={handleChange}
                                placeholder="10-digit mobile number"
                                autoComplete="tel"
                                disabled={loading}
                            />

                        </div>

                        {errors.phone && (
                            <span className="register-field-error">
                                {errors.phone}
                            </span>
                        )}

                    </div>

                    {/* Password */}

                    <div className="register-form-group">

                        <label htmlFor="password">
                            Password
                        </label>

                        <div className="register-input-wrapper">

                            <LockKeyhole
                                size={18}
                                className="register-input-icon"
                            />

                            <input
                                id="password"
                                name="password"
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="8–20 characters"
                                autoComplete="new-password"
                                disabled={loading}
                            />

                            <button
                                type="button"
                                className="register-password-toggle"
                                onClick={() =>
                                    setShowPassword(
                                        (previous) =>
                                            !previous
                                    )
                                }
                                disabled={loading}
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                            >
                                {showPassword ? (
                                    <EyeOff size={18} />
                                ) : (
                                    <Eye size={18} />
                                )}
                            </button>

                        </div>

                        {errors.password && (
                            <span className="register-field-error">
                                {errors.password}
                            </span>
                        )}

                    </div>

                    {/* Confirm Password */}

                    <div className="register-form-group">

                        <label htmlFor="confirmPassword">
                            Confirm password
                        </label>

                        <div className="register-input-wrapper">

                            <LockKeyhole
                                size={18}
                                className="register-input-icon"
                            />

                            <input
                                id="confirmPassword"
                                name="confirmPassword"
                                type={
                                    showConfirmPassword
                                        ? "text"
                                        : "password"
                                }
                                value={
                                    formData.confirmPassword
                                }
                                onChange={handleChange}
                                placeholder="Re-enter your password"
                                autoComplete="new-password"
                                disabled={loading}
                            />

                            <button
                                type="button"
                                className="register-password-toggle"
                                onClick={() =>
                                    setShowConfirmPassword(
                                        (previous) =>
                                            !previous
                                    )
                                }
                                disabled={loading}
                                aria-label={
                                    showConfirmPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                            >
                                {showConfirmPassword ? (
                                    <EyeOff size={18} />
                                ) : (
                                    <Eye size={18} />
                                )}
                            </button>

                        </div>

                        {errors.confirmPassword && (
                            <span className="register-field-error">
                                {errors.confirmPassword}
                            </span>
                        )}

                    </div>

                    {/* Submit */}

                    <button
                        type="submit"
                        className="register-button"
                        disabled={loading}
                    >

                        {loading ? (
                            <>
                                <Loader2
                                    size={18}
                                    className="register-spinner"
                                />

                                Creating account...
                            </>
                        ) : (
                            "Create account"
                        )}

                    </button>

                </form>

                {/* Login */}

                <div className="register-login">

                    <span>
                        Already have an account?
                    </span>

                    <Link to="/login">
                        Sign in
                    </Link>

                </div>

                <div className="register-footer">
                    RentFlow Rental Management System
                </div>

            </div>

        </div>
    );
};

export default Register;