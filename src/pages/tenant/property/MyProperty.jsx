
import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  Home,
  MapPin,
  RefreshCw,
  UserRound,
  XCircle,
  FileText,
  Layers,
  MapPinned,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getMyProperty } from "../../../services/propertyService";
import "./MyProperty.css";

// Build a readable property address.
const getFullAddress = (property) => {
  if (!property) return "Address not available";

  const addressParts = [
    property.addressLine1,
    property.addressLine2,
    property.city,
    property.state,
    property.postalCode,
    property.country,
  ];

  return (
    addressParts
      .filter(
        (value) =>
          value !== null &&
          value !== undefined &&
          String(value).trim() !== ""
      )
      .join(", ") || "Address not available"
  );
};

// Convert enum values into readable labels.
const formatLabel = (value) => {
  if (value === null || value === undefined || value === "") {
    return "Not specified";
  }

  return String(value)
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

// Return a CSS class for property status.
const getStatusClass = (status) => {
  switch (String(status || "").toUpperCase()) {
    case "AVAILABLE":
    case "ACTIVE":
      return "status-active";

    case "OCCUPIED":
      return "status-occupied";

    case "INACTIVE":
    case "MAINTENANCE":
      return "status-inactive";

    default:
      return "status-default";
  }
};

// Safely handle the API response whether it is wrapped or unwrapped.
const extractProperty = (response) => {
  let data = response;

  // Supports { data: { data: property } }
  // and { data: property }.
  for (let i = 0; i < 3; i += 1) {
    if (
      data &&
      typeof data === "object" &&
      data.id !== undefined &&
      data.id !== null
    ) {
      return data;
    }

    if (
      data &&
      typeof data === "object" &&
      data.data !== undefined
    ) {
      data = data.data;
      continue;
    }

    break;
  }

  return null;
};

function MyProperty() {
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

      // Helpful for debugging API response issues.
      console.log("My Property API response:", response);

      const propertyData = extractProperty(response);

      console.log("Parsed property:", propertyData);

      if (!propertyData) {
        setProperty(null);
        setError(
          "The server did not return valid property details. Please refresh or contact your property owner."
        );
        return;
      }

      setProperty(propertyData);
    } catch (err) {
      console.error("Failed to load tenant property:", err);

      setProperty(null);

      const status = err?.response?.status;
      const serverMessage = err?.response?.data?.message;

      if (status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (status === 403) {
        setError("You are not authorized to view this property.");
      } else if (status === 404) {
        setError(
          "No property was found for your tenant account. Please contact your property owner."
        );
      } else {
        setError(
          serverMessage ||
            err?.message ||
            "Unable to load your property details. Please try again."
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

  // Loading state.
  if (loading) {
    return (
      <div className="my-property-page">
        <div className="my-property-header">
          <div>
            <h1>My Property</h1>
            <p>View details about your rented property.</p>
          </div>
        </div>

        <div className="property-loading-card">
          <div className="property-skeleton property-skeleton-title" />
          <div className="property-skeleton property-skeleton-text" />
          <div className="property-skeleton property-skeleton-text short" />

          <div className="property-skeleton-grid">
            {[1, 2, 3, 4].map((item) => (
              <div
                className="property-skeleton property-skeleton-box"
                key={item}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state.
  if (error) {
    return (
      <div className="my-property-page">
        <div className="my-property-header">
          <div>
            <h1>My Property</h1>
            <p>View details about your rented property.</p>
          </div>

          <button
            type="button"
            className="property-refresh-button"
            onClick={() => fetchProperty(true)}
            disabled={refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Retry"}
          </button>
        </div>

        <div className="property-message-card property-error-card">
          <XCircle size={42} />

          <h2>Unable to Load Property</h2>

          <p>{error}</p>

          <button
            type="button"
            className="property-primary-button"
            onClick={() => fetchProperty(true)}
            disabled={refreshing}
          >
            {refreshing ? "Trying Again..." : "Try Again"}
          </button>
        </div>
      </div>
    );
  }

  // No property state.
  if (!property) {
    return (
      <div className="my-property-page">
        <div className="my-property-header">
          <div>
            <h1>My Property</h1>
            <p>View details about your rented property.</p>
          </div>

          <button
            type="button"
            className="property-refresh-button"
            onClick={() => fetchProperty(true)}
            disabled={refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="property-message-card">
          <Building2 size={46} />

          <h2>No Property Assigned</h2>

          <p>
            No property is currently associated with your tenant account.
            Please contact your property owner for assistance.
          </p>

          <Link
            to="/tenant/dashboard"
            className="property-primary-button"
          >
            Back to Dashboard
            <ChevronRight size={17} />
          </Link>
        </div>
      </div>
    );
  }

  const address = getFullAddress(property);

  return (
    <div className="my-property-page">
      {/* Page header */}
      <div className="my-property-header">
        <div>
          <div className="property-breadcrumb">
            <Link to="/tenant/dashboard">Dashboard</Link>
            <ChevronRight size={14} />
            <span>My Property</span>
          </div>

          <h1>My Property</h1>
          <p>View details about your property and owner.</p>
        </div>

        <button
          type="button"
          className="property-refresh-button"
          onClick={() => fetchProperty(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Property summary */}
      <section className="property-hero-card">
        <div className="property-hero-icon">
          <Building2 size={35} />
        </div>

        <div className="property-hero-content">
          <div className="property-title-row">
            <h2>{property.propertyName || "My Property"}</h2>

            <span
              className={`property-status-badge ${getStatusClass(
                property.status
              )}`}
            >
              {formatLabel(property.status)}
            </span>
          </div>

          <p className="property-address">
            <MapPin size={17} />
            <span>{address}</span>
          </p>

          <div className="property-hero-tags">
            <span>
              <Home size={15} />
              {formatLabel(property.propertyType)}
            </span>

            <span>Property ID: {property.id}</span>
          </div>
        </div>
      </section>

      <div className="property-content-grid">
        {/* Property information */}
        <section className="property-section-card">
          <div className="property-section-heading">
            <div className="property-section-icon">
              <Home size={20} />
            </div>

            <div>
              <h3>Property Information</h3>
              <p>Basic details about your property</p>
            </div>
          </div>

          <div className="property-details-grid">
            <div className="property-detail-item">
              <span>Property Name</span>
              <strong>{property.propertyName || "Not specified"}</strong>
            </div>

            <div className="property-detail-item">
              <span>Property ID</span>
              <strong>{property.id ?? "Not specified"}</strong>
            </div>

            <div className="property-detail-item">
              <span>Property Type</span>
              <strong>{formatLabel(property.propertyType)}</strong>
            </div>

            <div className="property-detail-item">
              <span>Status</span>
              <strong>{formatLabel(property.status)}</strong>
            </div>

            <div className="property-detail-item">
              <span>Total Units</span>
              <strong>{property.totalUnits ?? "Not specified"}</strong>
            </div>

            <div className="property-detail-item">
              <span>Occupied Units</span>
              <strong>{property.occupiedUnits ?? "Not specified"}</strong>
            </div>

            <div className="property-detail-item">
              <span>Available Units</span>
              <strong>{property.availableUnits ?? "Not specified"}</strong>
            </div>

            <div className="property-detail-item">
              <span>Units Under Maintenance</span>
              <strong>
                {property.maintenanceUnits ?? "Not specified"}
              </strong>
            </div>
          </div>
        </section>

        {/* Property address */}
        <section className="property-section-card">
          <div className="property-section-heading">
            <div className="property-section-icon address-icon">
              <MapPinned size={20} />
            </div>

            <div>
              <h3>Property Address</h3>
              <p>Location and address information</p>
            </div>
          </div>

          <div className="property-address-panel">
            <MapPin size={24} />
            <p>{address}</p>
          </div>

          <div className="property-details-grid">
            <div className="property-detail-item">
              <span>Address Line 1</span>
              <strong>{property.addressLine1 || "Not specified"}</strong>
            </div>

            <div className="property-detail-item">
              <span>Address Line 2</span>
              <strong>{property.addressLine2 || "Not specified"}</strong>
            </div>

            <div className="property-detail-item">
              <span>City</span>
              <strong>{property.city || "Not specified"}</strong>
            </div>

            <div className="property-detail-item">
              <span>State</span>
              <strong>{property.state || "Not specified"}</strong>
            </div>

            <div className="property-detail-item">
              <span>Postal Code</span>
              <strong>{property.postalCode || "Not specified"}</strong>
            </div>

            <div className="property-detail-item">
              <span>Country</span>
              <strong>{property.country || "Not specified"}</strong>
            </div>
          </div>
        </section>

        {/* Owner information */}
        <section className="property-section-card">
          <div className="property-section-heading">
            <div className="property-section-icon owner-icon">
              <UserRound size={20} />
            </div>

            <div>
              <h3>Owner Information</h3>
              <p>Details of your property owner</p>
            </div>
          </div>

          <div className="property-owner-row">
            <div className="property-owner-avatar">
              <UserRound size={25} />
            </div>

            <div>
              <span>Owner Name</span>
              <strong>{property.ownerName || "Not specified"}</strong>
            </div>
          </div>

          <div className="property-detail-item">
            <span>Owner ID</span>
            <strong>{property.ownerId ?? "Not specified"}</strong>
          </div>
        </section>

        {/* Property description */}
        <section className="property-section-card">
          <div className="property-section-heading">
            <div className="property-section-icon description-icon">
              <FileText size={20} />
            </div>

            <div>
              <h3>Property Description</h3>
              <p>Additional information from the owner</p>
            </div>
          </div>

          <p className="property-description">
            {property.description ||
              "The owner has not provided a property description."}
          </p>

          <div className="property-description-footer">
            <Layers size={17} />
            <span>
              {formatLabel(property.propertyType)} · Property #{property.id}
            </span>
          </div>
        </section>
      </div>

      {/* Tenant service shortcuts */}
      <section className="property-quick-links">
        <div className="property-section-heading">
          <div className="property-section-icon">
            <CheckCircle2 size={20} />
          </div>

          <div>
            <h3>Tenant Services</h3>
            <p>Quick access to your tenant dashboard features</p>
          </div>
        </div>

        <div className="property-quick-links-grid">
          <Link to="/tenant/lease" className="property-quick-link">
            <FileText size={20} />

            <span>
              <strong>My Lease</strong>
              <small>View your lease details</small>
            </span>

            <ChevronRight size={18} />
          </Link>

          <Link to="/tenant/payments" className="property-quick-link">
            <Building2 size={20} />

            <span>
              <strong>Payments</strong>
              <small>View payment information</small>
            </span>

            <ChevronRight size={18} />
          </Link>

          <Link
            to="/tenant/maintenance"
            className="property-quick-link"
          >
            <Home size={20} />

            <span>
              <strong>Maintenance</strong>
              <small>Property maintenance requests</small>
            </span>

            <ChevronRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  );
}

export default MyProperty;
