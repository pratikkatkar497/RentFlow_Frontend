import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getTenantById,
    updateTenant
} from "../../../services/tenantService";
import { getUnitsByProperty } from "../../../services/unitService";
import api from "../../../services/api";
import "./EditTenant.css";

const EditTenant = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [loadingUnits, setLoadingUnits] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [properties, setProperties] = useState([]);
    const [units, setUnits] = useState([]);

    const [formData, setFormData] = useState({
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
    });

    useEffect(() => {
        loadTenant();
        loadProperties();
        // Load when the route's tenant ID changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const loadTenant = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getTenantById(id);
            const tenant = response?.data || response;

            const propertyId =
                tenant.propertyId ??
                tenant.property?.id ??
                tenant.unit?.propertyId ??
                tenant.unit?.property?.id ??
                "";

            const unitId =
                tenant.unitId ??
                tenant.unit?.id ??
                "";

            setFormData({
                firstName: tenant.firstName || "",
                lastName: tenant.lastName || "",
                phone: tenant.phone || "",
                email: tenant.email || "",
                gender: tenant.gender || "",
                occupation: tenant.occupation || "",
                companyName: tenant.companyName || "",
                emergencyContact: tenant.emergencyContact || "",
                aadhaarNumber: tenant.aadhaarNumber || "",
                permanentAddress: tenant.permanentAddress || "",
                propertyId: propertyId === "" ? "" : String(propertyId),
                unitId: unitId === "" ? "" : String(unitId),
                moveInDate: tenant.moveInDate
                    ? String(tenant.moveInDate).slice(0, 10)
                    : ""
            });
        } catch (err) {
            console.error("Failed to load tenant:", err);
            setError(
                err.response?.data?.message ||
                "Failed to load tenant."
            );
        } finally {
            setLoading(false);
        }
    };

    const loadProperties = async () => {
        try {
            const response = await api.get(
                "/properties?page=0&size=100"
            );

            const data =
                response?.data?.data ??
                response?.data ??
                [];

            let list = [];

            if (Array.isArray(data)) {
                list = data;
            } else if (Array.isArray(data?.content)) {
                list = data.content;
            } else if (Array.isArray(data?.items)) {
                list = data.items;
            }

            setProperties(list);
        } catch (err) {
            console.error("Failed to load properties:", err);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const loadUnits = async () => {
            if (!formData.propertyId) {
                setUnits([]);
                return;
            }

            try {
                setLoadingUnits(true);

                const response = await getUnitsByProperty(
                    formData.propertyId
                );

                const data =
                    response?.data?.data ??
                    response?.data ??
                    response;

                const list = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.content)
                        ? data.content
                        : Array.isArray(data?.items)
                            ? data.items
                            : [];

                if (!cancelled) {
                    // Keep the tenant's current unit selectable even if
                    // its status is OCCUPIED. Other units must be AVAILABLE.
                    setUnits(
                        list.filter((unit) => {
                            const unitId = String(unit.id);
                            const currentUnitId = String(formData.unitId);

                            return (
                                unitId === currentUnitId ||
                                unit.status === "AVAILABLE"
                            );
                        })
                    );
                }
            } catch (err) {
                if (!cancelled) {
                    console.error("Failed to load units:", err);
                    setUnits([]);
                    setError(
                        err.response?.data?.message ||
                        "Failed to load units for this property."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoadingUnits(false);
                }
            }
        };

        loadUnits();

        return () => {
            cancelled = true;
        };
    }, [formData.propertyId, formData.unitId]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
            ...(name === "propertyId" ? { unitId: "" } : {})
        }));

        setError("");
    };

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
            setError(
                "Emergency contact must contain exactly 10 digits."
            );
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

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        try {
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

            await updateTenant(id, payload);

            navigate(`/tenants/${id}`);
        } catch (err) {
            console.error("Failed to update tenant:", err);

            setError(
                err.response?.data?.message ||
                "Failed to update tenant."
            );
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="edit-tenant-page">
                <div className="edit-tenant-loading">
                    Loading tenant...
                </div>
            </div>
        );
    }

    return (
        <div className="edit-tenant-page">
            <div className="edit-tenant-header">
                <div>
                    <button
                        type="button"
                        className="edit-tenant-back"
                        onClick={() => navigate(`/tenants/${id}`)}
                    >
                        ← Back to Tenant
                    </button>

                    <h1>Edit Tenant</h1>
                    <p>Update tenant information and unit assignment.</p>
                </div>
            </div>

            {error && (
                <div className="edit-tenant-error" role="alert">
                    {error}
                </div>
            )}

            <form
                className="edit-tenant-form"
                onSubmit={handleSubmit}
            >
                <div className="form-section">
                    <h2>Personal Information</h2>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="firstName">First Name *</label>
                            <input
                                id="firstName"
                                type="text"
                                name="firstName"
                                maxLength={50}
                                value={formData.firstName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="lastName">Last Name *</label>
                            <input
                                id="lastName"
                                type="text"
                                name="lastName"
                                maxLength={50}
                                value={formData.lastName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="phone">Phone *</label>
                            <input
                                id="phone"
                                type="text"
                                name="phone"
                                inputMode="numeric"
                                maxLength={10}
                                value={formData.phone}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="email">Email *</label>
                            <input
                                id="email"
                                type="email"
                                name="email"
                                value={formData.email}
                                readOnly
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="gender">Gender</label>
                            <select
                                id="gender"
                                name="gender"
                                value={formData.gender}
                                onChange={handleChange}
                            >
                                <option value="">Select Gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="form-section">
                    <h2>Professional Information</h2>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="occupation">Occupation</label>
                            <input
                                id="occupation"
                                type="text"
                                name="occupation"
                                maxLength={100}
                                value={formData.occupation}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="companyName">Company Name</label>
                            <input
                                id="companyName"
                                type="text"
                                name="companyName"
                                maxLength={150}
                                value={formData.companyName}
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                </div>

                <div className="form-section">
                    <h2>Contact & Identity</h2>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="emergencyContact">
                                Emergency Contact
                            </label>
                            <input
                                id="emergencyContact"
                                type="text"
                                name="emergencyContact"
                                inputMode="numeric"
                                maxLength={10}
                                value={formData.emergencyContact}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="aadhaarNumber">
                                Aadhaar Number
                            </label>
                            <input
                                id="aadhaarNumber"
                                type="text"
                                name="aadhaarNumber"
                                inputMode="numeric"
                                maxLength={12}
                                value={formData.aadhaarNumber}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="permanentAddress">
                            Permanent Address
                        </label>
                        <textarea
                            id="permanentAddress"
                            name="permanentAddress"
                            rows={3}
                            maxLength={500}
                            value={formData.permanentAddress}
                            onChange={handleChange}
                        />
                    </div>
                </div>

                <div className="form-section">
                    <h2>Property Information</h2>

                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="propertyId">Property *</label>
                            <select
                                id="propertyId"
                                name="propertyId"
                                value={formData.propertyId}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select Property</option>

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
                        </div>

                        <div className="form-group">
                            <label htmlFor="unitId">Unit *</label>
                            <select
                                id="unitId"
                                name="unitId"
                                value={formData.unitId}
                                onChange={handleChange}
                                disabled={
                                    !formData.propertyId ||
                                    loadingUnits
                                }
                                required
                            >
                                <option value="">
                                    {loadingUnits
                                        ? "Loading units..."
                                        : "Select Unit"}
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
                        </div>

                        <div className="form-group">
                            <label htmlFor="moveInDate">Move-in Date *</label>
                            <input
                                id="moveInDate"
                                type="date"
                                name="moveInDate"
                                value={formData.moveInDate}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>
                </div>

                <div className="edit-tenant-actions">
                    <button
                        type="button"
                        className="cancel-btn"
                        onClick={() => navigate(`/tenants/${id}`)}
                        disabled={submitting}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="save-btn"
                        disabled={submitting || loadingUnits}
                    >
                        {submitting ? "Saving..." : "Save Changes"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default EditTenant;