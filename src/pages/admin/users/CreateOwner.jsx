import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createOwner } from "../../../services/adminOwnerService";
import { getOrganizations } from "../../../services/adminOrganizationService";
import "./CreateOwner.css";

const CreateOwner = () => {
    const navigate = useNavigate();

    const [organizations, setOrganizations] = useState([]);

    const [formData, setFormData] = useState({
        organizationId: "",
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        password: "",
    });

    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [organizationsLoading, setOrganizationsLoading] =
        useState(true);
    const [apiError, setApiError] = useState("");

    useEffect(() => {
        loadOrganizations();
    }, []);

    const loadOrganizations = async () => {
        try {
            setOrganizationsLoading(true);

            const response = await getOrganizations();

            setOrganizations(response.data || []);
        } catch (error) {
            setApiError(
                error.response?.data?.message ||
                "Failed to load organizations."
            );
        } finally {
            setOrganizationsLoading(false);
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

        setApiError("");
    };

    const validate = () => {
        const newErrors = {};

        if (!formData.organizationId) {
            newErrors.organizationId =
                "Please select an organization.";
        }

        if (!formData.firstName.trim()) {
            newErrors.firstName =
                "First name is required.";
        } else if (formData.firstName.trim().length > 50) {
            newErrors.firstName =
                "First name must not exceed 50 characters.";
        }

        if (!formData.lastName.trim()) {
            newErrors.lastName =
                "Last name is required.";
        } else if (formData.lastName.trim().length > 50) {
            newErrors.lastName =
                "Last name must not exceed 50 characters.";
        }

        if (!formData.email.trim()) {
            newErrors.email = "Email is required.";
        } else if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                formData.email
            )
        ) {
            newErrors.email = "Enter a valid email address.";
        }

        if (!formData.phone.trim()) {
            newErrors.phone = "Phone number is required.";
        } else if (
            !/^[6-9][0-9]{9}$/.test(
                formData.phone
            )
        ) {
            newErrors.phone =
                "Enter a valid 10-digit Indian mobile number.";
        }

        if (!formData.password) {
            newErrors.password =
                "Password is required.";
        } else if (
            formData.password.length < 8
        ) {
            newErrors.password =
                "Password must be at least 8 characters.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!validate()) {
            return;
        }

        try {
            setLoading(true);
            setApiError("");

            await createOwner({
                organizationId:
                    Number(formData.organizationId),
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                email: formData.email.trim(),
                phone: formData.phone.trim(),
                password: formData.password,
            });

            navigate("/admin/users");
        } catch (error) {
            const status = error.response?.status;

            if (status === 400) {
                setApiError(
                    error.response?.data?.message ||
                    "Invalid owner information."
                );
            } else if (status === 401) {
                setApiError(
                    "Your session has expired. Please login again."
                );
            } else if (status === 403) {
                setApiError(
                    "You are not authorized to create an owner."
                );
            } else if (status === 404) {
                setApiError(
                    error.response?.data?.message ||
                    "Organization not found."
                );
            } else if (status === 409) {
                setApiError(
                    error.response?.data?.message ||
                    "Email or phone number already exists."
                );
            } else {
                setApiError(
                    error.response?.data?.message ||
                    "Failed to create owner."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="create-owner-page">

            <div className="create-owner-header">
                <div>
                    <button
                        className="back-button"
                        type="button"
                        onClick={() =>
                            navigate("/admin/users")
                        }
                    >
                        ← Back
                    </button>

                    <h1>Create Owner</h1>

                    <p>
                        Create an organization owner account.
                    </p>
                </div>
            </div>

            <div className="create-owner-card">

                {apiError && (
                    <div className="create-owner-error">
                        {apiError}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="form-section">
                        <h2>Organization</h2>

                        <div className="form-group">
                            <label>
                                Organization
                                <span>*</span>
                            </label>

                            <select
                                name="organizationId"
                                value={
                                    formData.organizationId
                                }
                                onChange={handleChange}
                                disabled={
                                    organizationsLoading ||
                                    loading
                                }
                            >
                                <option value="">
                                    {organizationsLoading
                                        ? "Loading organizations..."
                                        : "Select organization"}
                                </option>

                                {organizations.map(
                                    (organization) => (
                                        <option
                                            key={
                                                organization.id
                                            }
                                            value={
                                                organization.id
                                            }
                                        >
                                            {organization.name}
                                        </option>
                                    )
                                )}
                            </select>

                            {errors.organizationId && (
                                <small>
                                    {
                                        errors.organizationId
                                    }
                                </small>
                            )}
                        </div>
                    </div>

                    <div className="form-section">
                        <h2>Owner Information</h2>

                        <div className="form-grid">

                            <div className="form-group">
                                <label>
                                    First Name
                                    <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    name="firstName"
                                    value={
                                        formData.firstName
                                    }
                                    onChange={handleChange}
                                    maxLength={50}
                                    disabled={loading}
                                    placeholder="Enter first name"
                                />

                                {errors.firstName && (
                                    <small>
                                        {errors.firstName}
                                    </small>
                                )}
                            </div>

                            <div className="form-group">
                                <label>
                                    Last Name
                                    <span>*</span>
                                </label>

                                <input
                                    type="text"
                                    name="lastName"
                                    value={
                                        formData.lastName
                                    }
                                    onChange={handleChange}
                                    maxLength={50}
                                    disabled={loading}
                                    placeholder="Enter last name"
                                />

                                {errors.lastName && (
                                    <small>
                                        {errors.lastName}
                                    </small>
                                )}
                            </div>

                            <div className="form-group">
                                <label>
                                    Email
                                    <span>*</span>
                                </label>

                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    maxLength={100}
                                    disabled={loading}
                                    placeholder="owner@example.com"
                                />

                                {errors.email && (
                                    <small>
                                        {errors.email}
                                    </small>
                                )}
                            </div>

                            <div className="form-group">
                                <label>
                                    Phone
                                    <span>*</span>
                                </label>

                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    maxLength={10}
                                    disabled={loading}
                                    placeholder="9876543210"
                                />

                                {errors.phone && (
                                    <small>
                                        {errors.phone}
                                    </small>
                                )}
                            </div>

                            <div className="form-group full-width">
                                <label>
                                    Password
                                    <span>*</span>
                                </label>

                                <input
                                    type="password"
                                    name="password"
                                    value={
                                        formData.password
                                    }
                                    onChange={handleChange}
                                    disabled={loading}
                                    placeholder="Minimum 8 characters"
                                />

                                {errors.password && (
                                    <small>
                                        {errors.password}
                                    </small>
                                )}
                            </div>

                        </div>
                    </div>

                    <div className="owner-role-info">
                        <strong>Role:</strong>

                        <span>OWNER</span>

                        <p>
                            The OWNER role is automatically
                            assigned by the backend.
                        </p>
                    </div>

                    <div className="form-actions">

                        <button
                            type="button"
                            className="cancel-button"
                            onClick={() =>
                                navigate("/admin/users")
                            }
                            disabled={loading}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="submit-button"
                            disabled={loading}
                        >
                            {loading
                                ? "Creating..."
                                : "Create Owner"}
                        </button>

                    </div>

                </form>
            </div>
        </div>
    );
};

export default CreateOwner;