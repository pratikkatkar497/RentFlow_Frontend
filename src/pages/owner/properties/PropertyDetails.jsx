
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Building2,
    MapPin,
    Home,
    CheckCircle2,
    Users,
    Wrench,
    Ban,
    Edit,
    Settings,
    Loader2,
    AlertCircle,
    IndianRupee,
    BedDouble,
    Ruler,
    RefreshCw,
} from "lucide-react";

import {
    getPropertyById,
    deleteProperty,
} from "../../../services/propertyService";

import "./PropertyDetails.css";

const numberFormatter = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
});

const currencyFormatter = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
});

const formatNumber = (value) => {
    if (value === null || value === undefined || value === "") {
        return "—";
    }

    const number = Number(value);

    return Number.isFinite(number)
        ? numberFormatter.format(number)
        : "—";
};

const formatCurrency = (value) => {
    if (value === null || value === undefined || value === "") {
        return "Not available";
    }

    const amount = Number(value);

    return Number.isFinite(amount)
        ? `₹${currencyFormatter.format(amount)}`
        : "Not available";
};

const formatRange = (min, max, formatter, suffix = "") => {
    if (
        min === null ||
        min === undefined ||
        max === null ||
        max === undefined ||
        min === "" ||
        max === ""
    ) {
        return "Not available";
    }

    const minimum = Number(min);
    const maximum = Number(max);

    if (!Number.isFinite(minimum) || !Number.isFinite(maximum)) {
        return "Not available";
    }

    const formattedMin = formatter(minimum);
    const formattedMax = formatter(maximum);

    if (minimum === maximum) {
        return `${formattedMin}${suffix}`;
    }

    return `${formattedMin} – ${formattedMax}${suffix}`;
};

