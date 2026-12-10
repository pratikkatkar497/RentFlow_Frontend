
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Building2,
    CheckCircle2,
    Eye,
    EyeOff,
    Loader2,
    LockKeyhole,
    Mail,
    Phone,
    RefreshCw,
    ShieldCheck,
    UserRound,
    XCircle,
} from "lucide-react";
import { createOwner } from "../../../services/adminOwnerService";
import { getOrganizations } from "../../../services/adminOrganizationService";
import "./CreateOwner.css";

const initialFormData = {
    organizationId: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
};

const extractOrganizations = (response) => {
    let data = response?.data ?? response;

    if (data?.data !== undefined) {
        data = data.data;
    }

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.organizations)) return data.organizations;

    return [];
};

const getErrorMessage = (error) => {
    const status = error?.response?.status;
    const serverMessage = error?.response?.data?.message;

    if (status === 400) {
        return serverMessage || "Please check the owner information and try again.";
    }

    if (status === 401) {
        return "Your session has expired. Please log in again.";
    }

    if (status === 403) {
        return "You are not authorized to create an owner.";
    }

    if (status === 404) {
        return serverMessage || "The selected organization could not be found.";
    }

    if (status === 409) {
        return serverMessage || "An account with this email or phone number already exists.";
    }

    return serverMessage || "Unable to create the owner. Please try again.";
};

