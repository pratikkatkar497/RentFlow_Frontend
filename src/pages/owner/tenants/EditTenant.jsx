
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Building2,
    CheckCircle2,
    Home,
    LoaderCircle,
    Save,
    ShieldCheck,
    UserRound,
    BriefcaseBusiness,
    Phone,
    MapPin,
    AlertCircle
} from "lucide-react";

import {
    getTenantById,
    updateTenant
} from "../../../services/tenantService";
import { getUnitsByProperty } from "../../../services/unitService";
import api from "../../../services/api";
import "./EditTenant.css";

const INITIAL_FORM = {
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    gender: "",
    occupation: "",
    companyName: "",
    emergencyContact: "",
    aadhaarNumber: "",
    permanentAddress: "",
    propertyId: "",
    unitId: "",
    moveInDate: ""
};

const getList = (value) => {
    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.content)) return value.content;
    if (Array.isArray(value?.items)) return value.items;
    if (Array.isArray(value?.data)) return value.data;
    return [];
};

const getErrorMessage = (err, fallback) =>
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback;

const normalizeTenant = (response) => {
    const tenant =
        response?.data?.data ??
        response?.data ??
        response;

    const propertyId =
        tenant?.propertyId ??
        tenant?.property?.id ??
        tenant?.unit?.propertyId ??
        tenant?.unit?.property?.id ??
        "";

    const unitId =
        tenant?.unitId ??
        tenant?.unit?.id ??
        "";

    return {
        firstName: tenant?.firstName ?? "",
        lastName: tenant?.lastName ?? "",
        phone: tenant?.phone ?? "",
        email: tenant?.email ?? "",
        gender: tenant?.gender ?? "",
        occupation: tenant?.occupation ?? "",
        companyName: tenant?.companyName ?? "",
        emergencyContact: tenant?.emergencyContact ?? "",
        aadhaarNumber: tenant?.aadhaarNumber ?? "",
        permanentAddress: tenant?.permanentAddress ?? "",
        propertyId: propertyId === "" ? "" : String(propertyId),
        unitId: unitId === "" ? "" : String(unitId),
        moveInDate: tenant?.moveInDate
            ? String(tenant.moveInDate).slice(0, 10)
            : ""
    };
};

const FormField = ({
    label,
    name,
    value,
    onChange,
    type = "text",
    placeholder,
    required = false,
    readOnly = false,
    maxLength,
    inputMode,
    children,
    hint,
    className = ""
}) => (
    <div className={`edit-tenant-field ${className}`}>
        <label htmlFor={name}>
            {label}
            {required && <span className="edit-tenant-required"> *</span>}
        </label>

        {children || (
            <input
                id={name}
                name={name}
                type={type}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                required={required}
                readOnly={readOnly}
                maxLength={maxLength}
                inputMode={inputMode}
                autoComplete="off"
            />
        )}

        {hint && <span className="edit-tenant-hint">{hint}</span>}
    </div>
);

const SectionHeading = ({ icon: Icon, title, description }) => (
    <div className="edit-tenant-section-heading">
        <span className="edit-tenant-section-icon">
            <Icon size={19} />
        </span>
        <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
        </div>
    </div>
);