const getStatusConfig = (status) => {
    const normalizedStatus = String(status || "UNKNOWN").toUpperCase();

    const configs = {
        AVAILABLE: {
            label: "Available",
            className: "badge-available",
        },
        OCCUPIED: {
            label: "Occupied",
            className: "badge-occupied",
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
        configs[normalizedStatus] || {
            label: normalizedStatus.replaceAll("_", " "),
            className: "badge-default",
        }
    );
};

const PropertyDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const requestIdRef = useRef(0);

    const [property, setProperty] = useState(null);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState("");
    const [retryKey, setRetryKey] = useState(0);

    /*
     * Load property details.
     * Ignore outdated requests when the ID changes or a retry starts.
     */
    useEffect(() => {
        let isActive = true;
        const requestId = ++requestIdRef.current;

        const loadProperty = async () => {
            setLoading(true);
            setError("");

            if (!id || id === "undefined") {
                setProperty(null);
                setError("Invalid property ID.");
                setLoading(false);
                return;
            }

            try {
                const response = await getPropertyById(id);
                const propertyData = response?.data ?? response;

                if (!propertyData?.id) {
                    throw new Error(
                        "Invalid property response received from server."
                    );
                }

                if (
                    !isActive ||
                    requestId !== requestIdRef.current
                ) {
                    return;
                }

                setProperty(propertyData);
            } catch (err) {
                if (
                    !isActive ||
                    requestId !== requestIdRef.current
                ) {
                    return;
                }

                console.error("Failed to load property:", err);

                setError(
                    err?.response?.data?.message ||
                    err?.message ||
                    "Failed to load property. Please try again."
                );
            } finally {
                if (
                    isActive &&
                    requestId === requestIdRef.current
                ) {
                    setLoading(false);
                }
            }
        };

        loadProperty();

        return () => {
            isActive = false;
            requestIdRef.current += 1;
        };
    }, [id, retryKey]);

    const handleRetry = useCallback(() => {
        setRetryKey((previous) => previous + 1);
    }, []);

    const handleBack = useCallback(() => {
        navigate("/properties");
    }, [navigate]);

    const handleManageUnits = useCallback(() => {
        if (!property?.id) return;

        navigate(`/properties/${property.id}/units`);
    }, [navigate, property?.id]);

    const handleEditProperty = useCallback(() => {
        if (!property?.id) return;

        navigate(`/properties/${property.id}/edit`);
    }, [navigate, property?.id]);

    /*
     * Delete only when the current user has property-master permission.
     */
    const handleDelete = async () => {
        if (!property?.id || !property.canManagePropertyMaster || deleting) {
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete "${property.propertyName}"?`
        );

        if (!confirmed) return;

        try {
            setDeleting(true);
            setError("");

            await deleteProperty(property.id);

            navigate("/properties", { replace: true });
        } catch (err) {
            console.error("Failed to delete property:", err);

            setError(
                err?.response?.data?.message ||
                "Failed to delete property. Please try again."
            );
        } finally {
            setDeleting(false);
        }
    };

    /*
     * Loading state
     */
    if (loading) {
        return (
            <main className="property-details-page">
                <div className="property-details-state">
                    <div className="property-state-icon">
                        <Loader2
                            size={27}
                            className="loading-spinner"
                        />
                    </div>

                    <h3>Loading property details</h3>
                    <p>Please wait while we retrieve your property information.</p>
                </div>
            </main>
        );
    }

    /*
     * Error state
     */
    if (error && !property) {
        return (
            <main className="property-details-page">
                <div className="property-details-state error-state">
                    <div className="property-state-icon">
                        <AlertCircle size={27} />
                    </div>

                    <h3>Unable to load property</h3>
                    <p>{error}</p>

                    <div className="property-state-actions">
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={handleBack}
                        >
                            <ArrowLeft size={16} />
                            Back to Properties
                        </button>

                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={handleRetry}
                        >
                            <RefreshCw size={16} />
                            Try Again
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    if (!property) {
        return null;
    }

    /*
     * Derived property values
     */
    const totalUnits = Number(property.totalUnits) || 0;
    const availableUnits = Number(property.availableUnits) || 0;
    const occupiedUnits = Number(property.occupiedUnits) || 0;
    const maintenanceUnits = Number(property.maintenanceUnits) || 0;
    const inactiveUnits = Number(property.inactiveUnits) || 0;

    const status = getStatusConfig(property.status);

    const address = [
        property.addressLine1,
        property.addressLine2,
        property.city,
        property.state,
        property.postalCode || property.pincode,
    ]
        .filter(Boolean)
        .join(", ");

    const rentRange = formatRange(
        property.minRent,
        property.maxRent,
        formatCurrency
    );

    const bedroomRange = formatRange(
        property.minBedrooms,
        property.maxBedrooms,
        (value) => `${formatNumber(value)} BHK`
    );

    const areaRange = formatRange(
        property.minArea,
        property.maxArea,
        formatNumber,
        " sq.ft"
    );

    const hasUnitSummary =
        totalUnits > 0 ||
        availableUnits > 0 ||
        occupiedUnits > 0 ||
        maintenanceUnits > 0 ||
        inactiveUnits > 0;

    return (
        <main className="property-details-page">

            {/* Page header */}
            <header className="property-details-header">
                <div className="property-details-header-left">
                    <button
                        type="button"
                        className="back-button"
                        onClick={handleBack}
                        aria-label="Back to properties"
                    >
                        <ArrowLeft size={19} />
                    </button>

                    <div className="property-heading-content">
                        <div className="property-breadcrumb">
                            Properties <span>/</span> {property.propertyName}
                        </div>

                        <h1>{property.propertyName}</h1>

                        <div className="property-heading-meta">
                            <span>{property.propertyType || "Property"}</span>

                            <span
                                className={`property-heading-status ${status.className}`}
                            >
                                <i />
                                {status.label}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="property-details-actions">
                    {property.canManagePropertyMaster && (
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={handleEditProperty}
                        >
                            <Edit size={16} />
                            Edit Property
                        </button>
                    )}

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleManageUnits}
                    >
                        <Settings size={16} />
                        Manage Units
                    </button>
                </div>
            </header>

            {/* Inline operation error */}
            {error && (
                <div className="property-inline-error" role="alert">
                    <AlertCircle size={17} />
                    <span>{error}</span>
                </div>
            )}

            {/* Property overview */}
            <section className="property-overview">
                <div className="property-overview-icon">
                    <Building2 size={35} />
                </div>

                <div className="property-overview-content">
                    <span className="section-label">PROPERTY OVERVIEW</span>

                    <h2>{property.propertyName}</h2>

                    {property.description && (
                        <p>{property.description}</p>
                    )}

                    <div className="property-address">
                        <MapPin size={17} />
                        <span>{address || "Address not available"}</span>
                    </div>
                </div>
            </section>

            {/* Unit statistics */}
            <section className="property-section">
                <div className="property-section-header">
                    <div>
                        <span className="section-label">UNIT OVERVIEW</span>
                        <h2>Building occupancy</h2>
                        <p className="property-section-description">
                            Current unit availability and occupancy.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleManageUnits}
                    >
                        <Home size={16} />
                        View Units
                    </button>
                </div>

                <div className="property-stat-grid">
                    <div className="property-stat-card stat-total">
                        <div className="property-stat-icon">
                            <Building2 size={19} />
                        </div>

                        <div>
                            <span>Total Units</span>
                            <strong>{totalUnits}</strong>
                        </div>
                    </div>

                    <div className="property-stat-card stat-available">
                        <div className="property-stat-icon">
                            <CheckCircle2 size={19} />
                        </div>

                        <div>
                            <span>Available</span>
                            <strong>{availableUnits}</strong>
                        </div>
                    </div>

                    <div className="property-stat-card stat-occupied">
                        <div className="property-stat-icon">
                            <Users size={19} />
                        </div>

                        <div>
                            <span>Occupied</span>
                            <strong>{occupiedUnits}</strong>
                        </div>
                    </div>

                    <div className="property-stat-card stat-maintenance">
                        <div className="property-stat-icon">
                            <Wrench size={19} />
                        </div>

                        <div>
                            <span>Maintenance</span>
                            <strong>{maintenanceUnits}</strong>
                        </div>
                    </div>

                    <div className="property-stat-card stat-inactive">
                        <div className="property-stat-icon">
                            <Ban size={19} />
                        </div>

                        <div>
                            <span>Inactive</span>
                            <strong>{inactiveUnits}</strong>
                        </div>
                    </div>
                </div>

                {hasUnitSummary && totalUnits > 0 && (
                    <div className="property-occupancy">
                        <div className="property-occupancy-heading">
                            <span>Unit distribution</span>
                            <strong>
                                {Math.round(
                                    (occupiedUnits / totalUnits) * 100
                                )}% occupied
                            </strong>
                        </div>

                        <div
                            className="property-occupancy-bar"
                            role="img"
                            aria-label={`${occupiedUnits} of ${totalUnits} units occupied`}
                        >
                            <span
                                className="occupancy-segment occupied-segment"
                                style={{
                                    width: `${Math.min(
                                        100,
                                        (occupiedUnits / totalUnits) * 100
                                    )}%`,
                                }}
                            />

                            <span
                                className="occupancy-segment available-segment"
                                style={{
                                    width: `${Math.min(
                                        100,
                                        (availableUnits / totalUnits) * 100
                                    )}%`,
                                }}
                            />

                            <span
                                className="occupancy-segment maintenance-segment"
                                style={{
                                    width: `${Math.min(
                                        100,
                                        (maintenanceUnits / totalUnits) * 100
                                    )}%`,
                                }}
                            />
                        </div>
                    </div>
                )}
            </section>

            {/* Unit market summary */}
            <section className="property-section">
                <div className="property-section-header">
                    <div>
                        <span className="section-label">UNIT MARKET SUMMARY</span>
                        <h2>Available configurations</h2>
                        <p className="property-section-description">
                            Rent and configuration ranges across units.
                        </p>
                    </div>
                </div>

                <div className="property-market-grid">
                    <div className="property-market-card">
                        <div className="property-market-icon">
                            <IndianRupee size={18} />
                        </div>

                        <span className="property-market-label">
                            Monthly Rent
                        </span>

                        <strong>{rentRange}</strong>
                        <small>Across units</small>
                    </div>

                    <div className="property-market-card">
                        <div className="property-market-icon">
                            <BedDouble size={18} />
                        </div>

                        <span className="property-market-label">
                            Configuration
                        </span>

                        <strong>{bedroomRange}</strong>
                        <small>Bedroom range</small>
                    </div>

                    <div className="property-market-card">
                        <div className="property-market-icon">
                            <Ruler size={18} />
                        </div>

                        <span className="property-market-label">
                            Unit Area
                        </span>

                        <strong>{areaRange}</strong>
                        <small>Area range</small>
                    </div>
                </div>
            </section>

            {/* Property information */}
            <section className="property-section">
                <div className="property-section-header">
                    <div>
                        <span className="section-label">PROPERTY INFORMATION</span>
                        <h2>Building details</h2>
                    </div>
                </div>

                <div className="property-information-grid">
                    <div className="property-info-item">
                        <span>Property Type</span>
                        <strong>{property.propertyType || "—"}</strong>
                    </div>

                    <div className="property-info-item">
                        <span>Property Status</span>
                        <strong
                            className={`property-status-text ${status.className}`}
                        >
                            {status.label}
                        </strong>
                    </div>

                    <div className="property-info-item">
                        <span>City</span>
                        <strong>{property.city || "—"}</strong>
                    </div>

                    <div className="property-info-item">
                        <span>State</span>
                        <strong>{property.state || "—"}</strong>
                    </div>

                    <div className="property-info-item">
                        <span>Postal Code</span>
                        <strong>
                            {property.postalCode || property.pincode || "—"}
                        </strong>
                    </div>
                </div>
            </section>

            {/* Unit management call to action */}
            <section className="property-unit-cta">
                <div className="property-unit-cta-content">
                    <div className="property-unit-cta-icon">
                        <Home size={23} />
                    </div>

                    <div>
                        <h3>Manage individual units</h3>
                        <p>
                            Add flats, update unit details, check availability
                            and manage occupancy.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleManageUnits}
                >
                    Manage Units
                    <ArrowLeft
                        size={15}
                        className="property-cta-arrow"
                    />
                </button>
            </section>

            {/* Property master management */}
            {property.canManagePropertyMaster && (
                <section className="property-danger-zone">
                    <div>
                        <h3>Property management</h3>
                        <p>
                            Delete this property only when it is no longer
                            required.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="btn btn-danger"
                        onClick={handleDelete}
                        disabled={deleting}
                    >
                        {deleting ? (
                            <>
                                <Loader2
                                    size={16}
                                    className="loading-spinner"
                                />
                                Deleting...
                            </>
                        ) : (
                            <>
                                <Ban size={16} />
                                Delete Property
                            </>
                        )}
                    </button>
                </section>
            )}
        </main>
    );
};

export default PropertyDetails;
