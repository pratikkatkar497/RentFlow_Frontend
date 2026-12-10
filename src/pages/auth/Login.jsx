
import { useRef, useState } from "react";
import { Eye, EyeOff, LockKeyhole, Loader2, Mail } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./Login.css";

const Login = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useAuth();

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });
    const [errors, setErrors] = useState({});
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const submitLockRef = useRef(false);
    const registrationSuccess = location.state?.registrationSuccess || "";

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
    };

    const validate = () => {
        const nextErrors = {};
        const email = formData.email.trim();

        if (!email) {
            nextErrors.email = "Email is required.";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            nextErrors.email = "Please enter a valid email address.";
        }

        if (!formData.password) {
            nextErrors.password = "Password is required.";
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const getDashboardPath = (role) => {
        switch (role) {
            case "OWNER":
            case "MANAGER":
                return "/owner/dashboard";

            case "TENANT":
                return "/tenant/dashboard";

            case "SUPER_ADMIN":
            case "ADMIN":
                return "/admin/dashboard";

            default:
                return "/unauthorized";
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submitLockRef.current || loading) return;

        setError("");

        if (!validate()) return;

        submitLockRef.current = true;
        setLoading(true);

        try {
            const authenticatedUser = await login({
                email: formData.email.trim().toLowerCase(),
                password: formData.password,
            });

            if (!authenticatedUser?.role) {
                throw new Error("Unable to identify your account role. Please contact support.");
            }

            navigate(getDashboardPath(authenticatedUser.role), {
                replace: true,
            });
        } catch (err) {
            if (err.response?.status === 401) {
                setError("Invalid email or password.");
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Login failed. Please try again."
                );
            }
        } finally {
            submitLockRef.current = false;
            setLoading(false);
        }
    };

    return (
        <main className="login-page">
            <section className="login-card">
                <header className="login-header">
                    <div className="login-logo" aria-hidden="true">
                        <LockKeyhole size={23} />
                    </div>

                    <span className="login-eyebrow">RENTFLOW ACCOUNT</span>
                    <h1>Welcome back</h1>
                    <p>Sign in to manage your rental operations.</p>
                </header>

                {registrationSuccess && (
                    <div className="login-success" role="status">
                        <span className="login-alert-icon" aria-hidden="true">✓</span>
                        <span>{registrationSuccess}</span>
                    </div>
                )}

                {error && (
                    <div className="login-error" role="alert">
                        <span className="login-alert-icon" aria-hidden="true">!</span>
                        <span>{error}</span>
                    </div>
                )}

                <form className="login-form" onSubmit={handleSubmit} noValidate>
                    <div className="login-form-group">
                        <label htmlFor="login-email">Email address</label>

                        <div className={`login-input-wrapper ${errors.email ? "has-error" : ""}`}>
                            <Mail size={18} className="login-input-icon" />

                            <input
                                id="login-email"
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="you@example.com"
                                autoComplete="email"
                                autoCapitalize="none"
                                spellCheck="false"
                                disabled={loading}
                                aria-invalid={Boolean(errors.email)}
                                aria-describedby={errors.email ? "login-email-error" : undefined}
                            />
                        </div>

                        {errors.email && (
                            <span id="login-email-error" className="login-field-error">
                                {errors.email}
                            </span>
                        )}
                    </div>

                    <div className="login-form-group">
                        <label htmlFor="login-password">Password</label>

                        <div className="login-input-wrapper">
                            <LockKeyhole size={18} className="login-input-icon" />

                            <input
                                id="login-password"
                                type={showPassword ? "text" : "password"}
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                disabled={loading}
                                aria-invalid={Boolean(errors.password)}
                                aria-describedby={errors.password ? "login-password-error" : undefined}
                            />

                            <button
                                type="button"
                                className="login-password-toggle"
                                onClick={() => setShowPassword((previous) => !previous)}
                                disabled={loading}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                aria-pressed={showPassword}
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>

                        {errors.password && (
                            <span id="login-password-error" className="login-field-error">
                                {errors.password}
                            </span>
                        )}
                    </div>

                    <button
                        className="login-button"
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <Loader2 size={18} className="login-spinner" />
                                Signing in...
                            </>
                        ) : (
                            "Sign in"
                        )}
                    </button>
                </form>

                <div className="login-register">
                    <span>Don't have an account?</span>
                    <Link to="/register">Create an account</Link>
                </div>

                <footer className="login-footer">
                    <span>RentFlow</span>
                    <span>Property & Rent Management System</span>
                </footer>
            </section>
        </main>
    );
};

export default Login;