const EditTenant = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [loadingUnits, setLoadingUnits] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [properties, setProperties] = useState([]);
    const [units, setUnits] = useState([]);
    const [formData, setFormData] = useState(INITIAL_FORM);

    const submitLockRef = useRef(false);
    const unitRequestRef = useRef(0);
    const tenantRequestRef = useRef(0);

    const loadTenant = useCallback(async () => {
        const requestId = ++tenantRequestRef.current;

        try {
            setLoading(true);
            setError("");

            const response = await getTenantById(id);

            if (requestId !== tenantRequestRef.current) return;

            const tenant = normalizeTenant(response);
            setFormData(tenant);
        } catch (err) {
            if (requestId !== tenantRequestRef.current) return;

            console.error("Failed to load tenant:", err);
            setError(getErrorMessage(err, "Failed to load tenant."));
        } finally {
            if (requestId === tenantRequestRef.current) {
                setLoading(false);
            }
        }
    }, [id]);

    const loadProperties = useCallback(async () => {
        try {
            const response = await api.get("/properties?page=0&size=100");
            const data = response?.data?.data ?? response?.data ?? response;
            setProperties(getList(data));
        } catch (err) {
            console.error("Failed to load properties:", err);
            setError((previous) =>
                previous || getErrorMessage(err, "Failed to load properties.")
            );
        }
    }, []);

    useEffect(() => {
        loadTenant();
        loadProperties();

        return () => {
            tenantRequestRef.current += 1;
            unitRequestRef.current += 1;
        };
    }, [loadTenant, loadProperties]);

    useEffect(() => {
        const requestId = ++unitRequestRef.current;
        let active = true;

        const loadUnits = async () => {
            if (!formData.propertyId) {
                setUnits([]);
                setLoadingUnits(false);
                return;
            }

            setLoadingUnits(true);

            try {
                const response = await getUnitsByProperty(formData.propertyId);

                if (!active || requestId !== unitRequestRef.current) return;

                const list = getList(response);
                const currentUnitId = String(formData.unitId || "");

                setUnits(
                    list.filter((unit) => {
                        const unitId = String(unit.id);

                        // Keep the tenant's existing occupied unit selectable.
                        // Other occupied units must not be offered for reassignment.
                        return (
                            (currentUnitId && unitId === currentUnitId) ||
                            unit.status === "AVAILABLE"
                        );
                    })
                );
            } catch (err) {
                if (!active || requestId !== unitRequestRef.current) return;

                console.error("Failed to load units:", err);
                setUnits([]);
                setError(
                    getErrorMessage(
                        err,
                        "Failed to load units for this property."
                    )
                );
            } finally {
                if (active && requestId === unitRequestRef.current) {
                    setLoadingUnits(false);
                }
            }
        };

        loadUnits();

        return () => {
            active = false;
        };
    }, [formData.propertyId, formData.unitId]);

    const handleChange = useCallback((event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
            ...(name === "propertyId" ? { unitId: "" } : {})
        }));

        setError("");
    }, []);

    const validateForm = () => {
        if (!formData.firstName.trim()) {
            setError("First name is required.");
            return false;
        }

        if (!formData.lastName.trim()) {
            setError("Last name is required.");
            return false;
        }

        if (!/^[0-9]{10}$/.test(formData.phone)) {
            setError("Phone number must contain exactly 10 digits.");
            return false;
        }

        if (
            formData.aadhaarNumber &&
            !/^[0-9]{12}$/.test(formData.aadhaarNumber)
        ) {
            setError("Aadhaar number must contain exactly 12 digits.");
            return false;
        }

        if (
            formData.emergencyContact &&
            !/^[0-9]{10}$/.test(formData.emergencyContact)
        ) {
            setError("Emergency contact must contain exactly 10 digits.");
            return false;
        }

        if (!formData.propertyId) {
            setError("Please select a property.");
            return false;
        }

        if (!formData.unitId) {
            setError("Please select a unit.");
            return false;
        }

        if (!formData.moveInDate) {
            setError("Move-in date is required.");
            return false;
        }

        return true;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submitLockRef.current || submitting) return;
        if (!validateForm()) return;

        submitLockRef.current = true;
        setSubmitting(true);
        setError("");

        const payload = {
            firstName: formData.firstName.trim(),
            lastName: formData.lastName.trim(),
            phone: formData.phone,
            email: formData.email,
            gender: formData.gender || null,
            occupation: formData.occupation || null,
            companyName: formData.companyName || null,
            emergencyContact: formData.emergencyContact || null,
            aadhaarNumber: formData.aadhaarNumber || null,
            permanentAddress: formData.permanentAddress || null,
            unitId: Number(formData.unitId),
            moveInDate: formData.moveInDate
        };

        try {
            await updateTenant(id, payload);
            navigate(`/tenants/${id}`, {
                replace: true,
                state: { successMessage: "Tenant details updated successfully." }
            });
        } catch (err) {
            console.error("Failed to update tenant:", err);
            setError(getErrorMessage(err, "Failed to update tenant."));
        } finally {
            submitLockRef.current = false;
            setSubmitting(false);
        }
    };

    const handleBack = () => navigate(`/tenants/${id}`);

    if (loading) {
        return (
            <main className="edit-tenant-page">
                <div className="edit-tenant-loading-card">
                    <LoaderCircle className="edit-tenant-spinner" size={30} />
                    <h2>Loading tenant details</h2>
                    <p>Please wait while we prepare the information.</p>
                </div>
            </main>
        );
    }

    return (
        <main className="edit-tenant-page">
            <div className="edit-tenant-container">
                <header className="edit-tenant-header">
                    <div className="edit-tenant-header-main">
                        <button
                            type="button"
                            className="edit-tenant-back"
                            onClick={handleBack}
                        >
                            <ArrowLeft size={17} />
                            <span>Back to Tenant</span>
                        </button>

                        <div className="edit-tenant-title-row">
                            <div className="edit-tenant-title-icon">
                                <UserRound size={25} />
                            </div>
                            <div>
                                <h1>Edit Tenant</h1>
                                <p>Update personal details and property assignment.</p>
                            </div>
                        </div>
                    </div>

                    <div className="edit-tenant-header-status">
                        <ShieldCheck size={17} />
                        <span>Tenant profile</span>
                    </div>
                </header>

                {error && (
                    <div className="edit-tenant-alert" role="alert">
                        <AlertCircle size={19} />
                        <span>{error}</span>
                        <button
                            type="button"
                            aria-label="Dismiss error"
                            onClick={() => setError("")}
                        >
                            ×
                        </button>
                    </div>
                )}

                <form className="edit-tenant-form" onSubmit={handleSubmit}>
                    <div className="edit-tenant-content">
                        <div className="edit-tenant-main">
                            <section className="edit-tenant-section">
                                <SectionHeading
                                    icon={UserRound}
                                    title="Personal Information"
                                    description="Basic details used to identify the tenant."
                                />

                                <div className="edit-tenant-grid">
                                    <FormField
                                        label="First Name"
                                        name="firstName"
                                        value={formData.firstName}
                                        onChange={handleChange}
                                        placeholder="Enter first name"
                                        maxLength={50}
                                        required
                                    />

                                    <FormField
                                        label="Last Name"
                                        name="lastName"
                                        value={formData.lastName}
                                        onChange={handleChange}
                                        placeholder="Enter last name"
                                        maxLength={50}
                                        required
                                    />

                                    <FormField
                                        label="Phone Number"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        placeholder="10-digit mobile number"
                                        inputMode="numeric"
                                        maxLength={10}
                                        required
                                    />

                                    <FormField
                                        label="Email Address"
                                        name="email"
                                        value={formData.email}
                                        readOnly
                                        hint="Email address cannot be changed here."
                                    />

                                    <FormField
                                        label="Gender"
                                        name="gender"
                                        value={formData.gender}
                                        onChange={handleChange}
                                    >
                                        <select
                                            id="gender"
                                            name="gender"
                                            value={formData.gender}
                                            onChange={handleChange}
                                        >
                                            <option value="">Select gender</option>
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </FormField>
                                </div>
                            </section>

                            <section className="edit-tenant-section">
                                <SectionHeading
                                    icon={BriefcaseBusiness}
                                    title="Professional Information"
                                    description="Optional employment and workplace details."
                                />

                                <div className="edit-tenant-grid">
                                    <FormField
                                        label="Occupation"
                                        name="occupation"
                                        value={formData.occupation}
                                        onChange={handleChange}
                                        placeholder="e.g. Software Engineer"
                                        maxLength={100}
                                    />

                                    <FormField
                                        label="Company Name"
                                        name="companyName"
                                        value={formData.companyName}
                                        onChange={handleChange}
                                        placeholder="Enter company name"
                                        maxLength={150}
                                    />
                                </div>
                            </section>

                            <section className="edit-tenant-section">
                                <SectionHeading
                                    icon={Phone}
                                    title="Contact & Identity"
                                    description="Additional contact information and identity details."
                                />

                                <div className="edit-tenant-grid">
                                    <FormField
                                        label="Emergency Contact"
                                        name="emergencyContact"
                                        value={formData.emergencyContact}
                                        onChange={handleChange}
                                        placeholder="10-digit contact number"
                                        inputMode="numeric"
                                        maxLength={10}
                                        hint="Enter a 10-digit number."
                                    />

                                    <FormField
                                        label="Aadhaar Number"
                                        name="aadhaarNumber"
                                        value={formData.aadhaarNumber}
                                        onChange={handleChange}
                                        placeholder="12-digit Aadhaar number"
                                        inputMode="numeric"
                                        maxLength={12}
                                        hint="Enter 12 digits without spaces."
                                    />
                                </div>

                                <FormField
                                    label="Permanent Address"
                                    name="permanentAddress"
                                    value={formData.permanentAddress}
                                    onChange={handleChange}
                                    maxLength={500}
                                    placeholder="Enter complete permanent address"
                                    className="edit-tenant-full-field"
                                >
                                    <textarea
                                        id="permanentAddress"
                                        name="permanentAddress"
                                        rows={3}
                                        maxLength={500}
                                        value={formData.permanentAddress}
                                        onChange={handleChange}
                                        placeholder="Enter complete permanent address"
                                    />
                                </FormField>
                            </section>

                            <section className="edit-tenant-section">
                                <SectionHeading
                                    icon={Building2}
                                    title="Property & Unit Assignment"
                                    description="Choose the property and unit assigned to this tenant."
                                />

                                <div className="edit-tenant-grid">
                                    <FormField
                                        label="Property"
                                        name="propertyId"
                                        value={formData.propertyId}
                                        onChange={handleChange}
                                        required
                                    >
                                        <select
                                            id="propertyId"
                                            name="propertyId"
                                            value={formData.propertyId}
                                            onChange={handleChange}
                                            required
                                        >
                                            <option value="">Select property</option>
                                            {properties.map((property) => (
                                                <option
                                                    key={property.id}
                                                    value={String(property.id)}
                                                >
                                                    {property.propertyName ||
                                                        property.name ||
                                                        `Property ${property.id}`}
                                                </option>
                                            ))}
                                        </select>
                                    </FormField>

                                    <FormField
                                        label="Unit"
                                        name="unitId"
                                        value={formData.unitId}
                                        onChange={handleChange}
                                        required
                                    >
                                        <select
                                            id="unitId"
                                            name="unitId"
                                            value={formData.unitId}
                                            onChange={handleChange}
                                            disabled={!formData.propertyId || loadingUnits}
                                            required
                                        >
                                            <option value="">
                                                {loadingUnits
                                                    ? "Loading units..."
                                                    : formData.propertyId
                                                        ? "Select unit"
                                                        : "Select a property first"}
                                            </option>

                                            {units.map((unit) => (
                                                <option
                                                    key={unit.id}
                                                    value={String(unit.id)}
                                                >
                                                    {unit.unitNumber ||
                                                        unit.name ||
                                                        `Unit ${unit.id}`}
                                                    {unit.status &&
                                                        unit.status !== "AVAILABLE"
                                                        ? ` (${unit.status})`
                                                        : ""}
                                                </option>
                                            ))}
                                        </select>
                                    </FormField>

                                    <FormField
                                        label="Move-in Date"
                                        name="moveInDate"
                                        type="date"
                                        value={formData.moveInDate}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                {loadingUnits && (
                                    <div className="edit-tenant-inline-loading">
                                        <LoaderCircle size={15} className="edit-tenant-spinner" />
                                        Loading available units...
                                    </div>
                                )}

                                {!loadingUnits &&
                                    formData.propertyId &&
                                    units.length === 0 && (
                                        <div className="edit-tenant-empty-units">
                                            No available units were found for this property.
                                        </div>
                                    )}
                            </section>

                            <div className="edit-tenant-mobile-actions">
                                <button
                                    type="button"
                                    className="edit-tenant-btn edit-tenant-btn-secondary"
                                    onClick={handleBack}
                                    disabled={submitting}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="edit-tenant-btn edit-tenant-btn-primary"
                                    disabled={submitting || loadingUnits}
                                >
                                    {submitting ? (
                                        <>
                                            <LoaderCircle size={17} className="edit-tenant-spinner" />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Save size={17} />
                                            Save Changes
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        <aside className="edit-tenant-sidebar">
                            <div className="edit-tenant-sidebar-card">
                                <div className="edit-tenant-sidebar-icon">
                                    <CheckCircle2 size={22} />
                                </div>
                                <h3>Keep tenant details up to date</h3>
                                <p>
                                    Accurate contact and assignment information
                                    helps keep your rental records organized.
                                </p>

                                <div className="edit-tenant-sidebar-divider" />

                                <div className="edit-tenant-sidebar-point">
                                    <UserRound size={17} />
                                    <span>Review personal details</span>
                                </div>
                                <div className="edit-tenant-sidebar-point">
                                    <Phone size={17} />
                                    <span>Verify contact information</span>
                                </div>
                                <div className="edit-tenant-sidebar-point">
                                    <Home size={17} />
                                    <span>Confirm property and unit</span>
                                </div>
                                <div className="edit-tenant-sidebar-point">
                                    <MapPin size={17} />
                                    <span>Check the move-in date</span>
                                </div>
                            </div>

                            <div className="edit-tenant-sidebar-note">
                                <ShieldCheck size={18} />
                                <div>
                                    <strong>Protected information</strong>
                                    <p>
                                        Only update details that have been
                                        confirmed with the tenant.
                                    </p>
                                </div>
                            </div>
                        </aside>
                    </div>

                    <div className="edit-tenant-desktop-actions">
                        <button
                            type="button"
                            className="edit-tenant-btn edit-tenant-btn-secondary"
                            onClick={handleBack}
                            disabled={submitting}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="edit-tenant-btn edit-tenant-btn-primary"
                            disabled={submitting || loadingUnits}
                        >
                            {submitting ? (
                                <>
                                    <LoaderCircle size={17} className="edit-tenant-spinner" />
                                    Saving Changes...
                                </>
                            ) : (
                                <>
                                    <Save size={17} />
                                    Save Changes
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </main>
    );
};

export default EditTenant;
