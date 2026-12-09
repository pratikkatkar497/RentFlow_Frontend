
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createTenant } from "../../../services/tenantService";
import { getUnitsByProperty } from "../../../services/unitService";
import api from "../../../services/api";
import "./CreateTenant.css";

const CreateTenant = () => {
    const navigate = useNavigate();

    const [properties, setProperties] = useState([]);
    const [units, setUnits] = useState([]);

    const [loadingProperties, setLoadingProperties] = useState(true);
    const [loadingUnits, setLoadingUnits] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        phone: "",
        gender: "",
        occupation: "",
        companyName: "",
        emergencyContact: "",
        aadhaarNumber: "",
        permanentAddress: "",
        propertyId: "",
        unitId: "",
        moveInDate: "",
    });

    useEffect(() => {
        loadProperties();
    }, []);

    // Load properties belonging to the logged-in owner.
    const loadProperties = async () => {
        try {
            setLoadingProperties(true);
            setError("");

            const response = await api.get(
                "/properties?page=0&size=100"
            );

            const data = response?.data;
            let list = [];

            if (Array.isArray(data)) {
                list = data;
            } else if (Array.isArray(data?.content)) {
                list = data.content;
            } else if (Array.isArray(data?.data)) {
                list = data.data;
            } else if (Array.isArray(data?.data?.content)) {
                list = data.data.content;
            }

            const availableProperties = list.filter(
                (property) => property.status === "AVAILABLE"
            );

            setProperties(availableProperties);
        } catch (err) {
            console.error("Failed to load properties:", err);

            setError(
                err.response?.data?.message ||
                "Failed to load properties."
            );
        } finally {
            setLoadingProperties(false);
        }
    };

    // Handle ordinary form fields.
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        setError("");
        setSuccess("");
    };

    // Load available units whenever the selected property changes.
    const handlePropertyChange = async (e) => {
        const propertyId = e.target.value;

        setFormData((prev) => ({
            ...prev,
            propertyId,
            unitId: "",
        }));

        setUnits([]);
        setError("");
        setSuccess("");

        if (!propertyId) {
            return;
        }

        try {
            setLoadingUnits(true);

            const response = await getUnitsByProperty(propertyId);

            // Support either a direct array or a paginated/API wrapper.
            const data = response?.data ?? response;
            let unitList = [];

            if (Array.isArray(data)) {
                unitList = data;
            } else if (Array.isArray(data?.content)) {
                unitList = data.content;
            } else if (Array.isArray(data?.data)) {
                unitList = data.data;
            } else if (Array.isArray(data?.data?.content)) {
                unitList = data.data.content;
            }

            const availableUnits = unitList.filter(
                (unit) => unit.status === "AVAILABLE"
            );

            setUnits(availableUnits);

            if (availableUnits.length === 0) {
                setError(
                    "No available units were found for this property."
                );
            }
        } catch (err) {
            console.error("Failed to load units:", err);

            setUnits([]);

            setError(
                err.response?.data?.message ||
                "Failed to load units for the selected property."
            );
        } finally {
            setLoadingUnits(false);
        }
    };

    // Validate required fields before sending the request.
    const validateForm = () => {
        if (!formData.firstName.trim()) {
            return "First name is required.";
        }

        if (!formData.lastName.trim()) {
            return "Last name is required.";
        }

        if (!formData.email.trim()) {
            return "Email is required.";
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
            return "Please enter a valid email address.";
        }

        if (!formData.password) {
            return "Password is required.";
        }

        if (!formData.phone.trim()) {
            return "Phone number is required.";
        }

        if (!formData.emergencyContact.trim()) {
            return "Emergency contact is required.";
        }

        if (!/^[0-9]{10}$/.test(formData.emergencyContact.trim())) {
            return "Emergency contact must contain exactly 10 digits.";
        }

        if (!formData.propertyId) {
            return "Please select a property.";
        }

        if (!formData.unitId) {
            return "Please select an available unit.";
        }

        if (!formData.moveInDate) {
            return "Move-in date is required.";
        }

        if (
            formData.aadhaarNumber &&
            !/^[0-9]{12}$/.test(formData.aadhaarNumber.trim())
        ) {
            return "Aadhaar number must contain exactly 12 digits.";
        }

        return "";
    };

    // Create the tenant and assign the selected property and unit.
    const handleSubmit = async (e) => {
        e.preventDefault();

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            setSuccess("");
            return;
        }

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            const payload = {
                ...formData,
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                email: formData.email.trim(),
                phone: formData.phone.trim(),
                emergencyContact: formData.emergencyContact.trim(),
                aadhaarNumber: formData.aadhaarNumber.trim(),
                propertyId: Number(formData.propertyId),
                unitId: Number(formData.unitId),
            };

            await createTenant(payload);

            setSuccess("Tenant created successfully.");

            setTimeout(() => {
                navigate("/tenants");
            }, 800);
        } catch (err) {
            console.error("Failed to create tenant:", err);

            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                "Failed to create tenant."
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="create-tenant-page">
            <div className="create-tenant-header">
                <div>
                    <button
                        type="button"
                        className="tenant-back-btn"
                        onClick={() => navigate("/tenants")}
                    >
                        ← Back to Tenants
                    </button>

                    <h1>Add Tenant</h1>
                    <p>
                        Create a new tenant and assign them to a property
                        and available unit.
                    </p>
                </div>
            </div>

            {error && (
                <div className="tenant-form-error" role="alert">
                    {error}
                </div>
            )}

            {success && (
                <div className="tenant-form-success" role="status">
                    {success}
                </div>
            )}

            <form
                className="create-tenant-form"
                onSubmit={handleSubmit}
            >
                {/* Personal Information */}
                <section className="tenant-form-section">
                    <div className="tenant-section-heading">
                        <h2>Personal Information</h2>
                        <p>Basic information about the tenant.</p>
                    </div>

                    <div className="tenant-form-grid">
                        <div className="tenant-form-group">
                            <label>
                                First Name <span>*</span>
                            </label>

                            <input
                                type="text"
                                name="firstName"
                                value={formData.firstName}
                                onChange={handleChange}
                                placeholder="Enter first name"
                                required
                            />
                        </div>

                        <div className="tenant-form-group">
                            <label>
                                Last Name <span>*</span>
                            </label>

                            <input
                                type="text"
                                name="lastName"
                                value={formData.lastName}
                                onChange={handleChange}
                                placeholder="Enter last name"
                                required
                            />
                        </div>

                        <div className="tenant-form-group">
                            <label>Gender</label>

                            <select
                                name="gender"
                                value={formData.gender}
                                onChange={handleChange}
                            >
                                <option value="">Select gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                    </div>
                </section>

                {/* Contact Information */}
                <section className="tenant-form-section">
                    <div className="tenant-section-heading">
                        <h2>Contact Information</h2>
                        <p>Tenant contact details.</p>
                    </div>

                    <div className="tenant-form-grid">
                        <div className="tenant-form-group">
                            <label>
                                Email <span>*</span>
                            </label>

                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="tenant@example.com"
                                required
                            />
                        </div>

                        <div className="tenant-form-group">
                            <label>
                                Password <span>*</span>
                            </label>

                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Enter temporary password"
                                required
                            />
                        </div>

                        <div className="tenant-form-group">
                            <label>
                                Phone <span>*</span>
                            </label>

                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                placeholder="Enter phone number"
                                required
                            />
                        </div>

                        <div className="tenant-form-group">
                            <label>
                                Emergency Contact <span>*</span>
                            </label>

                            <input
                                type="tel"
                                name="emergencyContact"
                                value={formData.emergencyContact}
                                onChange={handleChange}
                                placeholder="Enter 10-digit emergency contact"
                                maxLength={10}
                                inputMode="numeric"
                                pattern="[0-9]{10}"
                                required
                            />
                        </div>
                    </div>
                </section>

                {/* Employment Information */}
                <section className="tenant-form-section">
                    <div className="tenant-section-heading">
                        <h2>Employment Information</h2>
                        <p>Tenant occupation and company details.</p>
                    </div>

                    <div className="tenant-form-grid">
                        <div className="tenant-form-group">
                            <label>Occupation</label>

                            <input
                                type="text"
                                name="occupation"
                                value={formData.occupation}
                                onChange={handleChange}
                                placeholder="e.g. Software Engineer"
                            />
                        </div>

                        <div className="tenant-form-group">
                            <label>Company Name</label>

                            <input
                                type="text"
                                name="companyName"
                                value={formData.companyName}
                                onChange={handleChange}
                                placeholder="Company name"
                            />
                        </div>

                        <div className="tenant-form-group">
                            <label>Aadhaar Number</label>

                            <input
                                type="text"
                                name="aadhaarNumber"
                                value={formData.aadhaarNumber}
                                onChange={handleChange}
                                placeholder="Enter 12-digit Aadhaar number"
                                maxLength={12}
                                inputMode="numeric"
                            />
                        </div>
                    </div>
                </section>

                {/* Property and Unit Assignment */}
                <section className="tenant-form-section">
                    <div className="tenant-section-heading">
                        <h2>Property Assignment</h2>
                        <p>
                            Select the property and an available unit
                            for the tenant.
                        </p>
                    </div>

                    <div className="tenant-form-grid">
                        <div className="tenant-form-group">
                            <label>
                                Property <span>*</span>
                            </label>

                            <select
                                name="propertyId"
                                value={formData.propertyId}
                                onChange={handlePropertyChange}
                                disabled={loadingProperties}
                                required
                            >
                                <option value="">
                                    {loadingProperties
                                        ? "Loading properties..."
                                        : properties.length === 0
                                            ? "No available properties"
                                            : "Select property"}
                                </option>

                                {properties.map((property) => (
                                    <option
                                        key={property.id}
                                        value={property.id}
                                    >
                                        {property.propertyName ||
                                            property.name ||
                                            `Property #${property.id}`}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="tenant-form-group">
                            <label>
                                Unit <span>*</span>
                            </label>

                            <select
                                name="unitId"
                                value={formData.unitId}
                                onChange={handleChange}
                                disabled={
                                    !formData.propertyId ||
                                    loadingUnits ||
                                    units.length === 0
                                }
                                required
                            >
                                <option value="">
                                    {!formData.propertyId
                                        ? "Select a property first"
                                        : loadingUnits
                                            ? "Loading units..."
                                            : units.length === 0
                                                ? "No available units"
                                                : "Select unit"}
                                </option>

                                {units.map((unit) => (
                                    <option
                                        key={unit.id}
                                        value={unit.id}
                                    >
                                        {unit.unitNumber
                                            ? `Unit ${unit.unitNumber}`
                                            : `Unit #${unit.id}`}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="tenant-form-group">
                            <label>
                                Move-in Date <span>*</span>
                            </label>

                            <input
                                type="date"
                                name="moveInDate"
                                value={formData.moveInDate}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>
                </section>

                {/* Permanent Address */}
                <section className="tenant-form-section">
                    <div className="tenant-section-heading">
                        <h2>Address</h2>
                        <p>Tenant's permanent address.</p>
                    </div>

                    <div className="tenant-form-group">
                        <label>Permanent Address</label>

                        <textarea
                            name="permanentAddress"
                            value={formData.permanentAddress}
                            onChange={handleChange}
                            placeholder="Enter permanent address"
                            rows={4}
                        />
                    </div>
                </section>

                {/* Form Actions */}
                <div className="tenant-form-actions">
                    <button
                        type="button"
                        className="tenant-cancel-btn"
                        onClick={() => navigate("/tenants")}
                        disabled={submitting}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="tenant-submit-btn"
                        disabled={submitting || loadingUnits}
                    >
                        {submitting
                            ? "Creating Tenant..."
                            : "Create Tenant"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CreateTenant;
