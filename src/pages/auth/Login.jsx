import { useState } from "react";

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

  const [error, setError] = useState("");

  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);

  const registrationSuccess = location.state?.registrationSuccess || "";

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    if (!formData.email.trim()) {
      setError("Email is required");

      return;
    }

    if (!formData.password) {
      setError("Password is required");

      return;
    }

    setLoading(true);

    try {
      const authenticatedUser = await login({
        email: formData.email.trim().toLowerCase(),

        password: formData.password,
      });

      if (
        authenticatedUser.role === "OWNER" ||
        authenticatedUser.role === "MANAGER"
      ) {
        navigate("/owner/dashboard", { replace: true });
      } else if (authenticatedUser.role === "TENANT") {
        navigate("/tenant/dashboard", { replace: true });
      } else if (
        authenticatedUser.role === "SUPER_ADMIN" ||
        authenticatedUser.role === "ADMIN"
      ) {
        navigate("/admin/dashboard", { replace: true });
      } else {
        navigate("/unauthorized", { replace: true });
      }
    } catch (error) {
      if (error.response?.status === 401) {
        setError("Invalid email or password.");
      } else {
        setError(
          error.response?.data?.message || "Login failed. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        {/* Header */}

        <div className="login-header">
          <div className="login-logo">
            <LockKeyhole size={22} />
          </div>

          <h1>Welcome to RentFlow</h1>

          <p>Sign in to your account</p>
        </div>

        {/* Registration Success */}

        {registrationSuccess && (
          <div className="login-success" role="status">
            {registrationSuccess}
          </div>
        )}

        {/* Error */}

        {error && (
          <div className="login-error" role="alert">
            {error}
          </div>
        )}

        {/* Form */}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {/* Email */}

          <div className="login-form-group">
            <label htmlFor="email">Email address</label>

            <div className="login-input-wrapper">
              <Mail size={18} className="login-input-icon" />

              <input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={loading}
              />
            </div>
          </div>

          {/* Password */}

          <div className="login-form-group">
            <label htmlFor="password">Password</label>

            <div className="login-input-wrapper">
              <LockKeyhole size={18} className="login-input-icon" />

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                autoComplete="current-password"
                disabled={loading}
              />

              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword((previous) => !previous)}
                disabled={loading}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Submit */}

          <button className="login-button" type="submit" disabled={loading}>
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

        {/* Registration */}

        <div className="login-register">
          <span>Don't have an account?</span>

          <Link to="/register">Create an account</Link>
        </div>

        <div className="login-footer">RentFlow Rental Management System</div>
      </div>
    </div>
  );
};

export default Login;
