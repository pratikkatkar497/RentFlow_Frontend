
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Save,
  Loader2,
  MapPin,
  FileText,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import {
  getPropertyById,
  updateProperty,
} from "../../../services/propertyService";

import "./EditProperty.css";

const INITIAL_FORM = {
  propertyName: "",
  description: "",
  propertyType: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  country: "",
  postalCode: "",
};

const PROPERTY_TYPES = [
  { value: "APARTMENT", label: "Apartment" },
  { value: "FLAT", label: "Flat" },
  { value: "VILLA", label: "Villa" },
  { value: "HOUSE", label: "House" },
  { value: "OFFICE", label: "Office" },
  { value: "SHOP", label: "Shop" },
  { value: "WAREHOUSE", label: "Warehouse" },
  { value: "PG", label: "PG" },
];

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

const EditProperty = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  // Load property details.
  const loadProperty = useCallback(async (signal) => {
    if (!id || id === "undefined") {
      setError("Invalid property ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const property = await getPropertyById(id);

      if (signal?.aborted) return;

      if (!property?.id) {
        throw new Error(
          "Invalid property response received from server."
        );
      }

      setFormData({
        propertyName: property.propertyName ?? "",
        description: property.description ?? "",
        propertyType: property.propertyType ?? "",
        addressLine1: property.addressLine1 ?? "",
        addressLine2: property.addressLine2 ?? "",
        city: property.city ?? "",
        state: property.state ?? "",
        country: property.country ?? "",
        postalCode: property.postalCode ?? "",
      });

      setFieldErrors({});
    } catch (err) {
      if (signal?.aborted) return;

      console.error("Failed to load property:", err);

      setError(
        getErrorMessage(err, "Unable to load property.")
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();

    loadProperty(controller.signal);

    return () => controller.abort();
  }, [loadProperty]);

  // Handle input changes.
  const handleChange = useCallback((event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFieldErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setError("");
  }, []);

  // Validate form fields.
  const validateForm = useCallback(() => {
    const errors = {};

    if (!formData.propertyName.trim()) {
      errors.propertyName = "Property name is required.";
    } else if (formData.propertyName.trim().length > 150) {
      errors.propertyName =
        "Property name cannot exceed 150 characters.";
    }

    if (!formData.propertyType) {
      errors.propertyType = "Please select a property type.";
    }

    if (!formData.addressLine1.trim()) {
      errors.addressLine1 = "Address Line 1 is required.";
    }

    if (!formData.city.trim()) {
      errors.city = "City is required.";
    }

    if (!formData.state.trim()) {
      errors.state = "State is required.";
    }

    if (!formData.country.trim()) {
      errors.country = "Country is required.";
    }

    if (!/^[0-9]{6}$/.test(formData.postalCode.trim())) {
      errors.postalCode =
        "Postal code must contain exactly 6 digits.";
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  }, [formData]);

  // Submit updated property details.
  const handleSubmit = useCallback(async (event) => {
    event.preventDefault();

    if (saving || !validateForm()) return;

    setError("");

    const payload = {
      propertyName: formData.propertyName.trim(),
      description: formData.description.trim(),
      propertyType: formData.propertyType,
      addressLine1: formData.addressLine1.trim(),
      addressLine2: formData.addressLine2.trim(),
      city: formData.city.trim(),
      state: formData.state.trim(),
      country: formData.country.trim(),
      postalCode: formData.postalCode.trim(),
    };

    try {
      setSaving(true);

      const property = await updateProperty(id, payload);

      if (!property?.id) {
        throw new Error(
          "Property update response was invalid."
        );
      }

      navigate(`/properties/${id}`, {
        replace: true,
      });
    } catch (err) {
      console.error("Failed to update property:", err);

      setError(
        getErrorMessage(err, "Unable to update property.")
      );
    } finally {
      setSaving(false);
    }
  }, [id, formData, saving, validateForm, navigate]);

  const handleBack = () => {
    navigate(`/properties/${id}`);
  };

  // Loading state.
  if (loading) {
    return (
      <section className="edit-property-page">
        <div className="edit-property-loading" role="status">
          <Loader2 size={30} className="edit-property-spinner" />
          <h3>Loading property details</h3>
          <p>Please wait while we retrieve your property information.</p>
        </div>
      </section>
    );
  }

  // Property loading error.
  if (error && !formData.propertyName) {
    return (
      <section className="edit-property-page">
        <div className="edit-property-error">
          <div className="edit-property-error-icon">
            <AlertCircle size={28} />
          </div>

          <h2>Unable to load property</h2>
          <p>{error}</p>

          <div className="edit-property-error-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleBack}
            >
              <ArrowLeft size={17} />
              Go Back
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => loadProperty()}
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="edit-property-page">
      {/* PAGE HEADER */}
      <header className="edit-property-header">
        <div className="edit-property-heading-content">
          <button
            type="button"
            className="edit-property-back"
            onClick={handleBack}
            disabled={saving}
          >
            <ArrowLeft size={17} />
            Back to Property
          </button>

          <div className="edit-property-title">
            <div className="edit-property-icon">
              <Building2 size={23} />
            </div>

            <div>
              <h1>Edit Property</h1>
              <p>
                Update your property's information and address details.
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* ERROR MESSAGE */}
      {error && (
        <div
          className="edit-property-inline-error"
          role="alert"
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* PROPERTY FORM */}
      <form
        className="edit-property-form"
        onSubmit={handleSubmit}
        noValidate
      >
        {/* BASIC INFORMATION */}
        <section className="form-section">
          <div className="edit-property-section-heading">
            <div className="edit-property-section-icon">
              <FileText size={19} />
            </div>

            <div>
              <h2>Basic Information</h2>
              <p>Manage the property's basic details.</p>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group full-width">
              <label htmlFor="propertyName">
                Property Name <span>*</span>
              </label>

              <input
                id="propertyName"
                name="propertyName"
                type="text"
                value={formData.propertyName}
                onChange={handleChange}
                placeholder="e.g. Green Valley Residency"
                maxLength={150}
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.propertyName)}
                aria-describedby={
                  fieldErrors.propertyName
                    ? "propertyName-error"
                    : undefined
                }
              />

              {fieldErrors.propertyName && (
                <small id="propertyName-error" role="alert">
                  {fieldErrors.propertyName}
                </small>
              )}
            </div>

            <div className="form-group full-width">
              <label htmlFor="description">
                Description
              </label>

              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                placeholder="Add a short description about the property..."
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="propertyType">
                Property Type <span>*</span>
              </label>

              <select
                id="propertyType"
                name="propertyType"
                value={formData.propertyType}
                onChange={handleChange}
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.propertyType)}
                aria-describedby={
                  fieldErrors.propertyType
                    ? "propertyType-error"
                    : undefined
                }
              >
                <option value="">Select property type</option>

                {PROPERTY_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>

              {fieldErrors.propertyType && (
                <small id="propertyType-error" role="alert">
                  {fieldErrors.propertyType}
                </small>
              )}
            </div>
          </div>
        </section>

        {/* ADDRESS INFORMATION */}
        <section className="form-section">
          <div className="edit-property-section-heading">
            <div className="edit-property-section-icon">
              <MapPin size={19} />
            </div>

            <div>
              <h2>Property Address</h2>
              <p>
                Maintain accurate address information for this property.
              </p>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group full-width">
              <label htmlFor="addressLine1">
                Address Line 1 <span>*</span>
              </label>

              <input
                id="addressLine1"
                name="addressLine1"
                type="text"
                value={formData.addressLine1}
                onChange={handleChange}
                placeholder="Building name, street or area"
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.addressLine1)}
                aria-describedby={
                  fieldErrors.addressLine1
                    ? "addressLine1-error"
                    : undefined
                }
              />

              {fieldErrors.addressLine1 && (
                <small id="addressLine1-error" role="alert">
                  {fieldErrors.addressLine1}
                </small>
              )}
            </div>

            <div className="form-group full-width">
              <label htmlFor="addressLine2">
                Address Line 2
              </label>

              <input
                id="addressLine2"
                name="addressLine2"
                type="text"
                value={formData.addressLine2}
                onChange={handleChange}
                placeholder="Landmark, locality or additional address"
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="city">
                City <span>*</span>
              </label>

              <input
                id="city"
                name="city"
                type="text"
                value={formData.city}
                onChange={handleChange}
                placeholder="Enter city"
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.city)}
                aria-describedby={
                  fieldErrors.city ? "city-error" : undefined
                }
              />

              {fieldErrors.city && (
                <small id="city-error" role="alert">
                  {fieldErrors.city}
                </small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="state">
                State <span>*</span>
              </label>

              <input
                id="state"
                name="state"
                type="text"
                value={formData.state}
                onChange={handleChange}
                placeholder="Enter state"
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.state)}
                aria-describedby={
                  fieldErrors.state ? "state-error" : undefined
                }
              />

              {fieldErrors.state && (
                <small id="state-error" role="alert">
                  {fieldErrors.state}
                </small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="country">
                Country <span>*</span>
              </label>

              <input
                id="country"
                name="country"
                type="text"
                value={formData.country}
                onChange={handleChange}
                placeholder="Enter country"
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.country)}
                aria-describedby={
                  fieldErrors.country ? "country-error" : undefined
                }
              />

              {fieldErrors.country && (
                <small id="country-error" role="alert">
                  {fieldErrors.country}
                </small>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="postalCode">
                Postal Code <span>*</span>
              </label>

              <input
                id="postalCode"
                name="postalCode"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                value={formData.postalCode}
                onChange={handleChange}
                placeholder="e.g. 416115"
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.postalCode)}
                aria-describedby={
                  fieldErrors.postalCode
                    ? "postalCode-error"
                    : undefined
                }
              />

              {fieldErrors.postalCode && (
                <small id="postalCode-error" role="alert">
                  {fieldErrors.postalCode}
                </small>
              )}
            </div>
          </div>
        </section>

        {/* FORM FOOTER */}
        <footer className="edit-property-footer">
          <div className="edit-property-footer-note">
            <span>*</span> Required fields
          </div>

          <div className="edit-property-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleBack}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? (
                <>
                  <Loader2
                    size={17}
                    className="edit-property-spinner"
                  />
                  Saving Changes...
                </>
              ) : (
                <>
                  <Save size={17} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </footer>
      </form>
    </section>
  );
};

export default EditProperty;
