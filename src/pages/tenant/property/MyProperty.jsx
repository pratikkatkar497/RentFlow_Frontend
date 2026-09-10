
import { useCallback, useEffect, useState } from "react";
import {
    Building2,
    CalendarDays,
    Car,
    CheckCircle2,
    ChevronRight,
    Home,
    IndianRupee,
    MapPin,
    RefreshCw,
    User,
    Waves,
    XCircle
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { getMyProperty } from "../../../services/propertyService";
import "./MyProperty.css";

const MyProperty = () => {

    const navigate = useNavigate();

    const [property, setProperty] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const fetchProperty = useCallback(async (isRefresh = false) => {

        try {

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await getMyProperty();

            if (!response?.success) {
                throw new Error(
                    response?.message || "Unable to fetch property details."
                );
            }

            setProperty(response.data || null);

        } catch (err) {

            console.error("Failed to fetch tenant property:", err);

            if (err.response?.status === 401) {
                setError("Your session has expired. Please login again.");
            } else if (err.response?.status === 403) {
                setError("You are not authorized to view this property.");
            } else {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load your property details."
                );
            }

        } finally {

            setLoading(false);
            setRefreshing(false);
        }

    }, []);

    useEffect(() => {
        fetchProperty();
    }, [fetchProperty]);

    const formatCurrency = (value) => {

        if (
            value === null ||
            value === undefined ||
            value === "" ||
            Number.isNaN(Number(value))
        ) {
            return "—";
        }

        return `₹${Number(value).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        })}`;
    };

    const formatNumber = (value) => {

        if (
            value === null ||
            value === undefined ||
            value === "" ||
            Number.isNaN(Number(value))
        ) {
            return "—";
        }

        return Number(value).toLocaleString("en-IN");
    };

    const getPropertyTypeLabel = (type) => {

        if (!type) {
            return "Property";
        }

        return type
            .toLowerCase()
            .replace(/_/g, " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const getStatusClass = (status) => {

        switch (status) {
            case "RENTED":
                return "property-status-rented";

            case "AVAILABLE":
                return "property-status-available";

            case "MAINTENANCE":
                return "property-status-maintenance";

            default:
                return "property-status-default";
        }
    };

    const getStatusLabel = (status) => {

        if (!status) {
            return "Unknown";
        }

        return status
            .toLowerCase()
            .replace(/_/g, " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const getFullAddress = () => {

        if (!property) {
            return "";
        }

        return [
            property.addressLine1,
            property.addressLine2,
            property.city,
            property.state,
            property.country,
            property.postalCode
        ]
            .filter(Boolean)
            .join(", ");
    };

    if (loading) {
        return (
            <div className="my-property-page">

                <div className="my-property-header">
                    <div>
                        <div className="property-skeleton skeleton-title"></div>
                        <div className="property-skeleton skeleton-subtitle"></div>
                    </div>

                    <div className="property-skeleton skeleton-button"></div>
                </div>

                <div className="property-skeleton-hero">
                    <div className="property-skeleton skeleton-icon"></div>

                    <div className="property-skeleton-content">
                        <div className="property-skeleton skeleton-hero-title"></div>
                        <div className="property-skeleton skeleton-hero-text"></div>
                    </div>
                </div>

                <div className="property-content-grid">

                    <div className="property-skeleton-panel">
                        <div className="property-skeleton skeleton-panel-title"></div>
                        <div className="property-skeleton skeleton-row"></div>
                        <div className="property-skeleton skeleton-row"></div>
                        <div className="property-skeleton skeleton-row"></div>
                        <div className="property-skeleton skeleton-row"></div>
                    </div>

                    <div className="property-skeleton-panel">
                        <div className="property-skeleton skeleton-panel-title"></div>
                        <div className="property-skeleton skeleton-row"></div>
                        <div className="property-skeleton skeleton-row"></div>
                        <div className="property-skeleton skeleton-row"></div>
                        <div className="property-skeleton skeleton-row"></div>
                    </div>

                </div>
            </div>
        );
    }

    return (
        <div className="my-property-page">

            {/* HEADER */}
            <div className="my-property-header">

                <div>
                    <h1>My Property</h1>
                    <p>
                        View details about the property currently assigned to you.
                    </p>
                </div>

                <button
                    type="button"
                    className="property-refresh-btn"
                    onClick={() => fetchProperty(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={17}
                        className={refreshing ? "refresh-spinning" : ""}
                    />

                    <span>
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </span>
                </button>

            </div>

            {/* ERROR */}
            {error && (
                <div className="property-error-state">

                    <div className="property-error-icon">
                        <XCircle size={28} />
                    </div>

                    <div className="property-error-content">
                        <h3>Unable to load property</h3>
                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={() => fetchProperty()}
                        >
                            Try Again
                        </button>
                    </div>

                </div>
            )}

            {/* NO PROPERTY */}
            {!error && !property && (
                <div className="property-empty-state">

                    <div className="property-empty-icon">
                        <Building2 size={34} />
                    </div>

                    <h2>No Property Assigned</h2>

                    <p>
                        You currently don't have a property assigned to your
                        tenant account.
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/tenant/dashboard")}
                    >
                        Go to Dashboard
                    </button>

                </div>
            )}

            {/* PROPERTY */}
            {!error && property && (
                <>
                    {/* HERO */}
                    <section className="property-overview-card">

                        <div className="property-overview-icon">
                            <Building2 size={30} />
                        </div>

                        <div className="property-overview-main">

                            <div className="property-overview-title-row">

                                <div>
                                    <span className="property-eyebrow">
                                        Assigned Property
                                    </span>

                                    <h2>{property.propertyName}</h2>
                                </div>

                                <span
                                    className={`property-status-badge ${getStatusClass(
                                        property.status
                                    )}`}
                                >
                                    <CheckCircle2 size={14} />
                                    {getStatusLabel(property.status)}
                                </span>

                            </div>

                            <p className="property-overview-description">
                                {property.description ||
                                    "No property description available."}
                            </p>

                            <div className="property-overview-meta">

                                <span>
                                    <Home size={15} />
                                    {getPropertyTypeLabel(property.propertyType)}
                                </span>

                                <span>
                                    <Home size={15} />
                                    {formatNumber(property.bedrooms)} Bedrooms
                                </span>

                                <span>
                                    <Waves size={15} />
                                    {formatNumber(property.bathrooms)} Bathrooms
                                </span>

                                <span>
                                    <Building2 size={15} />
                                    {formatNumber(property.area)} sq. ft.
                                </span>

                            </div>

                        </div>

                    </section>

                    {/* MAIN CONTENT */}
                    <div className="property-content-grid">

                        {/* PROPERTY DETAILS */}
                        <section className="property-panel">

                            <div className="property-panel-header">
                                <div className="property-panel-icon">
                                    <Building2 size={18} />
                                </div>

                                <div>
                                    <h3>Property Details</h3>
                                    <p>Basic information about your home</p>
                                </div>
                            </div>

                            <div className="property-details-list">

                                <div className="property-detail-row">
                                    <span>Property Type</span>
                                    <strong>
                                        {getPropertyTypeLabel(
                                            property.propertyType
                                        )}
                                    </strong>
                                </div>

                                <div className="property-detail-row">
                                    <span>Bedrooms</span>
                                    <strong>
                                        {formatNumber(property.bedrooms)}
                                    </strong>
                                </div>

                                <div className="property-detail-row">
                                    <span>Bathrooms</span>
                                    <strong>
                                        {formatNumber(property.bathrooms)}
                                    </strong>
                                </div>

                                <div className="property-detail-row">
                                    <span>Area</span>
                                    <strong>
                                        {property.area
                                            ? `${formatNumber(property.area)} sq. ft.`
                                            : "—"}
                                    </strong>
                                </div>

                                <div className="property-detail-row">
                                    <span>Parking</span>
                                    <strong>
                                        {property.parkingAvailable ? (
                                            <span className="property-feature-enabled">
                                                <CheckCircle2 size={14} />
                                                Available
                                            </span>
                                        ) : (
                                            <span className="property-feature-disabled">
                                                <XCircle size={14} />
                                                Not Available
                                            </span>
                                        )}
                                    </strong>
                                </div>

                                <div className="property-detail-row">
                                    <span>Balcony</span>
                                    <strong>
                                        {property.balconyAvailable ? (
                                            <span className="property-feature-enabled">
                                                <CheckCircle2 size={14} />
                                                Available
                                            </span>
                                        ) : (
                                            <span className="property-feature-disabled">
                                                <XCircle size={14} />
                                                Not Available
                                            </span>
                                        )}
                                    </strong>
                                </div>

                            </div>

                        </section>

                        {/* RENT */}
                        <section className="property-panel">

                            <div className="property-panel-header">
                                <div className="property-panel-icon rent-panel-icon">
                                    <IndianRupee size={18} />
                                </div>

                                <div>
                                    <h3>Rent & Deposit</h3>
                                    <p>Your property financial details</p>
                                </div>
                            </div>

                            <div className="property-financial-grid">

                                <div className="property-financial-card">
                                    <span>Monthly Rent</span>
                                    <strong>
                                        {formatCurrency(property.monthlyRent)}
                                    </strong>
                                    <small>Per month</small>
                                </div>

                                <div className="property-financial-card">
                                    <span>Security Deposit</span>
                                    <strong>
                                        {formatCurrency(
                                            property.securityDeposit
                                        )}
                                    </strong>
                                    <small>Deposit amount</small>
                                </div>

                                <div className="property-financial-card">
                                    <span>Maintenance</span>
                                    <strong>
                                        {formatCurrency(
                                            property.maintenanceCharge
                                        )}
                                    </strong>
                                    <small>Monthly charge</small>
                                </div>

                            </div>

                        </section>

                        {/* ADDRESS */}
                        <section className="property-panel">

                            <div className="property-panel-header">
                                <div className="property-panel-icon address-panel-icon">
                                    <MapPin size={18} />
                                </div>

                                <div>
                                    <h3>Property Address</h3>
                                    <p>Location of your assigned property</p>
                                </div>
                            </div>

                            <div className="property-address">

                                <MapPin size={20} />

                                <div>
                                    <strong>
                                        {property.addressLine1 || "Address unavailable"}
                                    </strong>

                                    {property.addressLine2 && (
                                        <span>{property.addressLine2}</span>
                                    )}

                                    <span>
                                        {[
                                            property.city,
                                            property.state,
                                            property.postalCode
                                        ]
                                            .filter(Boolean)
                                            .join(", ")}
                                    </span>

                                    {property.country && (
                                        <span>{property.country}</span>
                                    )}
                                </div>

                            </div>

                        </section>

                        {/* OWNER */}
                        <section className="property-panel">

                            <div className="property-panel-header">
                                <div className="property-panel-icon owner-panel-icon">
                                    <User size={18} />
                                </div>

                                <div>
                                    <h3>Property Owner</h3>
                                    <p>Your property's owner</p>
                                </div>
                            </div>

                            <div className="property-owner-card">

                                <div className="property-owner-avatar">
                                    <User size={20} />
                                </div>

                                <div>
                                    <span>Owner</span>
                                    <strong>
                                        {property.ownerName || "Owner unavailable"}
                                    </strong>
                                </div>

                            </div>

                        </section>

                    </div>

                    {/* QUICK ACTIONS */}
                    <section className="property-quick-actions">

                        <div className="quick-actions-heading">
                            <div>
                                <h3>Quick Actions</h3>
                                <p>Manage your rental information</p>
                            </div>
                        </div>

                        <div className="quick-actions-grid">

                            <button
                                type="button"
                                onClick={() => navigate("/tenant/lease")}
                            >
                                <div className="quick-action-icon">
                                    <CalendarDays size={19} />
                                </div>

                                <div>
                                    <strong>My Lease</strong>
                                    <span>
                                        View your lease details
                                    </span>
                                </div>

                                <ChevronRight size={17} />
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate("/tenant/payments")}
                            >
                                <div className="quick-action-icon payment-action-icon">
                                    <IndianRupee size={19} />
                                </div>

                                <div>
                                    <strong>Payments</strong>
                                    <span>
                                        View rent and payment history
                                    </span>
                                </div>

                                <ChevronRight size={17} />
                            </button>

                            <button
                                type="button"
                                onClick={() =>
                                    navigate("/tenant/maintenance")
                                }
                            >
                                <div className="quick-action-icon maintenance-action-icon">
                                    <Car size={19} />
                                </div>

                                <div>
                                    <strong>Maintenance</strong>
                                    <span>
                                        View maintenance requests
                                    </span>
                                </div>

                                <ChevronRight size={17} />
                            </button>

                        </div>

                    </section>

                    <div className="property-address-hidden">
                        {getFullAddress()}
                    </div>
                </>
            )}

        </div>
    );
};

export default MyProperty;

