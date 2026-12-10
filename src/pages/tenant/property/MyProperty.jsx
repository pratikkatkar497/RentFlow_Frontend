
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  FileText,
  Home,
  MapPin,
  MapPinned,
  RefreshCw,
  UserRound,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getMyProperty } from "../../../services/propertyService";
import "./MyProperty.css";

const getFullAddress = (property) => {
  if (!property) return "Address not available";

  const parts = [
    property.addressLine1,
    property.addressLine2,
    property.city,
    property.state,
    property.postalCode,
    property.country,
  ];

  const address = parts
    .filter((value) => value !== null && value !== undefined && String(value).trim())
    .map((value) => String(value).trim());

  return address.length ? address.join(", ") : "Address not available";
};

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

const getStatusClass = (status) => {
  switch (String(status || "").toUpperCase()) {
    case "ACTIVE":
    case "AVAILABLE":
      return "status-active";
    case "OCCUPIED":
      return "status-occupied";
    case "PENDING":
      return "status-pending";
    case "INACTIVE":
    case "MAINTENANCE":
      return "status-inactive";
    default:
      return "status-default";
  }
};

const extractProperty = (response) => {
  let data = response;

  for (let index = 0; index < 4; index += 1) {
    if (
      data &&
      typeof data === "object" &&
      !Array.isArray(data) &&
      data.id !== null &&
      data.id !== undefined
    ) {
      return data;
    }

    if (data && typeof data === "object" && data.data !== undefined) {
      data = data.data;
      continue;
    }

    break;
  }

  return null;
};

