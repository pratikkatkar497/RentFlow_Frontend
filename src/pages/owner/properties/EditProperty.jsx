import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getPropertyById,
    updateProperty
} from "../../../services/propertyService";
import "./EditProperty.css";

const EditProperty = () => {
    const navigate = useNavigate();
    const { id } = useParams();

    const [formData, setFormData] = useState({
        propertyName: "",
        description: "",
        propertyType: "",
        addressLine1: "",
        addressLine2: "",
        city: "",
        state: "",
        country: "",
        postalCode: "",
        monthlyRent: "",
        securityDeposit: "",
        maintenanceCharge: "",
        bedrooms: "",
        bathrooms: "",
        area: "",
        parkingAvailable: false,
        balconyAvailable: false
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        loadProperty();
    }, [id]);

    const loadProperty = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getPropertyById(id);
            const property = response?.data ?? response;

            setFormData({
                propertyName: property?.propertyName ?? "",
                description: property?.description ?? "",
                propertyType: property?.propertyType ?? "",
                addressLine1: property?.addressLine1 ?? "",
                addressLine2: property?.addressLine2 ?? "",
                city: property?.city ?? "",
                state: property?.state ?? "",
                country: property?.country ?? "",
                postalCode: property?.postalCode ?? "",
                monthlyRent: property?.monthlyRent ?? "",
                securityDeposit: property?.securityDeposit ?? "",
                maintenanceCharge: property?.maintenanceCharge ?? "",
                bedrooms: property?.bedrooms ?? "",
                bathrooms: property?.bathrooms ?? "",
                area: property?.area ?? "",
                parkingAvailable: property?.parkingAvailable ?? false,
                balconyAvailable: property?.balconyAvailable ?? false
            });
        } catch (err) {
            console.error("Failed to load property:", err);

            setError(
                err?.response?.data?.message ||
                "Unable to load property. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const propertyData = {
                propertyName: formData.propertyName,
                description: formData.description,
                propertyType: formData.propertyType,
                addressLine1: formData.addressLine1,
                addressLine2: formData.addressLine2,
                city: formData.city,
                state: formData.state,
                country: formData.country,
                postalCode: formData.postalCode,
                monthlyRent: formData.monthlyRent,
                securityDeposit: formData.securityDeposit,
                maintenanceCharge: formData.maintenanceCharge,
                bedrooms: formData.bedrooms,
                bathrooms: formData.bathrooms,
                area: formData.area,
                parkingAvailable: formData.parkingAvailable,
                balconyAvailable: formData.balconyAvailable
            };

            await updateProperty(id, propertyData);

            setSuccess("Property updated successfully.");

            setTimeout(() => {
                navigate(`/properties/${id}`);
            }, 800);

        } catch (err) {
            console.error("Failed to update property:", err);

            setError(
                err?.response?.data?.message ||
                "Unable to update property. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <section className="edit-property-page">
                <div className="edit-property-loading">
                    Loading property...
                </div>
            </section>
        );
    }

    if (error && !formData.propertyName) {
        return (
            <section className="edit-property-page">
                <div className="edit-property-error">
                    <h2>Unable to load property</h2>
                    <p>{error}</p>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={loadProperty}
                    >
                        Try Again
                    </button>
                </div>
            </section>
        );
    }

    return (
        <section className="edit-property-page">

            <div className="edit-property-header">
                <div>
                    <h1>Edit Property</h1>
                    <p>Update your property information</p>
                </div>

                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => navigate("/properties")}
                >
                    ← Back to Properties
                </button>
            </div>

            <form
                className="edit-property-form"
                onSubmit={handleSubmit}
            >

                {/* Basic Information */}

                <div className="form-section">
                    <h2>Basic Information</h2>

                    <div className="form-grid">

                        <div className="form-group full-width">
                            <label htmlFor="propertyName">
                                Property Name *
                            </label>

                            <input
                                id="propertyName"
                                name="propertyName"
                                type="text"
                                value={formData.propertyName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group full-width">
                            <label htmlFor="description">
                                Description
                            </label>

                            <textarea
                                id="description"
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                rows="4"
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="propertyType">
                                Property Type *
                            </label>

                            <select
                                id="propertyType"
                                name="propertyType"
                                value={formData.propertyType}
                                onChange={handleChange}
                                required
                            >
                                <option value="">
                                    Select property type
                                </option>
                                <option value="APARTMENT">Apartment</option>
                                <option value="FLAT">Flat</option>
                                <option value="VILLA">Villa</option>
                                <option value="HOUSE">House</option>
                                <option value="OFFICE">Office</option>
                                <option value="SHOP">Shop</option>
                                <option value="WAREHOUSE">Warehouse</option>
                                <option value="PG">PG</option>
                            </select>
                        </div>

                    </div>
                </div>

                {/* Address */}

                <div className="form-section">
                    <h2>Address</h2>

                    <div className="form-grid">

                        <div className="form-group full-width">
                            <label htmlFor="addressLine1">
                                Address Line 1 *
                            </label>

                            <input
                                id="addressLine1"
                                name="addressLine1"
                                type="text"
                                value={formData.addressLine1}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group full-width">
                            <label htmlFor="addressLine2">
                                Address Line 2
                            </label>

                            <input
                                id="addressLine2"
                                name="addressLine2"
                                type="text"
                                value={formData.addressLine2}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="city">City *</label>

                            <input
                                id="city"
                                name="city"
                                type="text"
                                value={formData.city}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="state">State *</label>

                            <input
                                id="state"
                                name="state"
                                type="text"
                                value={formData.state}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="country">Country *</label>

                            <input
                                id="country"
                                name="country"
                                type="text"
                                value={formData.country}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="postalCode">
                                Postal Code *
                            </label>

                            <input
                                id="postalCode"
                                name="postalCode"
                                type="text"
                                value={formData.postalCode}
                                onChange={handleChange}
                                required
                            />
                        </div>

                    </div>
                </div>

                {/* Rental Information */}

                <div className="form-section">
                    <h2>Rental Information</h2>

                    <div className="form-grid">

                        <div className="form-group">
                            <label htmlFor="monthlyRent">
                                Monthly Rent *
                            </label>

                            <input
                                id="monthlyRent"
                                name="monthlyRent"
                                type="number"
                                min="0"
                                value={formData.monthlyRent}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="securityDeposit">
                                Security Deposit *
                            </label>

                            <input
                                id="securityDeposit"
                                name="securityDeposit"
                                type="number"
                                min="0"
                                value={formData.securityDeposit}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="maintenanceCharge">
                                Maintenance Charge
                            </label>

                            <input
                                id="maintenanceCharge"
                                name="maintenanceCharge"
                                type="number"
                                min="0"
                                value={formData.maintenanceCharge}
                                onChange={handleChange}
                            />
                        </div>

                    </div>
                </div>

                {/* Property Details */}

                <div className="form-section">
                    <h2>Property Details</h2>

                    <div className="form-grid">

                        <div className="form-group">
                            <label htmlFor="bedrooms">
                                Bedrooms
                            </label>

                            <input
                                id="bedrooms"
                                name="bedrooms"
                                type="number"
                                min="0"
                                value={formData.bedrooms}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="bathrooms">
                                Bathrooms
                            </label>

                            <input
                                id="bathrooms"
                                name="bathrooms"
                                type="number"
                                min="0"
                                value={formData.bathrooms}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="area">
                                Area (sq.ft)
                            </label>

                            <input
                                id="area"
                                name="area"
                                type="number"
                                min="0"
                                value={formData.area}
                                onChange={handleChange}
                            />
                        </div>

                    </div>

                    <div className="checkbox-group">

                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                name="parkingAvailable"
                                checked={formData.parkingAvailable}
                                onChange={handleChange}
                            />
                            Parking Available
                        </label>

                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                name="balconyAvailable"
                                checked={formData.balconyAvailable}
                                onChange={handleChange}
                            />
                            Balcony Available
                        </label>

                    </div>
                </div>

                {/* Messages */}

                {error && (
                    <div className="form-error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="form-success">
                        {success}
                    </div>
                )}

                {/* Actions */}

                <div className="form-actions">

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => navigate("/properties")}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={saving}
                    >
                        {saving ? "Updating..." : "Update Property"}
                    </button>

                </div>

            </form>

        </section>
    );
};

export default EditProperty;