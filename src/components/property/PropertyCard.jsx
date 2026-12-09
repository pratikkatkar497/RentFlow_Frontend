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
} from "lucide-react";
import "./PropertyCard.css";
const PropertyCard = ({ property }) => {
  const navigate = useNavigate();
  const getStatusClass = (status) => {
    switch (status) {
      case "OCCUPIED":
        return "badge-occupied";
      case "AVAILABLE":
        return "badge-available";
      case "MAINTENANCE":
        return "badge-maintenance";
      default:
        return "badge-default";
    }
  };
  const formatCurrency = (value) => {
    if (value === null || value === undefined) {
      return "—";
    }
    return `₹${Number(value).toLocaleString("en-IN")}`;
  };
  const formatRange = (min, max, formatter) => {
    if (
      min === null ||
      min === undefined ||
      max === null ||
      max === undefined
    ) {
      return "—";
    }
    if (Number(min) === Number(max)) {
      return formatter(min);
    }
    return `${formatter(min)} – ${formatter(max)}`;
  };
  const formatRentRange = () => {
    if (
      property.minRent === null ||
      property.minRent === undefined ||
      property.maxRent === null ||
      property.maxRent === undefined
    ) {
      return "Rent not set";
    }
    if (Number(property.minRent) === Number(property.maxRent)) {
      return formatCurrency(property.minRent);
    }
    return `${formatCurrency(property.minRent)} – ${formatCurrency(property.maxRent)}`;
  };
  const formatBedroomRange = () => {
    if (
      property.minBedrooms === null ||
      property.minBedrooms === undefined ||
      property.maxBedrooms === null ||
      property.maxBedrooms === undefined
    ) {
      return "BHK not set";
    }
    if (Number(property.minBedrooms) === Number(property.maxBedrooms)) {
      return `${property.minBedrooms} BHK`;
    }
    return `${property.minBedrooms}–${property.maxBedrooms} BHK`;
  };
  const formatAreaRange = () => {
    if (
      property.minArea === null ||
      property.minArea === undefined ||
      property.maxArea === null ||
      property.maxArea === undefined
    ) {
      return "Area not set";
    }
    const min = Number(property.minArea);
    const max = Number(property.maxArea);
    if (min === max) {
      return `${min.toLocaleString("en-IN")} sq.ft`;
    }
    return `${min.toLocaleString("en-IN")} – ${max.toLocaleString("en-IN")} sq.ft`;
  };
  const totalUnits = Number(property.totalUnits ?? 0);
  const availableUnits = Number(property.availableUnits ?? 0);
  const occupiedUnits = Number(property.occupiedUnits ?? 0);
  const maintenanceUnits = Number(property.maintenanceUnits ?? 0);
  return (
    <article className="property-card">
      {" "}
      {/* ===================================================== PROPERTY HEADER ===================================================== */}{" "}
      <div className="property-card-image">
        {" "}
        <div className="property-image-placeholder">
          {" "}
          <Building2 size={42} />{" "}
        </div>{" "}
        <span className={`property-status ${getStatusClass(property.status)}`}>
          {" "}
          {property.status || "ACTIVE"}{" "}
        </span>{" "}
      </div>{" "}
      {/* ===================================================== PROPERTY CONTENT ===================================================== */}{" "}
      <div className="property-card-content">
        {" "}
        <div className="property-card-header">
          {" "}
          <div>
            {" "}
            <h3> {property.propertyName || "Unnamed Property"} </h3>{" "}
            <span className="property-type">
              {" "}
              {property.propertyType || "Property"}{" "}
            </span>{" "}
          </div>{" "}
        </div>{" "}
        {/* ================================================= LOCATION ================================================= */}{" "}
        <p className="property-location">
          {" "}
          <MapPin size={15} />{" "}
          <span>
            {" "}
            {[property.city, property.state].filter(Boolean).join(", ") ||
              "Location not available"}{" "}
          </span>{" "}
        </p>{" "}
        {/* ================================================= UNIT SUMMARY ================================================= */}{" "}
        <div className="property-unit-summary">
          {" "}
          <div className="property-summary-item">
            {" "}
            <div className="property-summary-icon">
              {" "}
              <Home size={17} />{" "}
            </div>{" "}
            <div>
              {" "}
              <strong> {totalUnits} </strong> <span> Total Units </span>{" "}
            </div>{" "}
          </div>{" "}
          <div className="property-summary-item">
            {" "}
            <div className="property-summary-icon">
              {" "}
              <CheckCircle2 size={17} />{" "}
            </div>{" "}
            <div>
              {" "}
              <strong> {availableUnits} </strong> <span> Available </span>{" "}
            </div>{" "}
          </div>{" "}
          <div className="property-summary-item">
            {" "}
            <div className="property-summary-icon">
              {" "}
              <Users size={17} />{" "}
            </div>{" "}
            <div>
              {" "}
              <strong> {occupiedUnits} </strong> <span> Occupied </span>{" "}
            </div>{" "}
          </div>{" "}
        </div>{" "}
        {/* ================================================= UNIT STATUS ================================================= */}{" "}
        {(maintenanceUnits > 0 || totalUnits > 0) && (
          <div className="property-unit-status">
            {" "}
            <span> {availableUnits} Available </span>{" "}
            <span> {occupiedUnits} Occupied </span>{" "}
            {maintenanceUnits > 0 && (
              <span> {maintenanceUnits} Maintenance </span>
            )}{" "}
          </div>
        )}{" "}
        {/* ================================================= UNIT DETAILS ================================================= */}{" "}
        <div className="property-unit-details">
          {" "}
          <div className="property-detail-row">
            {" "}
            <span>
              {" "}
              <IndianRupee size={15} /> Monthly Rent{" "}
            </span>{" "}
            <strong> {formatRentRange()} </strong>{" "}
          </div>{" "}
          <div className="property-detail-row">
            {" "}
            <span>
              {" "}
              <BedDouble size={15} /> Configuration{" "}
            </span>{" "}
            <strong> {formatBedroomRange()} </strong>{" "}
          </div>{" "}
          <div className="property-detail-row">
            {" "}
            <span>
              {" "}
              <Ruler size={15} /> Area{" "}
            </span>{" "}
            <strong> {formatAreaRange()} </strong>{" "}
          </div>{" "}
        </div>{" "}
        {/* ================================================= ACTIONS ================================================= */}{" "}
        <div className="property-card-actions">
          {" "}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate(`/properties/${property.id}`)}
          >
            {" "}
            View Property{" "}
          </button>{" "}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(`/properties/${property.id}/units`)}
          >
            {" "}
            Manage Units{" "}
          </button>{" "}
        </div>{" "}
      </div>{" "}
    </article>
  );
};
export default PropertyCard;
