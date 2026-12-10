
import { useRef, useState } from "react";
import {
    Building2,
    Eye,
    EyeOff,
    Loader2,
    LockKeyhole,
    Mail,
    Phone,
    User,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { register as registerApi } from "../../services/authService";
import "./Register.css";

const initialFormData = {
    firstName: "",
    lastName: "",
    organizationName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
};

const Register = () => {
    const navigate = useNavigate();

    const [formData, setFormData] = useState(initialFormData);
    const [errors, setErrors] = useState({});
    const [generalError, setGeneralError] = useState("");
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const submitLockRef = useRef(false);

    const handleChange = (event) => {
        const { name, value } = event.target;

        const nextValue =
            name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value;

        setFormData((previous) => ({
            ...previous,
            [name]: nextValue,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: "",
        }));

        setGeneralError("");
    };

    const validate = () => {
        const validationErrors = {};

        const firstName = formData.firstName.trim();
        const lastName = formData.lastName.trim();
        const organizationName = formData.organizationName.trim();
        const email = formData.email.trim();
        const phone = formData.phone.trim();
        const password = formData.password;

        if (!firstName) {
            validationErrors.firstName = "First name is required.";
        } else if (firstName.length > 50) {
            validationErrors.firstName = "First name must not exceed 50 characters.";
        }

        if (!lastName) {
            validationErrors.lastName = "Last name is required.";
        } else if (lastName.length > 50) {
            validationErrors.lastName = "Last name must not exceed 50 characters.";
        }

        if (!organizationName) {
            validationErrors.organizationName = "Organization name is required.";
        } else if (organizationName.length > 100) {
            validationErrors.organizationName = "Organization name must not exceed 100 characters.";
        }

        if (!email) {
            validationErrors.email = "Email is required.";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            validationErrors.email = "Please enter a valid email address.";
        } else if (email.length > 150) {
            validationErrors.email = "Email must not exceed 150 characters.";
        }

        if (!phone) {
            validationErrors.phone = "Mobile number is required.";
        } else if (!/^[6-9][0-9]{9}$/.test(phone)) {
            validationErrors.phone = "Enter a valid 10-digit mobile number.";
        }

        if (!password) {
            validationErrors.password = "Password is required.";
        } else if (password.length < 8 || password.length > 20) {
            validationErrors.password = "Password must be between 8 and 20 characters.";
        }

        if (!formData.confirmPassword) {
            validationErrors.confirmPassword = "Please confirm your password.";
        } else if (password !== formData.confirmPassword) {
            validationErrors.confirmPassword = "Passwords do not match.";
        }

        setErrors(validationErrors);
        return Object.keys(validationErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submitLockRef.current || loading) return;

        setGeneralError("");

        if (!validate()) return;

        submitLockRef.current = true;
        setLoading(true);

        try {
            const response = await registerApi({
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                organizationName: formData.organizationName.trim(),
                email: formData.email.trim().toLowerCase(),
                password: formData.password,
                phone: formData.phone.trim(),
            });

            if (!response?.success) {
                throw new Error(response?.message || "Registration failed.");
            }

            navigate("/login", {
                replace: true,
                state: {
                    registrationSuccess:
                        "Account created successfully. Please login to continue.",
                },
            });
        } catch (err) {
            const responseData = err.response?.data;

            if (
                responseData?.errors &&
                typeof responseData.errors === "object"
            ) {
                setErrors(responseData.errors);
            } else {
                setGeneralError(
                    responseData?.message ||
                    err.message ||
                    "Registration failed. Please try again."
                );
            }
        } finally {
            submitLockRef.current = false;
            setLoading(false);
        }
    };

    const fieldError = (name) =>
        errors[name] ? (
            <span id={`register-${name}-error`} className="register-field-error">
                {errors[name]}
            </span>
        ) : null;

    return (
        <main className="register-page">
            <section className="register-card">
                <header className="register-header">
                    <div className="register-logo" aria-hidden="true">
                        <Building2 size={24} />
                    </div>

                    <span className="register-eyebrow">GET STARTED WITH RENTFLOW</span>
                    <h1>Create your account</h1>
                    <p>
                        Set up your organization and start managing your rental
                        properties in one place.
                    </p>
                </header>

                {generalError && (
                    <div className="register-alert register-alert-error" role="alert">
                        <span className="register-alert-icon" aria-hidden="true">!</span>
                        <span>{generalError}</span>
                    </div>
                )}

                <form className="register-form" onSubmit={handleSubmit} noValidate>
                    <div className="register-form-section">
                        <div className="register-section-heading">
                            <span className="register-section-number">01</span>
                            <div>
                                <h2>Personal information</h2>
                                <p>Tell us who will manage this organization.</p>
                            </div>
                        </div>

                        <div className="register-form-row">
                            <div className="register-form-group">
                                <label htmlFor="firstName">
                                    First name <span className="register-required">*</span>
                                </label>

                                <div className="register-input-wrapper">
                                    <User size={18} className="register-input-icon" />
                                    <input
                                        id="firstName"
                                        name="firstName"
                                        type="text"
                                        value={formData.firstName}
                                        onChange={handleChange}
                                        placeholder="First name"
                                        autoComplete="given-name"
                                        maxLength={50}
                                        disabled={loading}
                                        aria-invalid={Boolean(errors.firstName)}
                                        aria-describedby={errors.firstName ? "register-firstName-error" : undefined}
                                    />
                                </div>
                                {fieldError("firstName")}
                            </div>

                            <div className="register-form-group">
                                <label htmlFor="lastName">
                                    Last name <span className="register-required">*</span>
                                </label>

                                <div className="register-input-wrapper">
                                    <User size={18} className="register-input-icon" />
                                    <input
                                        id="lastName"
                                        name="lastName"
                                        type="text"
                                        value={formData.lastName}
                                        onChange={handleChange}
                                        placeholder="Last name"
                                        autoComplete="family-name"
                                        maxLength={50}
                                        disabled={loading}
                                        aria-invalid={Boolean(errors.lastName)}
                                        aria-describedby={errors.lastName ? "register-lastName-error" : undefined}
                                    />
                                </div>
                                {fieldError("lastName")}
                            </div>
                        </div>

                        <div className="register-form-group">
                            <label htmlFor="organizationName">
                                Organization name <span className="register-required">*</span>
                            </label>

                            <div className="register-input-wrapper">
                                <Building2 size={18} className="register-input-icon" />
                                <input
                                    id="organizationName"
                                    name="organizationName"
                                    type="text"
                                    value={formData.organizationName}
                                    onChange={handleChange}
                                    placeholder="e.g. Pratik Properties"
                                    autoComplete="organization"
                                    maxLength={100}
                                    disabled={loading}
                                    aria-invalid={Boolean(errors.organizationName)}
                                    aria-describedby={errors.organizationName ? "register-organizationName-error" : undefined}
                                />
                            </div>

                            <span className="register-field-hint">
                                This will be your RentFlow organization.
                            </span>
                            {fieldError("organizationName")}
                        </div>
                    </div>

                    <div className="register-form-section">
                        <div className="register-section-heading">
                            <span className="register-section-number">02</span>
                            <div>
                                <h2>Contact details</h2>
                                <p>We'll use these details for your account.</p>
                            </div>
                        </div>

                        <div className="register-form-group">
                            <label htmlFor="email">
                                Email address <span className="register-required">*</span>
                            </label>

                            <div className="register-input-wrapper">
                                <Mail size={18} className="register-input-icon" />
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                    autoCapitalize="none"
                                    spellCheck="false"
                                    maxLength={150}
                                    disabled={loading}
                                    aria-invalid={Boolean(errors.email)}
                                    aria-describedby={errors.email ? "register-email-error" : undefined}
                                />
                            </div>
                            {fieldError("email")}
                        </div>

                        <div className="register-form-group">
                            <label htmlFor="phone">
                                Mobile number <span className="register-required">*</span>
                            </label>

                            <div className="register-input-wrapper">
                                <Phone size={18} className="register-input-icon" />
                                <input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    inputMode="numeric"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="10-digit mobile number"
                                    autoComplete="tel"
                                    maxLength={10}
                                    disabled={loading}
                                    aria-invalid={Boolean(errors.phone)}
                                    aria-describedby={errors.phone ? "register-phone-error" : undefined}
                                />
                            </div>
                            {fieldError("phone")}
                        </div>
                    </div>

                    <div className="register-form-section">
                        <div className="register-section-heading">
                            <span className="register-section-number">03</span>
                            <div>
                                <h2>Secure your account</h2>
                                <p>Create a password to protect your account.</p>
                            </div>
                        </div>

                        <div className="register-form-group">
                            <label htmlFor="password">
                                Password <span className="register-required">*</span>
                            </label>

                            <div className="register-input-wrapper">
                                <LockKeyhole size={18} className="register-input-icon" />
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="Create a password"
                                    autoComplete="new-password"
                                    maxLength={20}
                                    disabled={loading}
                                    aria-invalid={Boolean(errors.password)}
                                    aria-describedby={errors.password ? "register-password-error" : "register-password-hint"}
                                />

                                <button
                                    type="button"
                                    className="register-password-toggle"
                                    onClick={() => setShowPassword((previous) => !previous)}
                                    disabled={loading}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    aria-pressed={showPassword}
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>

                            <span id="register-password-hint" className="register-field-hint">
                                Use 8–20 characters.
                            </span>
                            {fieldError("password")}
                        </div>

                        <div className="register-form-group">
                            <label htmlFor="confirmPassword">
                                Confirm password <span className="register-required">*</span>
                            </label>

                            <div className="register-input-wrapper">
                                <LockKeyhole size={18} className="register-input-icon" />
                                <input
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    type={showConfirmPassword ? "text" : "password"}
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    placeholder="Re-enter your password"
                                    autoComplete="new-password"
                                    maxLength={20}
                                    disabled={loading}
                                    aria-invalid={Boolean(errors.confirmPassword)}
                                    aria-describedby={errors.confirmPassword ? "register-confirmPassword-error" : undefined}
                                />

                                <button
                                    type="button"
                                    className="register-password-toggle"
                                    onClick={() => setShowConfirmPassword((previous) => !previous)}
                                    disabled={loading}
                                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                    aria-pressed={showConfirmPassword}
                                >
                                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            {fieldError("confirmPassword")}
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="register-button"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <Loader2 size={18} className="register-spinner" />
                                Creating account...
                            </>
                        ) : (
                            "Create account"
                        )}
                    </button>
                </form>

                <div className="register-login">
                    <span>Already have an account?</span>
                    <Link to="/login">Sign in</Link>
                </div>

                <footer className="register-footer">
                    <span>RentFlow</span>
                    <span>Rental Management System</span>
                </footer>
            </section>
        </main>
    );
};

export default Register;
