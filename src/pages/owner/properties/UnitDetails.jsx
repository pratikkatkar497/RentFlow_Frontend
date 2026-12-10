
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Car,
  DoorOpen,
  Edit,
  Home,
  IndianRupee,
  Layers,
  RefreshCw,
  Ruler,
  Wallet,
  Waves,
} from "lucide-react";

import { getUnitById } from "../../../services/unitService";
import "./UnitDetails.css";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

const formatCurrency = (value) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "—";
  }

  return `₹${currencyFormatter.format(amount)}`;
};

const formatArea = (value) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const area = Number(value);

  return Number.isFinite(area) ? `${area} sq.ft` : "—";
};

const formatStatus = (status) => {
  if (!status) return "Unknown";

  return String(status)
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

const getStatusClass = (status) => {
  switch (String(status || "").toUpperCase()) {
    case "AVAILABLE":
      return "status-available";
    case "OCCUPIED":
      return "status-occupied";
    case "MAINTENANCE":
      return "status-maintenance";
    case "INACTIVE":
      return "status-inactive";
    default:
      return "status-default";
  }
};

const UnitDetails = () => {
  const { unitId } = useParams();
  const navigate = useNavigate();

  const [unit, setUnit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  const requestIdRef = useRef(0);

  const loadUnit = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!unitId || unitId === "undefined") {
      setUnit(null);
      setError("Unit ID is missing or invalid.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await getUnitById(unitId);

      if (requestId !== requestIdRef.current) return;

      // unitService already unwraps the standard API response.
      // Keep this fallback for compatibility with older response shapes.
      const unitData = response?.data ?? response;

      if (!unitData || unitData.id === null || unitData.id === undefined) {
        throw new Error("Invalid unit response received from server.");
      }

      setUnit(unitData);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      console.error("Failed to load unit:", err);

      setUnit(null);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load unit details. Please try again.",
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [unitId]);

  useEffect(() => {
    loadUnit();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadUnit, retryKey]);

  const propertyId = unit?.propertyId;

  const handleBackToUnits = useCallback(() => {
    if (propertyId) {
      navigate(`/properties/${propertyId}/units`);
      return;
    }

    navigate("/properties");
  }, [navigate, propertyId]);

  const handleEditUnit = useCallback(() => {
    if (unit?.id !== null && unit?.id !== undefined) {
      navigate(`/units/${unit.id}/edit`);
    }
  }, [navigate, unit?.id]);

  const basicDetails = useMemo(
    () => [
      { label: "Unit Number", value: unit?.unitNumber || "—" },
      { label: "Floor", value: unit?.floorNumber ?? "—" },
      { label: "Bedrooms", value: unit?.bedrooms ?? "—" },
      { label: "Bathrooms", value: unit?.bathrooms ?? "—" },
      { label: "Area", value: formatArea(unit?.area) },
    ],
    [unit],
  );

  const rentalDetails = useMemo(
    () => [
      {
        label: "Monthly Rent",
        value: formatCurrency(unit?.monthlyRent),
        highlight: true,
      },
      {
        label: "Security Deposit",
        value: formatCurrency(unit?.securityDeposit),
      },
      {
        label: "Maintenance Charge",
        value: formatCurrency(unit?.maintenanceCharge),
      },
    ],
    [unit],
  );

  const features = useMemo(
    () => [
      {
        label: "Parking",
        value: unit?.parkingAvailable,
        icon: Car,
      },
      {
        label: "Balcony",
        value: unit?.balconyAvailable,
        icon: Waves,
      },
    ],
    [unit],
  );

  if (loading) {
    return (
      <main className="unit-details-page" aria-busy="true">
        <div className="unit-details-loading">
          <div className="unit-details-loading-spinner" />
          <span>Loading unit details...</span>
        </div>
      </main>
    );
  }

  if (error || !unit) {
    return (
      <main className="unit-details-page">
        <section className="unit-details-error" role="alert">
          <div className="unit-details-error-icon">
            <Building2 size={24} />
          </div>

          <h2>Unable to load unit</h2>
          <p>{error || "Unit details could not be found."}</p>

          <div className="unit-details-error-actions">
            <button
              type="button"
              className="unit-details-back-btn"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft size={17} />
              Go Back
            </button>

            <button
              type="button"
              className="unit-edit-btn"
              onClick={() => setRetryKey((current) => current + 1)}
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="unit-details-page">
      <header className="unit-details-header">
        <div className="unit-details-header-left">
          <button
            type="button"
            className="unit-details-icon-btn"
            onClick={handleBackToUnits}
            aria-label="Back to units"
            title="Back to Units"
          >
            <ArrowLeft size={19} />
          </button>

          <div className="unit-details-heading">
            <div className="unit-details-breadcrumb">
              <span>{unit.propertyName || "Property"}</span>
              <span aria-hidden="true">/</span>
              <span>Unit {unit.unitNumber || "—"}</span>
            </div>

            <h1>Unit {unit.unitNumber || "Details"}</h1>
            <p>View the information and rental details for this unit.</p>
          </div>
        </div>

        <div className="unit-details-header-right">
          <span
            className={`unit-details-status ${getStatusClass(unit.status)}`}
          >
            {formatStatus(unit.status)}
          </span>

          <button
            type="button"
            className="unit-edit-btn"
            onClick={handleEditUnit}
          >
            <Edit size={16} />
            Edit Unit
          </button>
        </div>
      </header>

      <section className="unit-details-section">
        <div className="unit-details-section-header">
          <div className="unit-details-section-icon">
            <Building2 size={19} />
          </div>

          <div>
            <h2>Property</h2>
            <p>Property associated with this unit.</p>
          </div>
        </div>

        <div className="unit-details-property-card">
          <div className="unit-details-property-icon">
            <Home size={21} />
          </div>

          <div className="unit-details-property-info">
            <strong>{unit.propertyName || "Property name unavailable"}</strong>
            <span>
              {propertyId ? `Property ID: ${propertyId}` : "Property ID unavailable"}
            </span>
          </div>
        </div>
      </section>

      <section className="unit-details-section">
        <div className="unit-details-section-header">
          <div className="unit-details-section-icon">
            <DoorOpen size={19} />
          </div>

          <div>
            <h2>Basic Information</h2>
            <p>Identification and physical details of the unit.</p>
          </div>
        </div>

        <div className="unit-details-grid">
          {basicDetails.map((detail) => (
            <div className="unit-details-card" key={detail.label}>
              <span className="unit-details-card-label">{detail.label}</span>
              <strong>{detail.value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="unit-details-section">
        <div className="unit-details-section-header">
          <div className="unit-details-section-icon">
            <Wallet size={19} />
          </div>

          <div>
            <h2>Rental Information</h2>
            <p>Financial details configured for this rental unit.</p>
          </div>
        </div>

        <div className="unit-details-grid">
          {rentalDetails.map((detail) => (
            <div
              className={`unit-details-card ${
                detail.highlight ? "unit-details-rent-card" : ""
              }`}
              key={detail.label}
            >
              {detail.highlight && (
                <div className="unit-details-card-icon">
                  <IndianRupee size={17} />
                </div>
              )}

              <span className="unit-details-card-label">{detail.label}</span>
              <strong>{detail.value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="unit-details-section">
        <div className="unit-details-section-header">
          <div className="unit-details-section-icon">
            <Layers size={19} />
          </div>

          <div>
            <h2>Features</h2>
            <p>Additional facilities available in this unit.</p>
          </div>
        </div>

        <div className="unit-details-features">
          {features.map((feature) => {
            const FeatureIcon = feature.icon;

            return (
              <div className="unit-details-feature" key={feature.label}>
                <div className="unit-details-feature-icon">
                  <FeatureIcon size={19} />
                </div>

                <div className="unit-details-feature-info">
                  <strong>{feature.label}</strong>
                  <span>
                    {feature.value === true
                      ? "Available"
                      : feature.value === false
                        ? "Not Available"
                        : "Not specified"}
                  </span>
                </div>
              </div>
            );
          })}

          <div className="unit-details-feature">
            <div className="unit-details-feature-icon">
              <Ruler size={19} />
            </div>

            <div className="unit-details-feature-info">
              <strong>Area</strong>
              <span>{formatArea(unit.area)}</span>
            </div>
          </div>
        </div>
      </section>

      <footer className="unit-details-footer">
        <button
          type="button"
          className="unit-details-back-btn"
          onClick={handleBackToUnits}
        >
          <ArrowLeft size={17} />
          Back to Units
        </button>

        <button
          type="button"
          className="unit-edit-btn"
          onClick={handleEditUnit}
        >
          <Edit size={16} />
          Edit Unit
        </button>
      </footer>
    </main>
  );
};

export default UnitDetails;