const CreateOwner = () => {
    const navigate = useNavigate();

    const [organizations, setOrganizations] = useState([]);
    const [formData, setFormData] = useState(initialFormData);
    const [errors, setErrors] = useState({});
    const [organizationsLoading, setOrganizationsLoading] = useState(true);
    const [organizationError, setOrganizationError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [apiError, setApiError] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const mountedRef = useRef(false);
    const organizationRequestRef = useRef(0);
    const submitLockRef = useRef(false);

    const loadOrganizations = useCallback(async () => {
        const requestId = ++organizationRequestRef.current;

        setOrganizationsLoading(true);
        setOrganizationError("");

        try {
            const response = await getOrganizations();

            if (
                !mountedRef.current ||
                requestId !== organizationRequestRef.current
            ) {
                return;
            }

            const organizationList = extractOrganizations(response);

            setOrganizations(organizationList);

            if (organizationList.length === 0) {
                setOrganizationError(
                    "No organizations are available. Create an organization before assigning an owner."
                );
            }
        } catch (error) {
            if (
                !mountedRef.current ||
                requestId !== organizationRequestRef.current
            ) {
                return;
            }

            setOrganizationError(
                error?.response?.data?.message ||
                "Failed to load organizations. Please try again."
            );
        } finally {
            if (
                mountedRef.current &&
                requestId === organizationRequestRef.current
            ) {
                setOrganizationsLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        loadOrganizations();

        return () => {
            mountedRef.current = false;
            organizationRequestRef.current += 1;
        };
    }, [loadOrganizations]);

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
        const nextErrors = {};

        if (!formData.organizationId) {
            nextErrors.organizationId = "Please select an organization.";
        } else if (
            !organizations.some(
                (organization) =>
                    String(organization.id) === formData.organizationId
            )
        ) {
            nextErrors.organizationId = "Please select a valid organization.";
        }

        const firstName = formData.firstName.trim();
        const lastName = formData.lastName.trim();
        const email = formData.email.trim();

        if (!firstName) {
            nextErrors.firstName = "First name is required.";
        } else if (firstName.length > 50) {
            nextErrors.firstName = "First name must not exceed 50 characters.";
        }

        if (!lastName) {
            nextErrors.lastName = "Last name is required.";
        } else if (lastName.length > 50) {
            nextErrors.lastName = "Last name must not exceed 50 characters.";
        }

        if (!email) {
            nextErrors.email = "Email address is required.";
        } else if (
            email.length > 100 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            nextErrors.email = "Enter a valid email address.";
        }

        if (!formData.phone.trim()) {
            nextErrors.phone = "Phone number is required.";
        } else if (!/^[6-9][0-9]{9}$/.test(formData.phone.trim())) {
            nextErrors.phone = "Enter a valid 10-digit Indian mobile number.";
        }

        if (!formData.password) {
            nextErrors.password = "Password is required.";
        } else if (formData.password.length < 8) {
            nextErrors.password = "Password must be at least 8 characters.";
        }

        setErrors(nextErrors);

        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submitLockRef.current || submitting) return;

        setApiError("");

        if (!validate()) return;

        submitLockRef.current = true;
        setSubmitting(true);

        try {
            await createOwner({
                organizationId: Number(formData.organizationId),
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                email: formData.email.trim(),
                phone: formData.phone.trim(),
                password: formData.password,
            });

            if (mountedRef.current) {
                navigate("/admin/users", {
                    replace: true,
                    state: {
                        successMessage: "Owner account created successfully.",
                    },
                });
            }
        } catch (error) {
            if (mountedRef.current) {
                setApiError(getErrorMessage(error));
            }
        } finally {
            submitLockRef.current = false;

            if (mountedRef.current) {
                setSubmitting(false);
            }
        }
    };

    const selectedOrganization = organizations.find(
        (organization) =>
            String(organization.id) === formData.organizationId
    );

    const goBack = () => navigate("/admin/users");

    return (
        <main className="create-owner-page">
            <header className="create-owner-header">
                <div className="create-owner-heading">
                    <button
                        type="button"
                        className="create-owner-back"
                        onClick={goBack}
                        disabled={submitting}
                    >
                        <ArrowLeft size={17} />
                        Back to users
                    </button>

                    <span className="create-owner-eyebrow">
                        SUPER ADMIN / USER MANAGEMENT
                    </span>

                    <h1>Create Owner</h1>
                    <p>
                        Set up an owner account and assign it to an organization.
                    </p>
                </div>
            </header>

            <div className="create-owner-layout">
                <section className="create-owner-main-card">
                    <div className="create-owner-card-heading">
                        <div className="create-owner-heading-icon">
                            <UserRound size={20} />
                        </div>
                        <div>
                            <h2>Owner account information</h2>
                            <p>Complete the required details to create the account.</p>
                        </div>
                    </div>

                    {apiError && (
                        <div className="create-owner-alert error" role="alert">
                            <XCircle size={18} />
                            <span>{apiError}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} noValidate>
                        <div className="create-owner-form-section">
                            <div className="create-owner-section-heading">
                                <span className="create-owner-section-number">01</span>
                                <div>
                                    <h3>Organization assignment</h3>
                                    <p>Select which organization this owner will manage.</p>
                                </div>
                            </div>

                            <div className="create-owner-field">
                                <label htmlFor="organizationId">
                                    Organization <span className="required">*</span>
                                </label>

                                <div className={`create-owner-input-wrap ${errors.organizationId ? "has-error" : ""}`}>
                                    <Building2 size={17} />
                                    <select
                                        id="organizationId"
                                        name="organizationId"
                                        value={formData.organizationId}
                                        onChange={handleChange}
                                        disabled={organizationsLoading || submitting || organizations.length === 0}
                                        aria-invalid={Boolean(errors.organizationId)}
                                        aria-describedby={errors.organizationId ? "organizationId-error" : undefined}
                                    >
                                        <option value="">
                                            {organizationsLoading
                                                ? "Loading organizations..."
                                                : organizations.length
                                                    ? "Select an organization"
                                                    : "No organizations available"}
                                        </option>

                                        {organizations.map((organization) => (
                                            <option
                                                key={organization.id}
                                                value={organization.id}
                                            >
                                                {organization.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {errors.organizationId && (
                                    <small id="organizationId-error" className="create-owner-field-error">
                                        {errors.organizationId}
                                    </small>
                                )}

                                {organizationError && (
                                    <div className="create-owner-organization-message">
                                        <span>{organizationError}</span>
                                        <button
                                            type="button"
                                            onClick={loadOrganizations}
                                            disabled={organizationsLoading || submitting}
                                        >
                                            <RefreshCw
                                                size={14}
                                                className={organizationsLoading ? "is-spinning" : ""}
                                            />
                                            Retry
                                        </button>
                                    </div>
                                )}
                            </div>

                            {selectedOrganization && (
                                <div className="create-owner-selected-organization">
                                    <CheckCircle2 size={17} />
                                    <div>
                                        <span>Selected organization</span>
                                        <strong>{selectedOrganization.name}</strong>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="create-owner-form-section">
                            <div className="create-owner-section-heading">
                                <span className="create-owner-section-number">02</span>
                                <div>
                                    <h3>Personal information</h3>
                                    <p>Enter the owner's contact details.</p>
                                </div>
                            </div>

                            <div className="create-owner-fields-grid">
                                <div className="create-owner-field">
                                    <label htmlFor="firstName">
                                        First name <span className="required">*</span>
                                    </label>
                                    <input
                                        id="firstName"
                                        type="text"
                                        name="firstName"
                                        value={formData.firstName}
                                        onChange={handleChange}
                                        maxLength={50}
                                        autoComplete="given-name"
                                        placeholder="Enter first name"
                                        disabled={submitting}
                                        aria-invalid={Boolean(errors.firstName)}
                                    />
                                    {errors.firstName && (
                                        <small className="create-owner-field-error">
                                            {errors.firstName}
                                        </small>
                                    )}
                                </div>

                                <div className="create-owner-field">
                                    <label htmlFor="lastName">
                                        Last name <span className="required">*</span>
                                    </label>
                                    <input
                                        id="lastName"
                                        type="text"
                                        name="lastName"
                                        value={formData.lastName}
                                        onChange={handleChange}
                                        maxLength={50}
                                        autoComplete="family-name"
                                        placeholder="Enter last name"
                                        disabled={submitting}
                                        aria-invalid={Boolean(errors.lastName)}
                                    />
                                    {errors.lastName && (
                                        <small className="create-owner-field-error">
                                            {errors.lastName}
                                        </small>
                                    )}
                                </div>

                                <div className="create-owner-field">
                                    <label htmlFor="email">
                                        Email address <span className="required">*</span>
                                    </label>
                                    <div className={`create-owner-input-wrap ${errors.email ? "has-error" : ""}`}>
                                        <Mail size={17} />
                                        <input
                                            id="email"
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            maxLength={100}
                                            autoComplete="email"
                                            placeholder="owner@example.com"
                                            disabled={submitting}
                                            aria-invalid={Boolean(errors.email)}
                                        />
                                    </div>
                                    {errors.email && (
                                        <small className="create-owner-field-error">
                                            {errors.email}
                                        </small>
                                    )}
                                </div>

                                <div className="create-owner-field">
                                    <label htmlFor="phone">
                                        Mobile number <span className="required">*</span>
                                    </label>
                                    <div className={`create-owner-input-wrap ${errors.phone ? "has-error" : ""}`}>
                                        <Phone size={17} />
                                        <input
                                            id="phone"
                                            type="tel"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleChange}
                                            maxLength={10}
                                            inputMode="numeric"
                                            autoComplete="tel-national"
                                            placeholder="10-digit mobile number"
                                            disabled={submitting}
                                            aria-invalid={Boolean(errors.phone)}
                                        />
                                    </div>
                                    {errors.phone && (
                                        <small className="create-owner-field-error">
                                            {errors.phone}
                                        </small>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="create-owner-form-section password-section">
                            <div className="create-owner-section-heading">
                                <span className="create-owner-section-number">03</span>
                                <div>
                                    <h3>Account credentials</h3>
                                    <p>Set the initial password for the owner account.</p>
                                </div>
                            </div>

                            <div className="create-owner-field">
                                <label htmlFor="password">
                                    Initial password <span className="required">*</span>
                                </label>
                                <div className={`create-owner-input-wrap ${errors.password ? "has-error" : ""}`}>
                                    <LockKeyhole size={17} />
                                    <input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        autoComplete="new-password"
                                        placeholder="Enter at least 8 characters"
                                        disabled={submitting}
                                        aria-invalid={Boolean(errors.password)}
                                    />
                                    <button
                                        type="button"
                                        className="create-owner-password-toggle"
                                        onClick={() => setShowPassword((previous) => !previous)}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        disabled={submitting}
                                    >
                                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                    </button>
                                </div>
                                <div className="create-owner-password-hint">
                                    Use at least 8 characters. Share credentials securely with the owner.
                                </div>
                                {errors.password && (
                                    <small className="create-owner-field-error">
                                        {errors.password}
                                    </small>
                                )}
                            </div>
                        </div>

                        <div className="create-owner-role-notice">
                            <div className="create-owner-role-icon">
                                <ShieldCheck size={19} />
                            </div>
                            <div>
                                <strong>Account role: OWNER</strong>
                                <p>
                                    The OWNER role is assigned by the backend.
                                    This form does not allow changing the role.
                                </p>
                            </div>
                            <span className="create-owner-role-badge">OWNER</span>
                        </div>

                        <div className="create-owner-form-actions">
                            <button
                                type="button"
                                className="create-owner-cancel-button"
                                onClick={goBack}
                                disabled={submitting}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="create-owner-submit-button"
                                disabled={
                                    submitting ||
                                    organizationsLoading ||
                                    organizations.length === 0
                                }
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 size={17} className="is-spinning" />
                                        Creating account...
                                    </>
                                ) : (
                                    <>
                                        <UserRound size={17} />
                                        Create owner account
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </section>

                <aside className="create-owner-sidebar">
                    <div className="create-owner-sidebar-card">
                        <div className="create-owner-sidebar-icon">
                            <ShieldCheck size={21} />
                        </div>
                        <h3>Owner access</h3>
                        <p>
                            The owner will be associated with the selected organization
                            and can access the features permitted to the OWNER role.
                        </p>
                        <ul>
                            <li><CheckCircle2 size={15} /> Organization association</li>
                            <li><CheckCircle2 size={15} /> Property management access</li>
                            <li><CheckCircle2 size={15} /> Tenant and lease management</li>
                            <li><CheckCircle2 size={15} /> Payment and maintenance workflows</li>
                        </ul>
                    </div>

                    <div className="create-owner-sidebar-note">
                        <LockKeyhole size={17} />
                        <p>
                            Account credentials are submitted securely through the
                            existing authenticated API. Never share passwords in plain text.
                        </p>
                    </div>
                </aside>
            </div>
        </main>
    );
};

export default CreateOwner;