const getErrorMessage = (error) => {
  const status = error?.response?.status;
  const serverMessage = error?.response?.data?.message;

  if (status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (status === 403) {
    return "You are not authorized to view this property.";
  }

  if (status === 404) {
    return "No property is currently assigned to your tenant account.";
  }

  return (
    serverMessage ||
    error?.message ||
    "Unable to load your property details. Please try again."
  );
};

function MyProperty() {
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const requestIdRef = useRef(0);
  const mountedRef = useRef(false);

  const fetchProperty = useCallback(async (isRefresh = false) => {
    const requestId = ++requestIdRef.current;

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await getMyProperty();
      const propertyData = extractProperty(response);

      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      if (!propertyData) {
        setProperty(null);
        setError(
          "The server did not return valid property details. Please refresh or contact your property owner."
        );
        return;
      }

      setProperty(propertyData);
      setError("");
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      const message = getErrorMessage(err);

      // Keep previously loaded information visible if a refresh fails.
      setError(message);

      if (!property) {
        setProperty(null);
      }
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [property]);

  useEffect(() => {
    mountedRef.current = true;
    fetchProperty();

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, [fetchProperty]);

  const address = getFullAddress(property);

  if (loading && !property) {
    return (
      <div className="my-property-page">
        <PageHeader />
        <div className="property-loading-card">
          <div className="property-skeleton property-skeleton-hero" />
          <div className="property-skeleton property-skeleton-line" />
          <div className="property-skeleton property-skeleton-line short" />
          <div className="property-skeleton-grid">
            {[1, 2, 3, 4].map((item) => (
              <div className="property-skeleton property-skeleton-box" key={item} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!property && error) {
    return (
      <div className="my-property-page">
        <PageHeader
          onRefresh={() => fetchProperty(true)}
          refreshing={refreshing}
        />

        <div className="property-message-card property-error-card">
          <div className="property-message-icon error-icon">
            <XCircle size={30} />
          </div>
          <h2>Unable to Load Property</h2>
          <p>{error}</p>
          <button
            type="button"
            className="property-primary-button"
            onClick={() => fetchProperty(true)}
            disabled={refreshing}
          >
            <RefreshCw size={16} className={refreshing ? "spin" : ""} />
            {refreshing ? "Trying Again..." : "Try Again"}
          </button>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="my-property-page">
        <PageHeader
          onRefresh={() => fetchProperty(true)}
          refreshing={refreshing}
        />

        <div className="property-message-card">
          <div className="property-message-icon">
            <Building2 size={30} />
          </div>
          <h2>No Property Assigned</h2>
          <p>
            No property is currently associated with your tenant account.
            Please contact your property owner for assistance.
          </p>
          <Link to="/tenant/dashboard" className="property-primary-button">
            Back to Dashboard
            <ChevronRight size={17} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="my-property-page">
      <PageHeader
        onRefresh={() => fetchProperty(true)}
        refreshing={refreshing}
      />

      {error && (
        <div className="property-refresh-error" role="alert">
          <XCircle size={17} />
          <span>{error}</span>
          <button type="button" onClick={() => fetchProperty(true)} disabled={refreshing}>
            Retry
          </button>
        </div>
      )}

      {/* Main property summary */}
      <section className="property-hero-card">
        <div className="property-hero-icon">
          <Building2 size={34} />
        </div>

        <div className="property-hero-content">
          <div className="property-title-row">
            <div>
              <span className="property-eyebrow">YOUR CURRENT PROPERTY</span>
              <h2>{property.propertyName || "My Property"}</h2>
            </div>

            {property.status && (
              <span className={`property-status-badge ${getStatusClass(property.status)}`}>
                {formatLabel(property.status)}
              </span>
            )}
          </div>

          <p className="property-address">
            <MapPin size={18} />
            <span>{address}</span>
          </p>

          <div className="property-hero-tags">
            {property.propertyType && (
              <span>
                <Home size={15} />
                {formatLabel(property.propertyType)}
              </span>
            )}
            {property.id !== undefined && property.id !== null && (
              <span>Property ID: {property.id}</span>
            )}
          </div>
        </div>
      </section>

      <div className="property-content-grid">
        {/* Property information */}
        <section className="property-section-card">
          <SectionHeading
            icon={<Home size={19} />}
            title="Property Information"
            subtitle="Basic details about your property"
          />

          <div className="property-details-grid">
            <DetailItem
              label="Property Name"
              value={property.propertyName}
            />
            <DetailItem
              label="Property ID"
              value={property.id}
            />
            <DetailItem
              label="Property Type"
              value={formatLabel(property.propertyType)}
            />
            <DetailItem
              label="Property Status"
              value={formatLabel(property.status)}
            />
          </div>
        </section>

        {/* Address */}
        <section className="property-section-card">
          <SectionHeading
            icon={<MapPinned size={19} />}
            title="Property Address"
            subtitle="Location of your rented property"
            iconClass="address-icon"
          />

          <div className="property-address-panel">
            <MapPin size={21} />
            <p>{address}</p>
          </div>

          <div className="property-details-grid">
            <DetailItem label="Address Line 1" value={property.addressLine1} />
            <DetailItem label="Address Line 2" value={property.addressLine2} />
            <DetailItem label="City" value={property.city} />
            <DetailItem label="State" value={property.state} />
            <DetailItem label="Postal Code" value={property.postalCode} />
            <DetailItem label="Country" value={property.country} />
          </div>
        </section>

        {/* Owner information */}
        <section className="property-section-card">
          <SectionHeading
            icon={<UserRound size={19} />}
            title="Property Owner"
            subtitle="Your property contact information"
            iconClass="owner-icon"
          />

          <div className="property-owner-row">
            <div className="property-owner-avatar">
              <UserRound size={23} />
            </div>
            <div className="property-owner-info">
              <span>Owner Name</span>
              <strong>{property.ownerName || "Not specified"}</strong>
            </div>
          </div>
        </section>

        {/* Description */}
        <section className="property-section-card">
          <SectionHeading
            icon={<FileText size={19} />}
            title="Property Description"
            subtitle="Additional information from the owner"
            iconClass="description-icon"
          />

          <p className="property-description">
            {property.description ||
              "The owner has not provided a property description."}
          </p>

          <div className="property-description-footer">
            <CheckCircle2 size={16} />
            <span>Property information provided by your owner</span>
          </div>
        </section>
      </div>

      {/* Tenant shortcuts */}
      <section className="property-quick-links">
        <SectionHeading
          icon={<CheckCircle2 size={19} />}
          title="Tenant Services"
          subtitle="Quick access to your RentFlow services"
        />

        <div className="property-quick-links-grid">
          <QuickLink
            to="/tenant/lease"
            icon={<FileText size={20} />}
            title="My Lease"
            description="View your lease details"
          />
          <QuickLink
            to="/tenant/payments"
            icon={<Building2 size={20} />}
            title="Payments"
            description="View your rent and payment history"
          />
          <QuickLink
            to="/tenant/maintenance"
            icon={<Home size={20} />}
            title="Maintenance"
            description="Manage maintenance requests"
          />
        </div>
      </section>
    </div>
  );
}

function PageHeader({ onRefresh, refreshing }) {
  return (
    <div className="my-property-header">
      <div>
        <div className="property-breadcrumb">
          <Link to="/tenant/dashboard">Dashboard</Link>
          <ChevronRight size={14} />
          <span>My Property</span>
        </div>
        <h1>My Property</h1>
        <p>View information about your rented property and owner.</p>
      </div>

      <button
        type="button"
        className="property-refresh-button"
        onClick={onRefresh}
        disabled={!onRefresh || refreshing}
      >
        <RefreshCw size={16} className={refreshing ? "spin" : ""} />
        {refreshing ? "Refreshing..." : "Refresh"}
      </button>
    </div>
  );
}

function SectionHeading({ icon, title, subtitle, iconClass = "" }) {
  return (
    <div className="property-section-heading">
      <div className={`property-section-icon ${iconClass}`}>
        {icon}
      </div>
      <div>
        <h3>{title}</h3>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}

function DetailItem({ label, value }) {
  const displayValue =
    value === null || value === undefined || value === ""
      ? "Not specified"
      : value;

  return (
    <div className="property-detail-item">
      <span>{label}</span>
      <strong title={String(displayValue)}>{displayValue}</strong>
    </div>
  );
}

function QuickLink({ to, icon, title, description }) {
  return (
    <Link to={to} className="property-quick-link">
      <span className="property-quick-link-icon">{icon}</span>
      <span className="property-quick-link-text">
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <ChevronRight size={18} className="property-quick-link-arrow" />
    </Link>
  );
}

export default MyProperty;
