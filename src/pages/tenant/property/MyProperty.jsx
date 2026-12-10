
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Building2,
  ChevronRight,
  Home,
  MapPin,
  RefreshCw,
  UserRound,
  XCircle,
  Layers,
} from "lucide-react";
import { Link } from "react-router-dom";

import { getMyProperty } from "../../../services/propertyService";
import { getMyTenantProfile } from "../../../services/tenantService";

import "./MyProperty.css";

const unwrapData = (response) => {
  let data = response;

  for (let i = 0; i < 3; i += 1) {
    if (
      data &&
      typeof data === "object" &&
      data.id !== undefined &&
      data.id !== null
    ) {
      return data;
    }

    if (data?.data !== undefined) {
      data = data.data;
      continue;
    }

    break;
  }

  return null;
};

const getFullAddress = (property) => {
  if (!property) return "Address not available";

  return [
    property.addressLine1,
    property.addressLine2,
    property.city,
    property.state,
    property.postalCode,
    property.country,
  ]
    .filter(
      (value) =>
        value !== null &&
        value !== undefined &&
        String(value).trim() !== ""
    )
    .join(", ") || "Address not available";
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

const isRequestCancelled = (error) =>
  error?.name === "AbortError" ||
  error?.name === "CanceledError" ||
  error?.code === "ERR_CANCELED";

function MyProperty() {
  const [property, setProperty] = useState(null);
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const requestControllerRef = useRef(null);
  const requestIdRef = useRef(0);

  const fetchProperty = useCallback(async (isRefresh = false) => {
    requestControllerRef.current?.abort();

    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;

    requestIdRef.current = requestId;
    requestControllerRef.current = controller;

    const isCurrentRequest = () =>
      requestIdRef.current === requestId &&
      !controller.signal.aborted;

    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const [propertyResponse, tenantResponse] = await Promise.all([
        getMyProperty({ signal: controller.signal }),
        getMyTenantProfile({ signal: controller.signal }),
      ]);

      if (!isCurrentRequest()) return;

      const propertyData = unwrapData(propertyResponse);
      const tenantData = unwrapData(tenantResponse);

      if (!propertyData) {
        throw new Error("Property details were not returned by the server.");
      }

      if (!tenantData) {
        throw new Error("Your tenant details could not be loaded.");
      }

      setProperty(propertyData);
      setTenant(tenantData);
    } catch (err) {
      if (!isCurrentRequest() || isRequestCancelled(err)) return;

      const status = err?.response?.status;
      const serverMessage = err?.response?.data?.message;

      if (status === 401) {
        setError("Your session has expired. Please log in again.");
      } else if (status === 403) {
        setError("You are not authorized to view these details.");
      } else if (status === 404) {
        setError(
          "Property or tenant details were not found. Please contact your property owner."
        );
      } else {
        setError(
          serverMessage ||
            err?.message ||
            "Unable to load your property details. Please try again."
        );
      }

      setProperty(null);
      setTenant(null);
    } finally {
      if (isCurrentRequest()) {
        setLoading(false);
        setRefreshing(false);
        requestControllerRef.current = null;
      }
    }
  }, []);

  useEffect(() => {
    fetchProperty();

    return () => {
      requestControllerRef.current?.abort();
      requestControllerRef.current = null;
      requestIdRef.current += 1;
    };
  }, [fetchProperty]);

  const handleRefresh = () => fetchProperty(true);

  if (loading) {
    return (
      <div className="my-property-page">
        <div className="my-property-header">
          <div>
            <h1>My Property</h1>
            <p>Details about the property you are staying in.</p>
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

  if (error) {
    return (
      <div className="my-property-page">
        <div className="my-property-header">
          <div>
            <h1>My Property</h1>
            <p>Details about the property you are staying in.</p>
          </div>

          <button
            type="button"
            className="property-refresh-button"
            onClick={handleRefresh}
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
          <h2>Unable to Load Details</h2>
          <p>{error}</p>

          <button
            type="button"
            className="property-primary-button"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? "Trying Again..." : "Try Again"}
          </button>
        </div>
      </div>
    );
  }

  if (!property || !tenant) {
    return (
      <div className="my-property-page">
        <div className="my-property-header">
          <div>
            <h1>My Property</h1>
            <p>Details about the property you are staying in.</p>
          </div>

          <button
            type="button"
            className="property-refresh-button"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <div className="property-message-card">
          <Building2 size={46} />
          <h2>No Property Assigned</h2>
          <p>
            No property is currently associated with your tenant account.
            Please contact your property owner.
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

  const hasUnitNumber =
    tenant.unitNumber !== null &&
    tenant.unitNumber !== undefined &&
    String(tenant.unitNumber).trim() !== "";

  const hasFloorNumber =
    tenant.floorNumber !== null &&
    tenant.floorNumber !== undefined;

  const hasOwnerName =
    property.ownerName &&
    String(property.ownerName).trim() !== "";

  return (
    <div className="my-property-page">
      <div className="my-property-header">
        <div>
          <div className="property-breadcrumb">
            <Link to="/tenant/dashboard">Dashboard</Link>
            <ChevronRight size={14} />
            <span>My Property</span>
          </div>

          <h1>My Property</h1>
          <p>Information about your home and assigned unit.</p>
        </div>

        <button
          type="button"
          className="property-refresh-button"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Property overview */}
      <section className="property-hero-card">
        <div className="property-hero-icon">
          <Building2 size={35} />
        </div>

        <div className="property-hero-content">
          <div className="property-title-row">
            <h2>{property.propertyName || "My Property"}</h2>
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
          </div>
        </div>
      </section>

      <div className="property-content-grid">
        {/* Assigned unit */}
        <section className="property-section-card">
          <div className="property-section-heading">
            <div className="property-section-icon">
              <Layers size={20} />
            </div>

            <div>
              <h3>Your Assigned Unit</h3>
              <p>Details of the unit assigned to you</p>
            </div>
          </div>

          <div className="property-details-grid">
            <div className="property-detail-item">
              <span>Unit Number</span>
              <strong>
                {hasUnitNumber ? tenant.unitNumber : "Not assigned"}
              </strong>
            </div>

            {hasFloorNumber && (
              <div className="property-detail-item">
                <span>Floor</span>
                <strong>{tenant.floorNumber}</strong>
              </div>
            )}
          </div>
        </section>

        {/* Property owner */}
        <section className="property-section-card">
          <div className="property-section-heading">
            <div className="property-section-icon owner-icon">
              <UserRound size={20} />
            </div>

            <div>
              <h3>Property Owner</h3>
              <p>Your property owner information</p>
            </div>
          </div>

          <div className="property-owner-row">
            <div className="property-owner-avatar">
              <UserRound size={25} />
            </div>

            <div>
              <span>Owner Name</span>
              <strong>
                {hasOwnerName ? property.ownerName : "Not available"}
              </strong>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default MyProperty;
