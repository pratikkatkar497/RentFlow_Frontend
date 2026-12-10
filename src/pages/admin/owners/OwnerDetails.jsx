
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Check,
  Clock3,
  Edit3,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserRound,
  UserRoundCheck,
  UserRoundX,
} from "lucide-react";

import {
  getOwnerById,
  updateOwnerStatus,
} from "../../../services/adminOwnerService";

import "./OwnerDetails.css";

const unwrapOwner = (response) => {
  if (response?.success === false) {
    throw new Error(response.message || "Failed to load owner.");
  }

  let payload = response?.data ?? response;

  if (payload?.success === false) {
    throw new Error(payload.message || "Failed to load owner.");
  }

  if (
    payload?.data &&
    typeof payload.data === "object" &&
    !Array.isArray(payload.data)
  ) {
    payload = payload.data;
  }

  return payload && typeof payload === "object" ? payload : null;
};

const getErrorMessage = (error, fallback) => {
  const status = error?.response?.status;

  if (status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (status === 403) {
    return "You do not have permission to view or update this owner.";
  }

  if (status === 404) {
    return "The requested owner could not be found.";
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getOwnerName = (owner) =>
  `${owner?.firstName || ""} ${owner?.lastName || ""}`.trim() ||
  "Unnamed Owner";

const getInitials = (owner) => {
  const first = owner?.firstName?.trim()?.charAt(0) || "";
  const last = owner?.lastName?.trim()?.charAt(0) || "";

  return `${first}${last}`.toUpperCase() || "O";
};

const DetailItem = ({ label, value, className = "" }) => (
  <div className="owner-detail-item">
    <span className="owner-detail-label">{label}</span>
    <strong className={className}>{value || "—"}</strong>
  </div>
);

const OwnerDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [owner, setOwner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [updating, setUpdating] = useState(false);

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);
  const updatingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  const loadOwner = useCallback(
    async (isRefresh = false) => {
      const requestId = ++requestIdRef.current;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");
      setSuccessMessage("");

      try {
        const response = await getOwnerById(id);
        const ownerData = unwrapOwner(response);

        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        if (!ownerData || ownerData.id == null) {
          setOwner(null);
          setError("The requested owner could not be found.");
          return;
        }

        setOwner(ownerData);
      } catch (err) {
        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        setError(getErrorMessage(err, "Unable to load owner details."));
      } finally {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [id],
  );

  useEffect(() => {
    loadOwner();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadOwner]);

  const handleStatusChange = async () => {
    if (!owner || updatingRef.current) return;

    updatingRef.current = true;
    setUpdating(true);
    setError("");
    setSuccessMessage("");

    const nextEnabled = !owner.enabled;

    try {
      const response = await updateOwnerStatus(owner.id, nextEnabled);

      if (response?.success === false) {
        throw new Error(
          response.message || "Failed to update owner status.",
        );
      }

      if (!mountedRef.current) return;

      setOwner((currentOwner) =>
        currentOwner
          ? { ...currentOwner, enabled: nextEnabled }
          : currentOwner,
      );

      setSuccessMessage(
        `${getOwnerName(owner)} has been ${
          nextEnabled ? "enabled" : "disabled"
        } successfully.`,
      );

      setShowModal(false);
    } catch (err) {
      if (mountedRef.current) {
        setError(
          getErrorMessage(err, "Failed to update owner status."),
        );
      }
    } finally {
      updatingRef.current = false;

      if (mountedRef.current) {
        setUpdating(false);
      }
    }
  };

  const initials = useMemo(() => getInitials(owner), [owner]);
  const ownerName = useMemo(() => getOwnerName(owner), [owner]);

  const createdDate = useMemo(
    () => formatDate(owner?.createdAt),
    [owner?.createdAt],
  );

  const updatedDate = useMemo(
    () => formatDate(owner?.updatedAt),
    [owner?.updatedAt],
  );

  const isEnabled = owner?.enabled === true;

  const closeModal = () => {
    if (updatingRef.current) return;
    setShowModal(false);
  };

  if (loading) {
    return (
      <main className="owner-details-page">
        <div className="owner-details-skeleton-header">
          <div className="owner-skeleton-avatar" />
          <div className="owner-skeleton-heading">
            <div className="owner-skeleton-line title" />
            <div className="owner-skeleton-line subtitle" />
            <div className="owner-skeleton-line short" />
          </div>
        </div>

        <div className="owner-details-skeleton-grid">
          {[1, 2, 3, 4].map((item) => (
            <div className="owner-skeleton-card" key={item}>
              <div className="owner-skeleton-line short" />
              <div className="owner-skeleton-line" />
              <div className="owner-skeleton-line" />
              <div className="owner-skeleton-line" />
            </div>
          ))}
        </div>
      </main>
    );
  }

  if (!owner) {
    return (
      <main className="owner-details-page">
        <section className="owner-details-state">
          <div className="owner-state-icon error">
            <UserRoundX size={25} />
          </div>
          <h1>Unable to load owner</h1>
          <p>{error || "The requested owner could not be found."}</p>

          <div className="owner-state-actions">
            <button
              type="button"
              className="owner-button secondary"
              onClick={() => navigate("/admin/owners")}
            >
              <ArrowLeft size={16} />
              Back to Owners
            </button>
            <button
              type="button"
              className="owner-button primary"
              onClick={() => loadOwner()}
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
    <main className="owner-details-page">
      <div className="owner-details-topbar">
        <button
          type="button"
          className="owner-back-link"
          onClick={() => navigate("/admin/owners")}
        >
          <ArrowLeft size={17} />
          Back to Owners
        </button>

        <button
          type="button"
          className="owner-refresh-button"
          onClick={() => loadOwner(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={15}
            className={refreshing ? "owner-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="owner-details-alert error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>
            Dismiss
          </button>
        </div>
      )}

      {successMessage && (
        <div className="owner-details-alert success" role="status">
          <span>
            <Check size={16} />
            {successMessage}
          </span>
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss success message"
          >
            ×
          </button>
        </div>
      )}

      <section className="owner-profile-card">
        <div className="owner-profile-main">
          <div className="owner-profile-avatar">{initials}</div>

          <div className="owner-profile-copy">
            <div className="owner-profile-title-row">
              <span className="owner-profile-eyebrow">
                OWNER ACCOUNT
              </span>
              <span
                className={`owner-profile-status ${
                  isEnabled ? "active" : "inactive"
                }`}
              >
                <span />
                {isEnabled ? "Active" : "Inactive"}
              </span>
            </div>

            <h1>{ownerName}</h1>

            <div className="owner-profile-contact">
              <span>
                <Mail size={15} />
                {owner.email || "No email available"}
              </span>
              {owner.phone && (
                <span>
                  <Phone size={15} />
                  {owner.phone}
                </span>
              )}
            </div>

            <div className="owner-profile-meta">
              <span className="owner-role-chip">OWNER</span>
              <span>Owner ID: #{owner.id}</span>
            </div>
          </div>
        </div>

        <div className="owner-profile-actions">
          <button
            type="button"
            className="owner-button secondary"
            onClick={() => navigate(`/admin/owners/${id}/edit`)}
          >
            <Edit3 size={16} />
            Edit Owner
          </button>

          <button
            type="button"
            className={`owner-button ${
              isEnabled ? "danger" : "success"
            }`}
            onClick={() => setShowModal(true)}
          >
            {isEnabled ? <UserRoundX size={16} /> : <UserRoundCheck size={16} />}
            {isEnabled ? "Disable Owner" : "Enable Owner"}
          </button>
        </div>
      </section>

      <section className="owner-details-section">
        <div className="owner-section-heading">
          <div>
            <span className="owner-section-eyebrow">ACCOUNT OVERVIEW</span>
            <h2>Owner Information</h2>
            <p>Personal details, organization assignment, and account activity.</p>
          </div>
        </div>

        <div className="owner-details-grid">
          <article className="owner-detail-card">
            <div className="owner-detail-card-heading">
              <div className="owner-detail-card-icon personal">
                <UserRound size={18} />
              </div>
              <div>
                <h3>Personal Information</h3>
                <p>Owner's contact details</p>
              </div>
            </div>

            <div className="owner-detail-list">
              <DetailItem label="First Name" value={owner.firstName} />
              <DetailItem label="Last Name" value={owner.lastName} />
              <DetailItem label="Email Address" value={owner.email} />
              <DetailItem label="Phone Number" value={owner.phone} />
            </div>
          </article>

          <article className="owner-detail-card">
            <div className="owner-detail-card-heading">
              <div className="owner-detail-card-icon organization">
                <Building2 size={18} />
              </div>
              <div>
                <h3>Organization</h3>
                <p>Organization linked to this owner</p>
              </div>
            </div>

            <div className="owner-detail-list">
              <DetailItem
                label="Organization Name"
                value={owner.organizationName || "Not assigned"}
              />
              <DetailItem
                label="Organization ID"
                value={owner.organizationId}
              />
            </div>
          </article>

          <article className="owner-detail-card">
            <div className="owner-detail-card-heading">
              <div className="owner-detail-card-icon account">
                <ShieldCheck size={18} />
              </div>
              <div>
                <h3>Account Details</h3>
                <p>Access and account information</p>
              </div>
            </div>

            <div className="owner-detail-list">
              <DetailItem label="User ID" value={`#${owner.id}`} />
              <DetailItem label="Role" value="OWNER" />
              <DetailItem
                label="Account Status"
                value={isEnabled ? "Active" : "Inactive"}
                className={isEnabled ? "owner-text-active" : "owner-text-inactive"}
              />
            </div>
          </article>

          <article className="owner-detail-card">
            <div className="owner-detail-card-heading">
              <div className="owner-detail-card-icon activity">
                <CalendarDays size={18} />
              </div>
              <div>
                <h3>Account Activity</h3>
                <p>Account creation and modification</p>
              </div>
            </div>

            <div className="owner-detail-list">
              <DetailItem label="Account Created" value={createdDate} />
              <DetailItem label="Last Updated" value={updatedDate} />
            </div>
          </article>
        </div>
      </section>

      <section className="owner-account-summary">
        <div className="owner-summary-heading">
          <div className="owner-summary-icon">
            <Clock3 size={18} />
          </div>
          <div>
            <h2>Account Summary</h2>
            <p>Quick reference for this owner account.</p>
          </div>
        </div>

        <div className="owner-summary-items">
          <div>
            <span>Owner</span>
            <strong>{ownerName}</strong>
          </div>
          <div>
            <span>Organization</span>
            <strong>{owner.organizationName || "Not assigned"}</strong>
          </div>
          <div>
            <span>Account Status</span>
            <strong className={isEnabled ? "owner-text-active" : "owner-text-inactive"}>
              {isEnabled ? "Active" : "Inactive"}
            </strong>
          </div>
          <div>
            <span>Owner Reference</span>
            <strong>#{owner.id}</strong>
          </div>
        </div>
      </section>

      {showModal && (
        <div
          className="owner-details-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            className="owner-details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="owner-status-modal-title"
          >
            <div
              className={`owner-modal-icon ${
                isEnabled ? "warning" : "positive"
              }`}
            >
              {isEnabled ? <UserRoundX size={23} /> : <UserRoundCheck size={23} />}
            </div>

            <h2 id="owner-status-modal-title">
              {isEnabled ? "Disable this owner?" : "Enable this owner?"}
            </h2>

            <p>
              Are you sure you want to {isEnabled ? "disable" : "enable"}{" "}
              <strong>{ownerName}</strong>?
            </p>

            {isEnabled && (
              <div className="owner-modal-warning">
                This owner will no longer be able to log in while the
                account is disabled.
              </div>
            )}

            <div className="owner-modal-actions">
              <button
                type="button"
                className="owner-modal-cancel"
                onClick={closeModal}
                disabled={updating}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`owner-modal-confirm ${
                  isEnabled ? "disable" : "enable"
                }`}
                onClick={handleStatusChange}
                disabled={updating}
              >
                {updating
                  ? "Updating..."
                  : isEnabled
                    ? "Disable Owner"
                    : "Enable Owner"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
};

export default OwnerDetails;
