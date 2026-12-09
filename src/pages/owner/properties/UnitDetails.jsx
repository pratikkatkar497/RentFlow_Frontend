import { useEffect, useState } from "react";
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
  Ruler,
  Wallet,
  Waves,
} from "lucide-react";
import { getUnitById } from "../../../services/unitService";
import "./UnitDetails.css";
const formatCurrency = (value) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  return `₹${Number(value).toLocaleString("en-IN")}`;
};
const getStatusClass = (status) => {
  switch (status) {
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
  useEffect(() => {
    const loadUnit = async () => {
      if (!unitId) {
        setError("Unit ID is missing.");
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError("");
        const response = await getUnitById(unitId);
        /* * Backend returns: * * { * success: true, * message: "Success", * data: { * id: 2, * propertyId: 7, * propertyName: "...", * unitNumber: "201", * ... * } * } * * Store only the actual UnitResponseDTO. */ const unitData =
          response?.data ?? response;
        if (!unitData?.id) {
          throw new Error("Invalid unit response received from server.");
        }
        setUnit(unitData);
      } catch (err) {
        console.error("Failed to load unit:", err);
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to load unit details.",
        );
      } finally {
        setLoading(false);
      }
    };
    loadUnit();
  }, [unitId]);
  if (loading) {
    return (
      <div className="unit-details-page">
        {" "}
        <div className="unit-details-loading">
          {" "}
          Loading unit details...{" "}
        </div>{" "}
      </div>
    );
  }
  if (error || !unit) {
    return (
      <div className="unit-details-page">
        {" "}
        <div className="unit-details-error">
          {" "}
          <h2>Unable to load unit</h2>{" "}
          <p> {error || "Unit details could not be found."} </p>{" "}
          <button
            type="button"
            className="unit-details-back-btn"
            onClick={() => navigate(-1)}
          >
            {" "}
            <ArrowLeft size={18} /> Go Back{" "}
          </button>{" "}
        </div>{" "}
      </div>
    );
  }
  const propertyId = unit.propertyId;
  const handleBackToUnits = () => {
    if (!propertyId) {
      console.error("Property ID is missing from unit response:", unit);
      navigate("/properties");
      return;
    }
    navigate(`/properties/${propertyId}/units`);
  };
  const handleEditUnit = () => {
    if (!unit.id) {
      console.error("Unit ID is missing:", unit);
      return;
    }
    navigate(`/units/${unit.id}/edit`);
  };
  return (
    <div className="unit-details-page">
      {" "}
      {/* ================= HEADER ================= */}{" "}
      <div className="unit-details-header">
        {" "}
        <div className="unit-details-header-left">
          {" "}
          <button
            type="button"
            className="unit-details-icon-btn"
            onClick={handleBackToUnits}
            title="Back to Units"
          >
            {" "}
            <ArrowLeft size={20} />{" "}
          </button>{" "}
          <div>
            {" "}
            <div className="unit-details-breadcrumb">
              {" "}
              <span> {unit.propertyName} </span> <span>/</span>{" "}
              <span> Unit {unit.unitNumber} </span>{" "}
            </div>{" "}
            <h1> Unit {unit.unitNumber} </h1>{" "}
            <p> View unit information and rental details. </p>{" "}
          </div>{" "}
        </div>{" "}
        <div className="unit-details-header-right">
          {" "}
          <span
            className={`unit-details-status ${getStatusClass(unit.status)}`}
          >
            {" "}
            {unit.status}{" "}
          </span>{" "}
          <button
            type="button"
            className="unit-edit-btn"
            onClick={handleEditUnit}
          >
            {" "}
            <Edit size={17} /> Edit Unit{" "}
          </button>{" "}
        </div>{" "}
      </div>{" "}
      {/* ================= PROPERTY ================= */}{" "}
      <section className="unit-details-section">
        {" "}
        <div className="unit-details-section-header">
          {" "}
          <div className="unit-details-section-icon">
            {" "}
            <Building2 size={20} />{" "}
          </div>{" "}
          <div>
            {" "}
            <h2>Property</h2> <p> Property associated with this unit. </p>{" "}
          </div>{" "}
        </div>{" "}
        <div className="unit-details-property-card">
          {" "}
          <div className="unit-details-property-icon">
            {" "}
            <Home size={22} />{" "}
          </div>{" "}
          <div>
            {" "}
            <strong> {unit.propertyName || "—"} </strong>{" "}
            <span> Property ID: {unit.propertyId || "—"} </span>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* ================= BASIC INFORMATION ================= */}{" "}
      <section className="unit-details-section">
        {" "}
        <div className="unit-details-section-header">
          {" "}
          <div className="unit-details-section-icon">
            {" "}
            <DoorOpen size={20} />{" "}
          </div>{" "}
          <div>
            {" "}
            <h2>Basic Information</h2>{" "}
            <p> Identification and physical details of the unit. </p>{" "}
          </div>{" "}
        </div>{" "}
        <div className="unit-details-grid">
          {" "}
          <div className="unit-details-card">
            {" "}
            <span className="unit-details-card-label"> Unit Number </span>{" "}
            <strong> {unit.unitNumber || "—"} </strong>{" "}
          </div>{" "}
          <div className="unit-details-card">
            {" "}
            <span className="unit-details-card-label"> Floor </span>{" "}
            <strong> {unit.floorNumber ?? "—"} </strong>{" "}
          </div>{" "}
          <div className="unit-details-card">
            {" "}
            <span className="unit-details-card-label"> Bedrooms </span>{" "}
            <strong> {unit.bedrooms ?? "—"} </strong>{" "}
          </div>{" "}
          <div className="unit-details-card">
            {" "}
            <span className="unit-details-card-label"> Bathrooms </span>{" "}
            <strong> {unit.bathrooms ?? "—"} </strong>{" "}
          </div>{" "}
          <div className="unit-details-card">
            {" "}
            <span className="unit-details-card-label"> Area </span>{" "}
            <strong> {unit.area ? `${unit.area} sq.ft` : "—"} </strong>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* ================= RENTAL INFORMATION ================= */}{" "}
      <section className="unit-details-section">
        {" "}
        <div className="unit-details-section-header">
          {" "}
          <div className="unit-details-section-icon">
            {" "}
            <Wallet size={20} />{" "}
          </div>{" "}
          <div>
            {" "}
            <h2>Rental Information</h2>{" "}
            <p> Financial details for this rental unit. </p>{" "}
          </div>{" "}
        </div>{" "}
        <div className="unit-details-grid">
          {" "}
          <div className="unit-details-card unit-details-rent-card">
            {" "}
            <div className="unit-details-card-icon">
              {" "}
              <IndianRupee size={19} />{" "}
            </div>{" "}
            <span className="unit-details-card-label"> Monthly Rent </span>{" "}
            <strong> {formatCurrency(unit.monthlyRent)} </strong>{" "}
          </div>{" "}
          <div className="unit-details-card">
            {" "}
            <span className="unit-details-card-label">
              {" "}
              Security Deposit{" "}
            </span>{" "}
            <strong> {formatCurrency(unit.securityDeposit)} </strong>{" "}
          </div>{" "}
          <div className="unit-details-card">
            {" "}
            <span className="unit-details-card-label">
              {" "}
              Maintenance Charge{" "}
            </span>{" "}
            <strong> {formatCurrency(unit.maintenanceCharge)} </strong>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* ================= FEATURES ================= */}{" "}
      <section className="unit-details-section">
        {" "}
        <div className="unit-details-section-header">
          {" "}
          <div className="unit-details-section-icon">
            {" "}
            <Layers size={20} />{" "}
          </div>{" "}
          <div>
            {" "}
            <h2>Features</h2>{" "}
            <p> Features available in this rental unit. </p>{" "}
          </div>{" "}
        </div>{" "}
        <div className="unit-details-features">
          {" "}
          <div className="unit-details-feature">
            {" "}
            <div className="unit-details-feature-icon">
              {" "}
              <Car size={20} />{" "}
            </div>{" "}
            <div>
              {" "}
              <strong> Parking </strong>{" "}
              <span>
                {" "}
                {unit.parkingAvailable ? "Available" : "Not Available"}{" "}
              </span>{" "}
            </div>{" "}
          </div>{" "}
          <div className="unit-details-feature">
            {" "}
            <div className="unit-details-feature-icon">
              {" "}
              <Waves size={20} />{" "}
            </div>{" "}
            <div>
              {" "}
              <strong> Balcony </strong>{" "}
              <span>
                {" "}
                {unit.balconyAvailable ? "Available" : "Not Available"}{" "}
              </span>{" "}
            </div>{" "}
          </div>{" "}
          <div className="unit-details-feature">
            {" "}
            <div className="unit-details-feature-icon">
              {" "}
              <Ruler size={20} />{" "}
            </div>{" "}
            <div>
              {" "}
              <strong> Area </strong>{" "}
              <span>
                {" "}
                {unit.area ? `${unit.area} sq.ft` : "Not specified"}{" "}
              </span>{" "}
            </div>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* ================= FOOTER ================= */}{" "}
      <div className="unit-details-footer">
        {" "}
        <button
          type="button"
          className="unit-details-back-btn"
          onClick={handleBackToUnits}
        >
          {" "}
          <ArrowLeft size={18} /> Back to Units{" "}
        </button>{" "}
        <button
          type="button"
          className="unit-edit-btn"
          onClick={handleEditUnit}
        >
          {" "}
          <Edit size={17} /> Edit Unit{" "}
        </button>{" "}
      </div>{" "}
    </div>
  );
};
export default UnitDetails;
