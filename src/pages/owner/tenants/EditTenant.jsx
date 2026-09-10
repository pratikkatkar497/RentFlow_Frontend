import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getTenantById,
    updateTenant
} from "../../../services/tenantService";
import api from "../../../services/api";
import "./EditTenant.css";

const EditTenant = () => {

    const { id } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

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
        moveInDate: ""
    });

    const [properties, setProperties] = useState([]);

    useEffect(() => {
        loadTenant();
        loadProperties();
    }, [id]);

    const loadTenant = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getTenantById(id);
            const tenant = response?.data || response;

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
                propertyId: tenant.propertyId || "",
                moveInDate: tenant.moveInDate || ""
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

            const data = response?.data?.data || response?.data;

            let list = [];

            if (Array.isArray(data)) {
                list = data;
            } else if (Array.isArray(data?.content)) {
                list = data.content;
            }

            setProperties(list);

        } catch (err) {
            console.error("Failed to load properties:", err);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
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
                firstName: formData.firstName,
                lastName: formData.lastName,
                phone: formData.phone,
                email: formData.email,
                gender: formData.gender,
                occupation: formData.occupation,
                companyName: formData.companyName,
                emergencyContact: formData.emergencyContact,
                aadhaarNumber: formData.aadhaarNumber,
                permanentAddress: formData.permanentAddress,
                propertyId: Number(formData.propertyId),
                moveInDate: formData.moveInDate
            };

            console.log("Tenant ID:", id);
console.log("Update Payload:", payload);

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
                        onClick={() =>
                            navigate(`/tenants/${id}`)
                        }
                    >
                        ← Back to Tenant
                    </button>

                    <h1>Edit Tenant</h1>
                    <p>Update tenant information.</p>
                </div>

            </div>

            {error && (
                <div className="edit-tenant-error">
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
                            <label>First Name *</label>
                            <input
                                type="text"
                                name="firstName"
                                value={formData.firstName}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label>Last Name *</label>
                            <input
                                type="text"
                                name="lastName"
                                value={formData.lastName}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label>Phone *</label>
                            <input
                                type="text"
                                name="phone"
                                maxLength="10"
                                value={formData.phone}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="form-group">
    <label>Email *</label>
    <input
        type="email"
        name="email"
        value={formData.email}
        onChange={handleChange}
        readOnly
    />
</div>

                        <div className="form-group">
                            <label>Gender</label>
                            <select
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
                            <label>Occupation</label>
                            <input
                                type="text"
                                name="occupation"
                                value={formData.occupation}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label>Company Name</label>
                            <input
                                type="text"
                                name="companyName"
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
                            <label>Emergency Contact</label>
                            <input
                                type="text"
                                name="emergencyContact"
                                maxLength="10"
                                value={formData.emergencyContact}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label>Aadhaar Number</label>
                            <input
                                type="text"
                                name="aadhaarNumber"
                                maxLength="12"
                                value={formData.aadhaarNumber}
                                onChange={handleChange}
                            />
                        </div>

                    </div>

                    <div className="form-group">
                        <label>Permanent Address</label>
                        <textarea
                            name="permanentAddress"
                            rows="3"
                            value={formData.permanentAddress}
                            onChange={handleChange}
                        />
                    </div>

                </div>

                <div className="form-section">

                    <h2>Property Information</h2>

                    <div className="form-grid">

                        <div className="form-group">
                            <label>Property *</label>

                            <select
                                name="propertyId"
                                value={formData.propertyId}
                                onChange={handleChange}
                            >
                                <option value="">
                                    Select Property
                                </option>

                                {properties.map((property) => (
                                    <option
                                        key={property.id}
                                        value={property.id}
                                    >
                                        {property.propertyName}
                                    </option>
                                ))}

                            </select>
                        </div>

                        <div className="form-group">
                            <label>Move In Date</label>

                            <input
                                type="date"
                                name="moveInDate"
                                value={formData.moveInDate}
                                onChange={handleChange}
                            />
                        </div>

                    </div>

                </div>

                <div className="edit-tenant-actions">

                    <button
                        type="button"
                        className="cancel-btn"
                        onClick={() =>
                            navigate(`/tenants/${id}`)
                        }
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="save-btn"
                        disabled={submitting}
                    >
                        {submitting
                            ? "Saving..."
                            : "Save Changes"}
                    </button>

                </div>

            </form>

        </div>
    );
};

export default EditTenant;