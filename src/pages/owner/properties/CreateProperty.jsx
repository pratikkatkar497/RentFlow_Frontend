import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Save,
  Send,
} from "lucide-react";

import {
  checkPropertyDuplicate,
  createProperty,
  requestPropertyAccess,
} from "../../../services/propertyService";

import "./CreateProperty.css";

const initialFormData = {
  propertyName: "",
  description: "",
  propertyType: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  country: "India",
  postalCode: "",
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const CreateProperty = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState(initialFormData);
  const [saving, setSaving] = useState(false);
  const [submitStage, setSubmitStage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const [candidates, setCandidates] = useState([]);
  const [requestingPropertyId, setRequestingPropertyId] =
    useState(null);

  const [requestSuccess, setRequestSuccess] = useState({});
  const [requestErrors, setRequestErrors] = useState({});

  const handleChange = (event) => {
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
    setCandidates([]);
    setRequestSuccess({});
    setRequestErrors({});
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.propertyName.trim()) {
      errors.propertyName = "Property name is required.";
    }

    if (!formData.propertyType) {
      errors.propertyType = "Property type is required.";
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
  };

  const buildPayload = () => ({
    propertyName: formData.propertyName.trim(),
    description: formData.description.trim(),
    propertyType: formData.propertyType,
    addressLine1: formData.addressLine1.trim(),
    addressLine2: formData.addressLine2.trim(),
    city: formData.city.trim(),
    state: formData.state.trim(),
    country: formData.country.trim(),
    postalCode: formData.postalCode.trim(),
  });

  /*
   * STEP 1:
   * Validate the form.
   *
   * STEP 2:
   * Search for an existing physical property.
   *
   * STEP 3:
   * If a match exists, display it and stop.
   *
   * STEP 4:
   * Create a property only if no matches exist.
   *
   * If duplicate discovery fails, do not create a property.
   */
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setCandidates([]);
    setRequestSuccess({});
    setRequestErrors({});

    if (!validateForm()) {
      return;
    }

    setSaving(true);

    try {
      const payload = buildPayload();

      setSubmitStage("Checking address...");

      const duplicateResult =
        await checkPropertyDuplicate(payload);

      const matches = Array.isArray(
        duplicateResult?.candidates,
      )
        ? duplicateResult.candidates
        : [];

      // Existing property found: do not create a duplicate.
      if (matches.length > 0) {
        setCandidates(matches);
        setSubmitStage("");
        return;
      }

      // No matching property: create a new record.
      setSubmitStage("Creating property...");

      const property = await createProperty(payload);

      if (!property?.id) {
        throw new Error(
          "Invalid property response received from server.",
        );
      }

      navigate(`/properties/${property.id}`, {
        replace: true,
      });
    } catch (submitError) {
      console.error(
        "Property discovery/creation failed:",
        submitError,
      );

      setError(
        getErrorMessage(
          submitError,
          "Unable to check the address or create the property. Please try again.",
        ),
      );
    } finally {
      setSaving(false);
      setSubmitStage("");
    }
  };

  /*
   * Submit an access request for a matching property.
   */
  const handleRequestAccess = async (candidate) => {
    const propertyId = candidate?.propertyId;

    if (!propertyId) {
      return;
    }

    setRequestingPropertyId(propertyId);

    setRequestErrors((previous) => ({
      ...previous,
      [propertyId]: "",
    }));

    setRequestSuccess((previous) => ({
      ...previous,
      [propertyId]: "",
    }));

    try {
      await requestPropertyAccess(
        propertyId,
        `Access requested from Add Property for ${formData.propertyName.trim()}.`,
      );

      setRequestSuccess((previous) => ({
        ...previous,
        [propertyId]:
          "Access request submitted. The property owner must approve it before your organization can manage authorized units.",
      }));
    } catch (requestError) {
      console.error(
        "Property access request failed:",
        requestError,
      );

      setRequestErrors((previous) => ({
        ...previous,
        [propertyId]: getErrorMessage(
          requestError,
          "Unable to submit the access request. Please try again.",
        ),
      }));
    } finally {
      setRequestingPropertyId(null);
    }
  };

  return (
    <section className="create-property-page">
      {/* PAGE HEADER */}
      <div className="create-property-header">
        <button
          type="button"
          className="create-property-back"
          onClick={() => navigate("/properties")}
          disabled={saving}
        >
          <ArrowLeft size={18} />
          Back to Properties
        </button>

        <div className="create-property-title">
          <div className="create-property-icon">
            <Building2 size={24} />
          </div>

          <div>
            <h1>Add Property</h1>
            <p>
              Find an existing building first, or create a new
              property if no match exists.
            </p>
          </div>
        </div>
      </div>

      {/* GENERAL ERROR */}
      {error && (
        <div
          className="create-property-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* POSSIBLE DUPLICATE RESULTS */}
      {candidates.length > 0 && (
        <section
          className="property-match-panel"
          aria-labelledby="property-match-heading"
        >
          <div className="property-match-heading">
            <div>
              <h2 id="property-match-heading">
                A property with this address may already exist
              </h2>

              <p>
                Select the existing property to avoid creating a
                duplicate. If another organization registered it,
                you can request access.
              </p>
            </div>

            <span className="property-match-count">
              {candidates.length}{" "}
              {candidates.length === 1 ? "match" : "matches"}
            </span>
          </div>

          <div className="property-match-list">
            {candidates.map((candidate) => {
              const propertyId = candidate.propertyId;

              const sameOrganization =
                candidate.sameOrganization === true;

              const requestPending =
                requestingPropertyId === propertyId;

              return (
                <article
                  className="property-match-card"
                  key={propertyId}
                >
                  <div className="property-match-card-content">
                    <h3>
                      {candidate.propertyName ||
                        "Unnamed property"}
                    </h3>

                    <p>
                      {[
                        candidate.addressLine1,
                        candidate.addressLine2,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>

                    <p>
                      {[
                        candidate.city,
                        candidate.state,
                        candidate.postalCode,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>

                    <p className="property-match-organization">
                      Registered organization:{" "}
                      {candidate.organizationName ||
                        "Not available"}
                    </p>
                  </div>

                  <div className="property-match-actions">
                    {sameOrganization ? (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                          navigate(`/properties/${propertyId}`)
                        }
                      >
                        <ExternalLink size={16} />
                        Open Property
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() =>
                          handleRequestAccess(candidate)
                        }
                        disabled={
                          requestPending ||
                          Boolean(requestSuccess[propertyId])
                        }
                      >
                        {requestPending ? (
                          <>
                            <Loader2
                              size={16}
                              className="create-property-spinner"
                            />
                            Sending...
                          </>
                        ) : requestSuccess[propertyId] ? (
                          <>
                            <CheckCircle2 size={16} />
                            Request Sent
                          </>
                        ) : (
                          <>
                            <Send size={16} />
                            Request Access
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {requestSuccess[propertyId] && (
                    <p
                      className="property-match-success"
                      role="status"
                    >
                      <CheckCircle2 size={16} />
                      {requestSuccess[propertyId]}
                    </p>
                  )}

                  {requestErrors[propertyId] && (
                    <p
                      className="property-match-error"
                      role="alert"
                    >
                      {requestErrors[propertyId]}
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          <p className="property-match-note">
            No new property was created. If these results are not
            correct, review the address fields and try again.
          </p>
        </section>
      )}

      {/* PROPERTY FORM */}
      <form
        className="create-property-form"
        onSubmit={handleSubmit}
      >
        {/* BASIC INFORMATION */}
        <div className="create-property-section">
          <div className="create-property-section-header">
            <h2>Basic Information</h2>
            <p>Enter the basic details of the property.</p>
          </div>

          <div className="create-property-grid">
            <div className="create-property-field full-width">
              <label htmlFor="propertyName">
                Property Name *
              </label>

              <input
                id="propertyName"
                name="propertyName"
                type="text"
                value={formData.propertyName}
                onChange={handleChange}
                placeholder="e.g. Green Valley Residency"
                disabled={saving}
              />

              {fieldErrors.propertyName && (
                <small>{fieldErrors.propertyName}</small>
              )}
            </div>

            <div className="create-property-field full-width">
              <label htmlFor="description">
                Description
              </label>

              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="4"
                placeholder="Describe the property..."
                disabled={saving}
              />

              {fieldErrors.description && (
                <small>{fieldErrors.description}</small>
              )}
            </div>

            <div className="create-property-field">
              <label htmlFor="propertyType">
                Property Type *
              </label>

              <select
                id="propertyType"
                name="propertyType"
                value={formData.propertyType}
                onChange={handleChange}
                disabled={saving}
              >
                <option value="">
                  Select property type
                </option>
                <option value="APARTMENT">Apartment</option>
                <option value="FLAT">Flat</option>
                <option value="VILLA">Villa</option>
                <option value="HOUSE">House</option>
                <option value="OFFICE">Office</option>
                <option value="SHOP">Shop</option>
                <option value="WAREHOUSE">Warehouse</option>
                <option value="PG">PG</option>
              </select>

              {fieldErrors.propertyType && (
                <small>{fieldErrors.propertyType}</small>
              )}
            </div>
          </div>
        </div>

        {/* ADDRESS */}
        <div className="create-property-section">
          <div className="create-property-section-header">
            <h2>Address</h2>
            <p>
              Use the same address format as the registered
              building when possible.
            </p>
          </div>

          <div className="create-property-grid">
            <div className="create-property-field full-width">
              <label htmlFor="addressLine1">
                Address Line 1 *
              </label>

              <input
                id="addressLine1"
                name="addressLine1"
                value={formData.addressLine1}
                onChange={handleChange}
                placeholder="Street address"
                disabled={saving}
              />

              {fieldErrors.addressLine1 && (
                <small>{fieldErrors.addressLine1}</small>
              )}
            </div>

            <div className="create-property-field full-width">
              <label htmlFor="addressLine2">
                Address Line 2
              </label>

              <input
                id="addressLine2"
                name="addressLine2"
                value={formData.addressLine2}
                onChange={handleChange}
                placeholder="Apartment, landmark, etc."
                disabled={saving}
              />
            </div>

            <div className="create-property-field">
              <label htmlFor="city">City *</label>

              <input
                id="city"
                name="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="City"
                disabled={saving}
              />

              {fieldErrors.city && (
                <small>{fieldErrors.city}</small>
              )}
            </div>

            <div className="create-property-field">
              <label htmlFor="state">State *</label>

              <input
                id="state"
                name="state"
                value={formData.state}
                onChange={handleChange}
                placeholder="State"
                disabled={saving}
              />

              {fieldErrors.state && (
                <small>{fieldErrors.state}</small>
              )}
            </div>

            <div className="create-property-field">
              <label htmlFor="country">Country *</label>

              <input
                id="country"
                name="country"
                value={formData.country}
                onChange={handleChange}
                disabled={saving}
              />

              {fieldErrors.country && (
                <small>{fieldErrors.country}</small>
              )}
            </div>

            <div className="create-property-field">
              <label htmlFor="postalCode">
                Postal Code *
              </label>

              <input
                id="postalCode"
                name="postalCode"
                inputMode="numeric"
                maxLength="6"
                value={formData.postalCode}
                onChange={handleChange}
                placeholder="416115"
                disabled={saving}
              />

              {fieldErrors.postalCode && (
                <small>{fieldErrors.postalCode}</small>
              )}
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="create-property-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate("/properties")}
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
                  className="create-property-spinner"
                />
                {submitStage || "Please wait..."}
              </>
            ) : (
              <>
                <Save size={17} />
                Check Address & Continue
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
};

export default CreateProperty;