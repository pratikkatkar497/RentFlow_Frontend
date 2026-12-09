import { useCallback, useEffect, useState } from "react";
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
  CalendarDays,
} from "lucide-react";
import {
  getPropertyById,
  deleteProperty,
} from "../../../services/propertyService";
import "./PropertyDetails.css";
const PropertyDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  /* ========================================================= FORMAT HELPERS ========================================================= */ const formatNumber =
    (value) => {
      if (value === null || value === undefined || value === "") {
        return "—";
      }
      return Number(value).toLocaleString("en-IN");
    };
  const formatDate = (value) => {
    if (!value) {
      return "—";
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };
  const formatRange = (min, max, suffix = "") => {
    if (
      min === null ||
      min === undefined ||
      max === null ||
      max === undefined
    ) {
      return "Not available";
    }
    const minimum = Number(min);
    const maximum = Number(max);
    if (minimum === maximum) {
      return `${formatNumber(minimum)}${suffix}`;
    }
    return `${formatNumber(minimum)} – ${formatNumber(maximum)}${suffix}`;
  };
  const formatRentRange = () => {
    if (
      property?.minRent === null ||
      property?.minRent === undefined ||
      property?.maxRent === null ||
      property?.maxRent === undefined
    ) {
      return "Not available";
    }
    const min = Number(property.minRent);
    const max = Number(property.maxRent);
    if (min === max) {
      return `₹${formatNumber(min)}`;
    }
    return `₹${formatNumber(min)} – ₹${formatNumber(max)}`;
  };
  const getStatusClass = (status) => {
    switch (status) {
      case "AVAILABLE":
        return "badge-available";
      case "OCCUPIED":
        return "badge-occupied";
      case "MAINTENANCE":
        return "badge-maintenance";
      default:
        return "badge-default";
    }
  };
  /* ========================================================= LOAD PROPERTY ========================================================= */ const loadProperty =
    useCallback(async () => {
      try {
        setLoading(true);
        setError("");
        if (!id || id === "undefined") {
          throw new Error("Invalid property ID.");
        }
        const response = await getPropertyById(id);
        const propertyData = response?.data ?? response;
        if (!propertyData?.id) {
          throw new Error("Invalid property response received from server.");
        }
        setProperty(propertyData);
      } catch (err) {
        console.error("Failed to load property:", err);
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load property.",
        );
      } finally {
        setLoading(false);
      }
    }, [id]);
  useEffect(() => {
    loadProperty();
  }, [loadProperty]);
  /* ========================================================= DELETE PROPERTY ========================================================= */ const handleDelete =
    async () => {
      if (!property?.id) {
        return;
      }
      const confirmed = window.confirm(
        `Are you sure you want to delete "${property.propertyName}"?`,
      );
      if (!confirmed) {
        return;
      }
      try {
        setDeleting(true);
        setError("");
        await deleteProperty(property.id);
        navigate("/properties");
      } catch (err) {
        console.error("Failed to delete property:", err);
        setError(err.response?.data?.message || "Failed to delete property.");
      } finally {
        setDeleting(false);
      }
    };
  /* ========================================================= LOADING ========================================================= */ if (
    loading
  ) {
    return (
      <div className="property-details-page">
        {" "}
        <div className="property-details-state">
          {" "}
          <Loader2 size={28} className="loading-spinner" />{" "}
          <p> Loading property... </p>{" "}
        </div>{" "}
      </div>
    );
  }
  /* ========================================================= ERROR ========================================================= */ if (
    error &&
    !property
  ) {
    return (
      <div className="property-details-page">
        {" "}
        <div className="property-details-state error-state">
          {" "}
          <AlertCircle size={30} /> <h3> Unable to load property </h3>{" "}
          <p> {error} </p>{" "}
          <div className="property-state-actions">
            {" "}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate("/properties")}
            >
              {" "}
              Back to Properties{" "}
            </button>{" "}
            <button
              type="button"
              className="btn btn-primary"
              onClick={loadProperty}
            >
              {" "}
              Try Again{" "}
            </button>{" "}
          </div>{" "}
        </div>{" "}
      </div>
    );
  }
  if (!property) {
    return null;
  }
  /* ========================================================= SUMMARY VALUES ========================================================= */ const totalUnits =
    Number(property.totalUnits ?? 0);
  const availableUnits = Number(property.availableUnits ?? 0);
  const occupiedUnits = Number(property.occupiedUnits ?? 0);
  const maintenanceUnits = Number(property.maintenanceUnits ?? 0);
  const inactiveUnits = Number(property.inactiveUnits ?? 0);
  /* ========================================================= RENDER ========================================================= */ return (
    <div className="property-details-page">
      {" "}
      {/* ================================================= PAGE HEADER ================================================= */}{" "}
      <header className="property-details-header">
        {" "}
        <div className="property-details-header-left">
          {" "}
          <button
            type="button"
            className="back-button"
            onClick={() => navigate("/properties")}
            aria-label="Back to properties"
          >
            {" "}
            <ArrowLeft size={19} />{" "}
          </button>{" "}
          <div>
            {" "}
            <div className="property-breadcrumb">
              {" "}
              Properties / {property.propertyName}{" "}
            </div>{" "}
            <h1> {property.propertyName} </h1>{" "}
            <p> {property.propertyType || "Property"} </p>{" "}
          </div>{" "}
        </div>{" "}
        <div className="property-details-actions">
         {property.canManagePropertyMaster && (
    <button
        type="button"
        className="btn btn-secondary"
        onClick={() =>
            navigate(`/properties/${property.id}/edit`)
        }
    >
        <Edit size={16} />
        Edit Property
    </button>
)}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(`/properties/${property.id}/units`)}
          >
            {" "}
            <Settings size={16} /> Manage Units{" "}
          </button>{" "}
        </div>{" "}
      </header>{" "}
      {/* ================================================= ERROR AFTER PAGE LOADED ================================================= */}{" "}
      {error && (
        <div className="property-inline-error">
          {" "}
          <AlertCircle size={17} /> <span> {error} </span>{" "}
        </div>
      )}{" "}
      {/* ================================================= PROPERTY OVERVIEW ================================================= */}{" "}
      <section className="property-overview">
        {" "}
        <div className="property-overview-icon">
          {" "}
          <Building2 size={36} />{" "}
        </div>{" "}
        <div className="property-overview-content">
          {" "}
          <span className="section-label"> PROPERTY </span>{" "}
          <h2> {property.propertyName} </h2>{" "}
          <p>
            {" "}
            {property.description || "No property description available."}{" "}
          </p>{" "}
          <div className="property-address">
            {" "}
            <MapPin size={16} />{" "}
            <span>
              {" "}
              {[
                property.addressLine1,
                property.addressLine2,
                property.city,
                property.state,
                property.pincode,
              ]
                .filter(Boolean)
                .join(", ") || "Address not available"}{" "}
            </span>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* ================================================= UNIT STATISTICS ================================================= */}{" "}
      <section className="property-section">
        {" "}
        <div className="property-section-header">
          {" "}
          <div>
            {" "}
            <span className="section-label"> UNIT OVERVIEW </span>{" "}
            <h2> Building occupancy </h2>{" "}
          </div>{" "}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(`/properties/${property.id}/units`)}
          >
            {" "}
            <Home size={16} /> View Units{" "}
          </button>{" "}
        </div>{" "}
        <div className="property-stat-grid">
          {" "}
          {/* TOTAL */}{" "}
          <div className="property-stat-card">
            {" "}
            <div className="property-stat-icon">
              {" "}
              <Building2 size={19} />{" "}
            </div>{" "}
            <div>
              {" "}
              <span> Total Units </span> <strong> {totalUnits} </strong>{" "}
            </div>{" "}
          </div>{" "}
          {/* AVAILABLE */}{" "}
          <div className="property-stat-card">
            {" "}
            <div className="property-stat-icon">
              {" "}
              <CheckCircle2 size={19} />{" "}
            </div>{" "}
            <div>
              {" "}
              <span> Available </span> <strong> {availableUnits} </strong>{" "}
            </div>{" "}
          </div>{" "}
          {/* OCCUPIED */}{" "}
          <div className="property-stat-card">
            {" "}
            <div className="property-stat-icon">
              {" "}
              <Users size={19} />{" "}
            </div>{" "}
            <div>
              {" "}
              <span> Occupied </span> <strong> {occupiedUnits} </strong>{" "}
            </div>{" "}
          </div>{" "}
          {/* MAINTENANCE */}{" "}
          <div className="property-stat-card">
            {" "}
            <div className="property-stat-icon">
              {" "}
              <Wrench size={19} />{" "}
            </div>{" "}
            <div>
              {" "}
              <span> Maintenance </span>{" "}
              <strong> {maintenanceUnits} </strong>{" "}
            </div>{" "}
          </div>{" "}
          {/* INACTIVE */}{" "}
          <div className="property-stat-card">
            {" "}
            <div className="property-stat-icon">
              {" "}
              <Ban size={19} />{" "}
            </div>{" "}
            <div>
              {" "}
              <span> Inactive </span> <strong> {inactiveUnits} </strong>{" "}
            </div>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* ================================================= UNIT MARKET SUMMARY ================================================= */}{" "}
      <section className="property-section">
        {" "}
        <div className="property-section-header">
          {" "}
          <div>
            {" "}
            <span className="section-label"> UNIT MARKET SUMMARY </span>{" "}
            <h2> Available configurations </h2>{" "}
          </div>{" "}
        </div>{" "}
        <div className="property-market-grid">
          {" "}
          {/* RENT */}{" "}
          <div className="property-market-card">
            {" "}
            <span className="property-market-label"> Monthly Rent </span>{" "}
            <strong> {formatRentRange()} </strong>{" "}
            <small> Across units </small>{" "}
          </div>{" "}
          {/* BEDROOMS */}{" "}
          <div className="property-market-card">
            {" "}
            <span className="property-market-label"> Configuration </span>{" "}
            <strong>
              {" "}
              {formatRange(
                property.minBedrooms,
                property.maxBedrooms,
                " BHK",
              )}{" "}
            </strong>{" "}
            <small> Bedroom range </small>{" "}
          </div>{" "}
          {/* AREA */}{" "}
          <div className="property-market-card">
            {" "}
            <span className="property-market-label"> Area </span>{" "}
            <strong>
              {" "}
              {formatRange(property.minArea, property.maxArea, " sq.ft")}{" "}
            </strong>{" "}
            <small> Unit area range </small>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* ================================================= PROPERTY INFORMATION ================================================= */}{" "}
      <section className="property-section">
        {" "}
        <div className="property-section-header">
          {" "}
          <div>
            {" "}
            <span className="section-label"> PROPERTY INFORMATION </span>{" "}
            <h2> Building details </h2>{" "}
          </div>{" "}
        </div>{" "}
        <div className="property-information-grid">
          {" "}
          {/* PROPERTY TYPE */}{" "}
          <div className="property-info-item">
            {" "}
            <span> Property Type </span>{" "}
            <strong> {property.propertyType || "—"} </strong>{" "}
          </div>{" "}
          {/* PROPERTY STATUS */}{" "}
          <div className="property-info-item">
            {" "}
            <span> Property Status </span>{" "}
            <strong
              className={`property-status-text ${getStatusClass(property.status)}`}
            >
              {" "}
              {property.status || "—"}{" "}
            </strong>{" "}
          </div>{" "}
          {/* ADDRESS */}{" "}
          <div className="property-info-item property-info-full">
            {" "}
            <span> Address </span>{" "}
            <strong>
              {" "}
              {[
                property.addressLine1,
                property.addressLine2,
                property.city,
                property.state,
                property.postalCode,
              ]
                .filter(Boolean)
                .join(", ") || "—"}{" "}
            </strong>{" "}
          </div>{" "}
        </div>{" "}
      </section>
      {/* ================================================= UNIT MANAGEMENT CTA ================================================= */}{" "}
      <section className="property-unit-cta">
        {" "}
        <div>
          {" "}
          <div className="property-unit-cta-icon">
            {" "}
            <Home size={24} />{" "}
          </div>{" "}
          <div>
            {" "}
            <h3> Manage individual units </h3>{" "}
            <p>
              {" "}
              Add flats, update unit details, check availability and manage
              occupancy.{" "}
            </p>{" "}
          </div>{" "}
        </div>{" "}
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate(`/properties/${property.id}/units`)}
        >
          {" "}
          Manage Units{" "}
        </button>{" "}
      </section>{" "}
      {/* ================================================= DANGER ZONE ================================================= */}{" "}
      {property.canManagePropertyMaster && (
      <section className="property-danger-zone">
        {" "}
        <div>
          {" "}
          <h3> Property management </h3>{" "}
          <p> Delete this property only when it is no longer required. </p>{" "}
        </div>{" "}
        <button
          type="button"
          className="btn btn-danger"
          onClick={handleDelete}
          disabled={deleting}
        >
          {" "}
          {deleting ? (
            <>
              {" "}
              <Loader2 size={16} className="loading-spinner" /> Deleting...{" "}
            </>
          ) : (
            "Delete Property"
          )}{" "}
        </button>{" "}
      </section>
      )}
    </div>
  );
};
export default PropertyDetails;
