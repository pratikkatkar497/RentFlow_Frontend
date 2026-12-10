
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Plus,
    Home,
    Building2,
    BedDouble,
    Bath,
    Ruler,
    IndianRupee,
    Car,
    DoorOpen,
    Pencil,
    Eye,
    AlertCircle,
    RefreshCw,
    Search,
    CheckCircle,
} from "lucide-react";

import { getUnitsByProperty } from "../../../services/unitService";
import "./Units.css";

const formatCurrency = (value) => {
    if (value === null || value === undefined || value === "") {
        return "—";
    }

    const amount = Number(value);

    return Number.isFinite(amount)
        ? `₹${amount.toLocaleString("en-IN")}`
        : "—";
};

const formatArea = (value) => {
    if (value === null || value === undefined || value === "") {
        return "—";
    }

    const area = Number(value);

    return Number.isFinite(area)
        ? `${area.toLocaleString("en-IN")} sq.ft`
        : "—";
};

const formatStatus = (status) => {
    if (!status) return "Unknown";

    return String(status)
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getStatusClass = (status) => {
    const normalizedStatus = String(status || "").toUpperCase();

    switch (normalizedStatus) {
        case "AVAILABLE":
            return "unit-status available";
        case "OCCUPIED":
            return "unit-status occupied";
        case "MAINTENANCE":
            return "unit-status maintenance";
        case "INACTIVE":
            return "unit-status inactive";
        default:
            return "unit-status";
    }
};

const Units = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const requestIdRef = useRef(0);

    const [units, setUnits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [retryKey, setRetryKey] = useState(0);

    // Read the success message passed by CreateUnit.
    const successMessage =
        typeof location.state?.success === "string"
            ? location.state.success
            : "";

    // Remove the navigation state after reading it.
    // This prevents the same success message appearing again
    // if the user revisits this page through browser history.
    useEffect(() => {
        if (successMessage) {
            navigate(location.pathname, {
                replace: true,
                state: null,
            });
        }
    }, [
        successMessage,
        location.pathname,
        navigate,
    ]);

    const loadUnits = useCallback(async () => {
        if (!id || id === "undefined") {
            setUnits([]);
            setError("Invalid property ID.");
            setLoading(false);
            return;
        }

        const currentRequestId = ++requestIdRef.current;

        try {
            setLoading(true);
            setError("");

            const response = await getUnitsByProperty(id);

            // Ignore an outdated response if another request
            // has already started.
            if (currentRequestId !== requestIdRef.current) {
                return;
            }

            const unitData =
                response?.data?.content ??
                response?.data ??
                response?.content ??
                response;

            if (Array.isArray(unitData)) {
                setUnits(unitData);
            } else if (Array.isArray(unitData?.content)) {
                setUnits(unitData.content);
            } else {
                setUnits([]);
            }
        } catch (err) {
            if (currentRequestId !== requestIdRef.current) {
                return;
            }

            console.error("Failed to load units:", err);

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to load units. Please try again."
            );
        } finally {
            if (currentRequestId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, [id]);

    useEffect(() => {
        loadUnits();

        return () => {
            // Prevent state updates from an outdated request.
            requestIdRef.current += 1;
        };
    }, [loadUnits, retryKey]);

    const unitSummary = useMemo(() => {
        return units.reduce(
            (summary, unit) => {
                const status = String(unit.status || "").toUpperCase();

                summary.total += 1;

                if (status === "AVAILABLE") summary.available += 1;
                if (status === "OCCUPIED") summary.occupied += 1;
                if (status === "MAINTENANCE") summary.maintenance += 1;

                return summary;
            },
            {
                total: 0,
                available: 0,
                occupied: 0,
                maintenance: 0,
            }
        );
    }, [units]);

    const filteredUnits = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();

        if (!query) return units;

        return units.filter((unit) => {
            const unitNumber = String(unit.unitNumber || "").toLowerCase();
            const status = formatStatus(unit.status).toLowerCase();

            return (
                unitNumber.includes(query) ||
                status.includes(query)
            );
        });
    }, [units, searchTerm]);

    const handleCreateUnit = () => {
        navigate(`/properties/${id}/units/new`);
    };

    const handleViewUnit = (unitId) => {
        if (!unitId) return;

        navigate(`/units/${unitId}`);
    };

    const handleEditUnit = (unitId) => {
        if (!unitId) return;

        navigate(`/units/${unitId}/edit`);
    };

    const handleRetry = () => {
        setRetryKey((previous) => previous + 1);
    };

    if (loading) {
        return (
            <div className="units-page">
                <div className="units-header">
                    <div>
                        <div className="skeleton skeleton-title" />
                        <div className="skeleton skeleton-subtitle" />
                    </div>
                </div>

                <div className="units-grid">
                    {[1, 2, 3].map((item) => (
                        <div className="unit-card skeleton-card" key={item}>
                            <div className="skeleton skeleton-card-header" />
                            <div className="skeleton skeleton-line" />
                            <div className="skeleton skeleton-line" />
                            <div className="skeleton skeleton-line short" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="units-page">
            <div className="units-header">
                <div className="units-header-left">
                    <button
                        type="button"
                        className="back-button"
                        onClick={() => navigate(`/properties/${id}`)}
                        title="Back to property"
                        aria-label="Back to property"
                    >
                        <ArrowLeft size={18} />
                    </button>

                    <div>
                        <div className="page-title-row">
                            <Building2 size={24} />
                            <h1>Units</h1>
                        </div>

                        <p>Manage individual units within this property.</p>
                    </div>
                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleCreateUnit}
                >
                    <Plus size={18} />
                    Add Unit
                </button>
            </div>

            {successMessage && (
                <div
                    className="units-success"
                    role="status"
                    aria-live="polite"
                >
                    <CheckCircle size={19} />
                    <span>{successMessage}</span>
                </div>
            )}

            {error && (
                <div className="units-error" role="alert">
                    <AlertCircle size={20} />

                    <div>
                        <strong>Unable to load units</strong>
                        <p>{error}</p>
                    </div>

                    <button
                        type="button"
                        onClick={handleRetry}
                        disabled={loading}
                    >
                        <RefreshCw size={14} />
                        Retry
                    </button>
                </div>
            )}

            {!error && units.length > 0 && (
                <>
                    <div className="units-summary">
                        <div className="units-summary-card">
                            <span>Total Units</span>
                            <strong>{unitSummary.total}</strong>
                        </div>

                        <div className="units-summary-card">
                            <span>Available</span>
                            <strong>{unitSummary.available}</strong>
                        </div>

                        <div className="units-summary-card">
                            <span>Occupied</span>
                            <strong>{unitSummary.occupied}</strong>
                        </div>

                        <div className="units-summary-card">
                            <span>Maintenance</span>
                            <strong>{unitSummary.maintenance}</strong>
                        </div>
                    </div>

                    <div className="units-toolbar">
                        <div className="units-search">
                            <Search size={17} />

                            <input
                                type="search"
                                value={searchTerm}
                                onChange={(event) =>
                                    setSearchTerm(event.target.value)
                                }
                                placeholder="Search by unit number or status"
                                aria-label="Search units"
                            />
                        </div>

                        <span className="units-count">
                            {filteredUnits.length} of {units.length} units
                        </span>
                    </div>
                </>
            )}

            {!error && units.length === 0 && (
                <div className="units-empty">
                    <div className="empty-icon">
                        <Home size={32} />
                    </div>

                    <h2>No units added yet</h2>

                    <p>
                        Add individual flats or units to this property
                        so you can manage tenants, leases and payments.
                    </p>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleCreateUnit}
                    >
                        <Plus size={18} />
                        Add First Unit
                    </button>
                </div>
            )}

            {!error && units.length > 0 && filteredUnits.length === 0 && (
                <div className="units-empty units-no-results">
                    <div className="empty-icon">
                        <Search size={28} />
                    </div>

                    <h2>No matching units</h2>

                    <p>
                        Try another unit number or status.
                    </p>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setSearchTerm("")}
                    >
                        Clear Search
                    </button>
                </div>
            )}

            {!error && filteredUnits.length > 0 && (
                <div className="units-grid">
                    {filteredUnits.map((unit) => (
                        <div className="unit-card" key={unit.id}>
                            <div className="unit-card-header">
                                <div className="unit-number-wrapper">
                                    <div className="unit-icon">
                                        <DoorOpen size={20} />
                                    </div>

                                    <div>
                                        <span className="unit-label">
                                            Unit
                                        </span>

                                        <h2>{unit.unitNumber || "—"}</h2>
                                    </div>
                                </div>

                                <span className={getStatusClass(unit.status)}>
                                    {formatStatus(unit.status)}
                                </span>
                            </div>

                            <div className="unit-details">
                                <div className="unit-detail">
                                    <BedDouble size={17} />
                                    <div>
                                        <span>BHK</span>
                                        <strong>{unit.bedrooms ?? "—"}</strong>
                                    </div>
                                </div>

                                <div className="unit-detail">
                                    <Bath size={17} />
                                    <div>
                                        <span>Bathrooms</span>
                                        <strong>{unit.bathrooms ?? "—"}</strong>
                                    </div>
                                </div>

                                <div className="unit-detail">
                                    <Ruler size={17} />
                                    <div>
                                        <span>Area</span>
                                        <strong>{formatArea(unit.area)}</strong>
                                    </div>
                                </div>

                                <div className="unit-detail">
                                    <IndianRupee size={17} />
                                    <div>
                                        <span>Monthly Rent</span>
                                        <strong>
                                            {formatCurrency(unit.monthlyRent)}
                                        </strong>
                                    </div>
                                </div>
                            </div>

                            <div className="unit-extra">
                                <div className="unit-extra-item">
                                    <span>Floor</span>
                                    <strong>{unit.floorNumber ?? "—"}</strong>
                                </div>

                                <div className="unit-extra-item">
                                    <span>Security Deposit</span>
                                    <strong>
                                        {formatCurrency(unit.securityDeposit)}
                                    </strong>
                                </div>

                                <div className="unit-extra-item">
                                    <span>Maintenance</span>
                                    <strong>
                                        {formatCurrency(unit.maintenanceCharge)}
                                    </strong>
                                </div>
                            </div>

                            <div className="unit-features">
                                <span
                                    className={
                                        unit.parkingAvailable
                                            ? "feature active"
                                            : "feature"
                                    }
                                >
                                    <Car size={15} />
                                    Parking
                                </span>

                                <span
                                    className={
                                        unit.balconyAvailable
                                            ? "feature active"
                                            : "feature"
                                    }
                                >
                                    <Home size={15} />
                                    Balcony
                                </span>
                            </div>

                            <div className="unit-actions">
                                <button
                                    type="button"
                                    className="unit-action secondary"
                                    onClick={() => handleViewUnit(unit.id)}
                                    disabled={!unit.id}
                                >
                                    <Eye size={16} />
                                    View
                                </button>

                                <button
                                    type="button"
                                    className="unit-action primary"
                                    onClick={() => handleEditUnit(unit.id)}
                                    disabled={!unit.id}
                                >
                                    <Pencil size={16} />
                                    Edit
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Units;
