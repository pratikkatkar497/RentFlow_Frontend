
import { memo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
    Building2,
    MapPin,
    Home,
    CheckCircle2,
    Users,
    BedDouble,
    Ruler,
    IndianRupee,
    Wrench,
    ArrowUpRight,
} from "lucide-react";

import "./PropertyCard.css";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
});

const formatCurrency = (value) => {
    if (value === null || value === undefined || value === "") {
        return null;
    }

    const amount = Number(value);

    return Number.isFinite(amount)
        ? `₹${currencyFormatter.format(amount)}`
        : null;
};

const formatRange = (min, max, formatter, fallback) => {
    if (
        min === null ||
        min === undefined ||
        max === null ||
        max === undefined ||
        min === "" ||
        max === ""
    ) {
        return fallback;
    }

    const formattedMin = formatter(min);
    const formattedMax = formatter(max);

    if (!formattedMin || !formattedMax) {
        return fallback;
    }

    return Number(min) === Number(max)
        ? formattedMin
        : `${formattedMin} – ${formattedMax}`;
};

const getPropertyStatus = (status) => {
    const normalizedStatus = String(status || "ACTIVE").toUpperCase();

    const statusConfig = {
        OCCUPIED: {
            label: "Occupied",
            className: "badge-occupied",
        },
        AVAILABLE: {
            label: "Available",
            className: "badge-available",
        },
        MAINTENANCE: {
            label: "Maintenance",
            className: "badge-maintenance",
        },
        INACTIVE: {
            label: "Inactive",
            className: "badge-inactive",
        },
        ACTIVE: {
            label: "Active",
            className: "badge-default",
        },
    };

    return (
        statusConfig[normalizedStatus] || {
            label: normalizedStatus.replaceAll("_", " "),
            className: "badge-default",
        }
    );
};

const PropertyCard = ({ property }) => {
    const navigate = useNavigate();

    const propertyId = property?.id;

    const totalUnits = Number(property?.totalUnits) || 0;
    const availableUnits = Number(property?.availableUnits) || 0;
    const occupiedUnits = Number(property?.occupiedUnits) || 0;
    const maintenanceUnits = Number(property?.maintenanceUnits) || 0;

    const status = getPropertyStatus(property?.status);

    const location =
        [property?.city, property?.state]
            .filter(Boolean)
            .join(", ") || "Location not available";

    const rentRange = formatRange(
        property?.minRent,
        property?.maxRent,
        formatCurrency,
        "Rent not set"
    );

    const bedroomRange = formatRange(
        property?.minBedrooms,
        property?.maxBedrooms,
        (value) => {
            const bedrooms = Number(value);

            return Number.isFinite(bedrooms)
                ? `${bedrooms} BHK`
                : null;
        },
        "Not specified"
    );

    const areaRange = formatRange(
        property?.minArea,
        property?.maxArea,
        (value) => {
            const area = Number(value);

            return Number.isFinite(area)
                ? `${numberFormatter.format(area)} sq.ft`
                : null;
        },
        "Not specified"
    );

    const handleViewProperty = useCallback(() => {
        if (propertyId == null) return;
        navigate(`/properties/${propertyId}`);
    }, [navigate, propertyId]);

    const handleManageUnits = useCallback(() => {
        if (propertyId == null) return;
        navigate(`/properties/${propertyId}/units`);
    }, [navigate, propertyId]);

    return (
        <article className="property-card">
            {/* Property visual header */}
            <div className="property-card-image">
                <div className="property-image-decoration">
                    <Building2 size={38} strokeWidth={1.5} />
                </div>

                <span
                    className={`property-status ${status.className}`}
                    aria-label={`Property status: ${status.label}`}
                >
                    <span className="property-status-dot" />
                    {status.label}
                </span>

                <span className="property-image-caption">
                    {property?.propertyType || "Property"}
                </span>
            </div>

            {/* Property information */}
            <div className="property-card-content">
                <div className="property-card-header">
                    <div className="property-card-title">
                        <h3 title={property?.propertyName || "Unnamed Property"}>
                            {property?.propertyName || "Unnamed Property"}
                        </h3>

                        <span className="property-type">
                            {property?.propertyType || "Property"}
                        </span>
                    </div>
                </div>

                {/* Location */}
                <p className="property-location" title={location}>
                    <MapPin size={15} />
                    <span>{location}</span>
                </p>

                {/* Unit statistics */}
                <div
                    className="property-unit-summary"
                    aria-label="Unit summary"
                >
                    <div className="property-summary-item">
                        <div className="property-summary-icon total-icon">
                            <Home size={16} />
                        </div>

                        <div className="property-summary-value">
                            <strong>{totalUnits}</strong>
                            <span>Total Units</span>
                        </div>
                    </div>

                    <div className="property-summary-item">
                        <div className="property-summary-icon available-icon">
                            <CheckCircle2 size={16} />
                        </div>

                        <div className="property-summary-value">
                            <strong>{availableUnits}</strong>
                            <span>Available</span>
                        </div>
                    </div>

                    <div className="property-summary-item">
                        <div className="property-summary-icon occupied-icon">
                            <Users size={16} />
                        </div>

                        <div className="property-summary-value">
                            <strong>{occupiedUnits}</strong>
                            <span>Occupied</span>
                        </div>
                    </div>
                </div>

                {/* Unit status breakdown */}
                {(totalUnits > 0 || maintenanceUnits > 0) && (
                    <div
                        className="property-unit-status"
                        aria-label="Unit availability breakdown"
                    >
                        <span className="unit-status-item available">
                            <i />
                            {availableUnits} Available
                        </span>

                        <span className="unit-status-item occupied">
                            <i />
                            {occupiedUnits} Occupied
                        </span>

                        {maintenanceUnits > 0 && (
                            <span className="unit-status-item maintenance">
                                <i />
                                {maintenanceUnits} Maintenance
                            </span>
                        )}
                    </div>
                )}

                {/* Property details */}
                <div className="property-unit-details">
                    <div className="property-detail-row">
                        <span className="property-detail-label">
                            <IndianRupee size={15} />
                            Monthly Rent
                        </span>

                        <strong title={rentRange}>{rentRange}</strong>
                    </div>

                    <div className="property-detail-row">
                        <span className="property-detail-label">
                            <BedDouble size={15} />
                            Configuration
                        </span>

                        <strong>{bedroomRange}</strong>
                    </div>

                    <div className="property-detail-row">
                        <span className="property-detail-label">
                            <Ruler size={15} />
                            Area
                        </span>

                        <strong>{areaRange}</strong>
                    </div>
                </div>

                {/* Actions */}
                <div className="property-card-actions">
                    <button
                        type="button"
                        className="property-view-btn"
                        onClick={handleViewProperty}
                        disabled={propertyId == null}
                    >
                        View Property
                        <ArrowUpRight size={15} />
                    </button>

                    <button
                        type="button"
                        className="property-manage-btn"
                        onClick={handleManageUnits}
                        disabled={propertyId == null}
                    >
                        <Wrench size={15} />
                        Manage Units
                    </button>
                </div>
            </div>
        </article>
    );
};

export default memo(PropertyCard);
