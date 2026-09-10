import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    getPropertyById,
    deleteProperty
} from "../../../services/propertyService";
import "./PropertyDetails.css";

const PropertyDetails = () => {

    const { id } = useParams();
    const navigate = useNavigate();
    const [deleting, setDeleting] = useState(false);
const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [property, setProperty] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchProperty = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await getPropertyById(id);

setProperty(response.data);
            } catch (error) {
    console.error("Failed to delete property:", error);

    const message =
        error.response?.data?.message ||
        "Failed to delete property.";

    setError(message);
    setShowDeleteConfirm(false);
} finally {
                setLoading(false);
            }
        };

        fetchProperty();
    }, [id]);

    const handleDelete = async () => {
    try {
        setDeleting(true);
        setError("");

        await deleteProperty(id);

        navigate("/properties");
    } catch (err) {
        console.error("Failed to delete property:", err);

        setError(
            err.response?.data?.message ||
            "Unable to delete property. Please try again."
        );

        setDeleting(false);
        setShowDeleteConfirm(false);
    }
};

    if (loading) {
        return (
            <div className="property-details-page">
                <div className="property-details-loading">
                    <div className="details-skeleton title"></div>
                    <div className="details-skeleton large"></div>
                    <div className="details-skeleton"></div>
                    <div className="details-skeleton"></div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="property-details-page">
                <div className="property-details-error">
                    <h2>Unable to Load Property</h2>
                    <p>{error}</p>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate("/properties")}
                    >
                        Back to Properties
                    </button>
                </div>
            </div>
        );
    }

    if (!property) {
        return (
            <div className="property-details-page">
                <div className="property-details-error">
                    <h2>Property Not Found</h2>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => navigate("/properties")}
                    >
                        Back to Properties
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="property-details-page">

            {/* Header */}
            <div className="property-details-header">

                <div>
                    <button
                        type="button"
                        className="back-button"
                        onClick={() => navigate("/properties")}
                    >
                        ← Back to Properties
                    </button>

                    <h1>{property.propertyName}</h1>

                    <p>
                        {property.city}, {property.state}
                    </p>
                </div>

                <div className="property-details-actions">

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() =>
                            navigate(`/properties/${property.id}/edit`)
                        }
                    >
                        Edit Property
                    </button>

                    <button
    type="button"
    className="btn btn-danger"
    onClick={() => setShowDeleteConfirm(true)}
    disabled={deleting}
>
    {deleting ? "Deleting..." : "Delete Property"}
</button>

                </div>

{showDeleteConfirm && (
    <div className="delete-modal-overlay">

        <div className="delete-modal">

            <h2>Delete Property?</h2>

            <p>
                Are you sure you want to delete{" "}
                <strong>{property.propertyName}</strong>?
                This action cannot be undone.
            </p>

            <div className="delete-modal-actions">

                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={deleting}
                >
                    Cancel
                </button>

                <button
                    type="button"
                    className="btn btn-danger"
                    onClick={handleDelete}
                    disabled={deleting}
                >
                    {deleting ? "Deleting..." : "Yes, Delete"}
                </button>

            </div>

        </div>

    </div>
)}
            </div>


            {/* Main Content */}
            <div className="property-details-grid">

                {/* Property Image */}
                <section className="property-details-image-card">

                    <div className="property-details-image">
                        🏠
                    </div>

                    <div className="property-status-wrapper">

                        <span className={`property-details-status status-${property.status?.toLowerCase()}`}>
                            {property.status}
                        </span>

                        <span className="property-details-type">
                            {property.propertyType}
                        </span>

                    </div>

                </section>


                {/* Property Information */}
                <section className="property-details-card">

                    <div className="section-heading">
                        <h2>Property Information</h2>
                    </div>

                    <div className="details-list">

                        <div className="detail-item">
                            <span>Property Name</span>
                            <strong>{property.propertyName || "-"}</strong>
                        </div>

                        <div className="detail-item">
                            <span>Property Type</span>
                            <strong>{property.propertyType || "-"}</strong>
                        </div>

                        <div className="detail-item">
                            <span>Description</span>
                            <strong>{property.description || "-"}</strong>
                        </div>

                    </div>

                </section>


                {/* Address */}
                <section className="property-details-card">

                    <div className="section-heading">
                        <h2>Address</h2>
                    </div>

                    <div className="details-list">

                        <div className="detail-item">
                            <span>Address Line 1</span>
                            <strong>{property.addressLine1 || "-"}</strong>
                        </div>

                        <div className="detail-item">
                            <span>Address Line 2</span>
                            <strong>{property.addressLine2 || "-"}</strong>
                        </div>

                        <div className="detail-item">
                            <span>City</span>
                            <strong>{property.city || "-"}</strong>
                        </div>

                        <div className="detail-item">
                            <span>State</span>
                            <strong>{property.state || "-"}</strong>
                        </div>

                        <div className="detail-item">
                            <span>Country</span>
                            <strong>{property.country || "-"}</strong>
                        </div>

                        <div className="detail-item">
                            <span>Postal Code</span>
                            <strong>{property.postalCode || "-"}</strong>
                        </div>

                    </div>

                </section>


                {/* Rental Information */}
                <section className="property-details-card">

                    <div className="section-heading">
                        <h2>Rental Information</h2>
                    </div>

                    <div className="details-list">

                        <div className="detail-item">
                            <span>Monthly Rent</span>
                            <strong>
                                ₹{Number(property.monthlyRent || 0).toLocaleString("en-IN")}
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>Security Deposit</span>
                            <strong>
                                ₹{Number(property.securityDeposit || 0).toLocaleString("en-IN")}
                            </strong>
                        </div>

                        <div className="detail-item">
                            <span>Maintenance Charge</span>
                            <strong>
                                ₹{Number(property.maintenanceCharge || 0).toLocaleString("en-IN")}
                            </strong>
                        </div>

                    </div>

                </section>


                {/* Property Features */}
                <section className="property-details-card">

                    <div className="section-heading">
                        <h2>Property Features</h2>
                    </div>

                    <div className="feature-grid">

                        <div className="feature-item">
                            <span>🛏</span>
                            <div>
                                <strong>{property.bedrooms ?? 0}</strong>
                                <small>Bedrooms</small>
                            </div>
                        </div>

                        <div className="feature-item">
                            <span>🛁</span>
                            <div>
                                <strong>{property.bathrooms ?? 0}</strong>
                                <small>Bathrooms</small>
                            </div>
                        </div>

                        <div className="feature-item">
                            <span>📐</span>
                            <div>
                                <strong>{property.area ?? 0}</strong>
                                <small>Sq. Ft.</small>
                            </div>
                        </div>

                        <div className="feature-item">
                            <span>🚗</span>
                            <div>
                                <strong>
                                    {property.parkingAvailable ? "Yes" : "No"}
                                </strong>
                                <small>Parking</small>
                            </div>
                        </div>

                        <div className="feature-item">
                            <span>🌿</span>
                            <div>
                                <strong>
                                    {property.balconyAvailable ? "Yes" : "No"}
                                </strong>
                                <small>Balcony</small>
                            </div>
                        </div>

                    </div>

                </section>


            </div>
                        
        </div>
    );
};

export default PropertyDetails;