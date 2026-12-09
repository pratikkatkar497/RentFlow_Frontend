import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
} from "lucide-react";

import {
    getUnitsByProperty,
} from "../../../services/unitService";

import "./Units.css";

const Units = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [units, setUnits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!id || id === "undefined") {
            setError("Invalid property ID.");
            setLoading(false);
            return;
        }

        loadUnits();
    }, [id]);

    const loadUnits = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getUnitsByProperty(id);

            const unitData = response?.data ?? response;

            if (Array.isArray(unitData)) {
                setUnits(unitData);
            } else if (Array.isArray(unitData?.content)) {
                setUnits(unitData.content);
            } else {
                setUnits([]);
            }
        } catch (err) {
            console.error("Failed to load units:", err);

            setError(
                err?.response?.data?.message ||
                "Unable to load units."
            );
        } finally {
            setLoading(false);
        }
    };

    const getStatusClass = (status) => {
        switch (status) {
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

    const formatStatus = (status) => {
        if (!status) return "Unknown";

        return status
            .toLowerCase()
            .replace(/_/g, " ")
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    const formatCurrency = (value) => {
        if (value === null || value === undefined || value === "") {
            return "—";
        }

        return `₹${Number(value).toLocaleString("en-IN")}`;
    };

    const formatArea = (value) => {
        if (value === null || value === undefined || value === "") {
            return "—";
        }

        return `${Number(value).toLocaleString("en-IN")} sq.ft`;
    };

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

    if (loading) {
        return (
            <div className="units-page">
                <div className="units-header">
                    <div>
                        <div className="skeleton skeleton-title"></div>
                        <div className="skeleton skeleton-subtitle"></div>
                    </div>
                </div>

                <div className="units-grid">
                    {[1, 2, 3].map((item) => (
                        <div className="unit-card skeleton-card" key={item}>
                            <div className="skeleton skeleton-card-header"></div>
                            <div className="skeleton skeleton-line"></div>
                            <div className="skeleton skeleton-line"></div>
                            <div className="skeleton skeleton-line short"></div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="units-page">

            {/* PAGE HEADER */}
            <div className="units-header">

                <div className="units-header-left">

                    <button
                        type="button"
                        className="back-button"
                        onClick={() =>
                            navigate(`/properties/${id}`)
                        }
                        title="Back to property"
                    >
                        <ArrowLeft size={18} />
                    </button>

                    <div>
                        <div className="page-title-row">
                            <Building2 size={24} />
                            <h1>Units</h1>
                        </div>

                        <p>
                            Manage individual units within this property.
                        </p>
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

            {/* ERROR */}
            {error && (
                <div className="units-error">
                    <AlertCircle size={20} />

                    <div>
                        <strong>Unable to load units</strong>
                        <p>{error}</p>
                    </div>

                    <button
                        type="button"
                        onClick={loadUnits}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* EMPTY STATE */}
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

            {/* UNIT LIST */}
            {!error && units.length > 0 && (
                <div className="units-grid">

                    {units.map((unit) => (
                        <div
                            className="unit-card"
                            key={unit.id}
                        >

                            {/* CARD HEADER */}
                            <div className="unit-card-header">

                                <div className="unit-number-wrapper">

                                    <div className="unit-icon">
                                        <DoorOpen size={20} />
                                    </div>

                                    <div>
                                        <span className="unit-label">
                                            Unit
                                        </span>

                                        <h2>
                                            {unit.unitNumber || "—"}
                                        </h2>
                                    </div>

                                </div>

                                <span
                                    className={getStatusClass(
                                        unit.status
                                    )}
                                >
                                    {formatStatus(unit.status)}
                                </span>

                            </div>

                            {/* UNIT DETAILS */}
                            <div className="unit-details">

                                <div className="unit-detail">

                                    <BedDouble size={17} />

                                    <div>
                                        <span>BHK</span>
                                        <strong>
                                            {unit.bedrooms ?? "—"}
                                        </strong>
                                    </div>

                                </div>

                                <div className="unit-detail">

                                    <Bath size={17} />

                                    <div>
                                        <span>Bathrooms</span>
                                        <strong>
                                            {unit.bathrooms ?? "—"}
                                        </strong>
                                    </div>

                                </div>

                                <div className="unit-detail">

                                    <Ruler size={17} />

                                    <div>
                                        <span>Area</span>
                                        <strong>
                                            {formatArea(unit.area)}
                                        </strong>
                                    </div>

                                </div>

                                <div className="unit-detail">

                                    <IndianRupee size={17} />

                                    <div>
                                        <span>Monthly Rent</span>
                                        <strong>
                                            {formatCurrency(
                                                unit.monthlyRent
                                            )}
                                        </strong>
                                    </div>

                                </div>

                            </div>

                            {/* EXTRA INFORMATION */}
                            <div className="unit-extra">

                                <div className="unit-extra-item">
                                    <span>Floor</span>
                                    <strong>
                                        {unit.floorNumber ?? "—"}
                                    </strong>
                                </div>

                                <div className="unit-extra-item">
                                    <span>Security Deposit</span>
                                    <strong>
                                        {formatCurrency(
                                            unit.securityDeposit
                                        )}
                                    </strong>
                                </div>

                                <div className="unit-extra-item">
                                    <span>Maintenance</span>
                                    <strong>
                                        {formatCurrency(
                                            unit.maintenanceCharge
                                        )}
                                    </strong>
                                </div>

                            </div>

                            {/* FEATURES */}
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

                            {/* ACTIONS */}
                            <div className="unit-actions">

                                <button
                                    type="button"
                                    className="unit-action secondary"
                                    onClick={() =>
                                        handleViewUnit(unit.id)
                                    }
                                >
                                    <Eye size={16} />
                                    View
                                </button>

                                <button
                                    type="button"
                                    className="unit-action primary"
                                    onClick={() =>
                                        handleEditUnit(unit.id)
                                    }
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