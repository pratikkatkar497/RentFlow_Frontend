
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Info,
  LoaderCircle,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import {
  getOwnerById,
  updateOwner,
} from "../../../services/adminOwnerService";

import "./EditOwner.css";

const unwrapOwner = (response) => {
  if (response?.success === false) {
    throw new Error(response.message || "Failed to load owner details.");
  }

  let payload = response?.data ?? response;

  if (payload?.success === false) {
    throw new Error(payload.message || "Failed to load owner details.");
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

  if (status === 400) {
    return (
      error?.response?.data?.message ||
      "Please check the entered information."
    );
  }

  if (status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (status === 403) {
    return "You do not have permission to update this owner.";
  }

  if (status === 404) {
    return "The requested owner could not be found.";
  }

  if (status === 409) {
    return (
      error?.response?.data?.message ||
      "This information conflicts with another account."
    );
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

const validateForm = (formData) => {
  const firstName = formData.firstName.trim();
  const lastName = formData.lastName.trim();
  const phone = formData.phone.trim();

  if (!firstName) {
    return "First name is required.";
  }

  if (firstName.length > 50) {
    return "First name must not exceed 50 characters.";
  }

  if (!lastName) {
    return "Last name is required.";
  }

  if (lastName.length > 50) {
    return "Last name must not exceed 50 characters.";
  }

  if (!/^[6-9][0-9]{9}$/.test(phone)) {
    return "Phone number must be a valid 10-digit Indian mobile number.";
  }

  return "";
};

const EditOwner = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [owner, setOwner] = useState(null);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);
  const savingRef = useRef(false);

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
        const data = unwrapOwner(response);

        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        if (!data || data.id == null) {
          setOwner(null);
          setError("The requested owner could not be found.");
          return;
        }

        setOwner(data);
        setFormData({
          firstName: data.firstName || "",
          lastName: data.lastName || "",
          phone: data.phone || "",
        });
      } catch (err) {
        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        setError(getErrorMessage(err, "Failed to load owner details."));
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

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value,
    }));

    setError("");
    setSuccessMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!owner || savingRef.current) return;

    setError("");
    setSuccessMessage("");

    const validationError = validateForm(formData);

    if (validationError) {
      setError(validationError);
      return;
    }

    savingRef.current = true;
    setSaving(true);

    const requestData = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      phone: formData.phone.trim(),
    };

    try {
      const response = await updateOwner(id, requestData);

      if (response?.success === false) {
        throw new Error(response.message || "Failed to update owner.");
      }

      if (!mountedRef.current) return;

      navigate(`/admin/owners/${id}`, {
        replace: true,
        state: { successMessage: "Owner details updated successfully." },
      });
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err, "Failed to update owner."));
      }
    } finally {
      savingRef.current = false;

      if (mountedRef.current) {
        setSaving(false);
      }
    }
  };

  const handleCancel = () => {
    if (savingRef.current) return;
    navigate(`/admin/owners/${id}`);
  };

  if (loading) {
    return (
      <main className="edit-owner-page">
        <div className="edit-owner-skeleton-header">
          <div className="edit-owner-skeleton-line title" />
          <div className="edit-owner-skeleton-line subtitle" />
        </div>

        <div className="edit-owner-skeleton-card">
          <div className="edit-owner-skeleton-line section" />
          <div className="edit-owner-skeleton-grid">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                className="edit-owner-skeleton-field"
                key={item}
              />
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (!owner) {
    return (
      <main className="edit-owner-page">
        <section className="edit-owner-state">
          <div className="edit-owner-state-icon">
            <UserRound size={25} />
          </div>
          <h1>Owner not found</h1>
          <p>{error || "We couldn't find the requested owner account."}</p>

          <div className="edit-owner-state-actions">
            <button
              type="button"
              className="edit-owner-button secondary"
              onClick={() => navigate("/admin/owners")}
            >
              <ArrowLeft size={16} />
              Back to Owners
            </button>

            <button
              type="button"
              className="edit-owner-button primary"
              onClick={() => loadOwner()}
            >
              Try Again
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="edit-owner-page">
      <div className="edit-owner-topbar">
        <button
          type="button"
          className="edit-owner-back-link"
          onClick={handleCancel}
          disabled={saving}
        >
          <ArrowLeft size={17} />
          Back to Owner Details
        </button>

        <button
          type="button"
          className="edit-owner-refresh"
          onClick={() => loadOwner(true)}
          disabled={refreshing || saving}
        >
          <LoaderCircle
            size={15}
            className={refreshing ? "edit-owner-spinning" : ""}
          />
          {refreshing ? "Refreshing..." : "Reload Details"}
        </button>
      </div>

      <header className="edit-owner-header">
        <div className="edit-owner-heading-icon">
          <UserRound size={23} />
        </div>

        <div className="edit-owner-heading-copy">
          <span className="edit-owner-eyebrow">
            SUPER ADMIN / OWNER MANAGEMENT
          </span>
          <h1>Edit Owner</h1>
          <p>Update the owner's personal and contact information.</p>
        </div>
      </header>

      {error && (
        <div className="edit-owner-alert error" role="alert">
          <Info size={17} />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      {successMessage && (
        <div className="edit-owner-alert success" role="status">
          <CheckCircle2 size={17} />
          <span>{successMessage}</span>
        </div>
      )}

      <form className="edit-owner-form" onSubmit={handleSubmit}>
        <section className="edit-owner-card">
          <div className="edit-owner-section-heading">
            <div className="edit-owner-section-icon personal">
              <UserRound size={18} />
            </div>
            <div>
              <h2>Personal Information</h2>
              <p>Update the owner's name and registered phone number.</p>
            </div>
          </div>

          <div className="edit-owner-form-grid">
            <div className="edit-owner-field">
              <label htmlFor="owner-first-name">
                First Name <span>*</span>
              </label>
              <input
                id="owner-first-name"
                type="text"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                maxLength={50}
                autoComplete="given-name"
                placeholder="Enter first name"
                disabled={saving}
                required
              />
              <small>{formData.firstName.length}/50 characters</small>
            </div>

            <div className="edit-owner-field">
              <label htmlFor="owner-last-name">
                Last Name <span>*</span>
              </label>
              <input
                id="owner-last-name"
                type="text"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                maxLength={50}
                autoComplete="family-name"
                placeholder="Enter last name"
                disabled={saving}
                required
              />
              <small>{formData.lastName.length}/50 characters</small>
            </div>

            <div className="edit-owner-field">
              <label htmlFor="owner-phone">
                Phone Number <span>*</span>
              </label>
              <div className="edit-owner-input-with-icon">
                <Phone size={17} />
                <input
                  id="owner-phone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  maxLength={10}
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="10-digit mobile number"
                  disabled={saving}
                  required
                />
              </div>
              <small>Enter a valid 10-digit Indian mobile number.</small>
            </div>
          </div>
        </section>

        <section className="edit-owner-card">
          <div className="edit-owner-section-heading">
            <div className="edit-owner-section-icon account">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h2>Account Information</h2>
              <p>These account details are displayed for reference only.</p>
            </div>
          </div>

          <div className="edit-owner-form-grid">
            <div className="edit-owner-field">
              <label htmlFor="owner-email">Email Address</label>
              <div className="edit-owner-input-with-icon read-only">
                <Mail size={17} />
                <input
                  id="owner-email"
                  type="email"
                  value={owner.email || ""}
                  disabled
                  readOnly
                />
              </div>
              <small>Email address cannot be changed here.</small>
            </div>

            <div className="edit-owner-field">
              <label htmlFor="owner-role">Role</label>
              <input
                id="owner-role"
                type="text"
                value={owner.role || "OWNER"}
                disabled
                readOnly
              />
            </div>

            <div className="edit-owner-field">
              <label htmlFor="owner-organization">Organization</label>
              <div className="edit-owner-input-with-icon read-only">
                <Building2 size={17} />
                <input
                  id="owner-organization"
                  type="text"
                  value={owner.organizationName || "—"}
                  disabled
                  readOnly
                />
              </div>
            </div>
          </div>

          <div className="edit-owner-info-note">
            <Info size={16} />
            <p>
              Email, role, and organization assignment are managed
              separately and cannot be modified from this form.
            </p>
          </div>
        </section>

        <div className="edit-owner-form-footer">
          <p>
            Fields marked with <span>*</span> are required.
          </p>

          <div className="edit-owner-form-actions">
            <button
              type="button"
              className="edit-owner-button secondary"
              onClick={handleCancel}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="edit-owner-button primary"
              disabled={saving}
            >
              {saving ? (
                <>
                  <LoaderCircle
                    size={16}
                    className="edit-owner-spinning"
                  />
                  Saving Changes...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </main>
  );
};

export default EditOwner;
