
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  Save,
} from "lucide-react";

import { getPropertyById } from "../../../services/propertyService";
import { createUnit } from "../../../services/unitService";
import "./CreateUnit.css";

const INITIAL_FORM = {
  unitNumber: "",
  floorNumber: "",
  bedrooms: "",
  bathrooms: "",
  area: "",
  monthlyRent: "",
  securityDeposit: "",
  maintenanceCharge: "",
  parkingAvailable: false,
  balconyAvailable: false,
};

const NUMERIC_FIELDS = [
  "floorNumber",
  "bedrooms",
  "bathrooms",
  "area",
  "monthlyRent",
  "securityDeposit",
  "maintenanceCharge",
];

const INTEGER_FIELDS = ["floorNumber", "bedrooms", "bathrooms"];

const FIELD_LABELS = {
  floorNumber: "Floor number",
  bedrooms: "Bedrooms",
  bathrooms: "Bathrooms",
  area: "Area",
  monthlyRent: "Monthly rent",
  securityDeposit: "Security deposit",
  maintenanceCharge: "Maintenance charge",
};

const CreateUnit = () => {
  const { id: propertyId } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const requestIdRef = useRef(0);
  const savingRef = useRef(false);

  const unitsPath = `/properties/${propertyId}/units`;

  const loadProperty = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!propertyId || propertyId === "undefined") {
      setProperty(null);
      setError("Property ID is missing or invalid.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await getPropertyById(propertyId);

      if (requestId !== requestIdRef.current) return;

      const propertyData = response?.data ?? response;

      if (
        !propertyData ||
        propertyData.id === null ||
        propertyData.id === undefined
      ) {
        throw new Error("Invalid property response received from server.");
      }

      setProperty(propertyData);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      console.error("Failed to load property:", err);
      setProperty(null);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load property. Please try again.",
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [propertyId]);

  useEffect(() => {
    loadProperty();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadProperty]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setFieldErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setError("");
  };

  const validateForm = () => {
    const errors = {};
    const unitNumber = formData.unitNumber.trim();

    if (!unitNumber) {
      errors.unitNumber = "Unit number is required.";
    } else if (unitNumber.length > 50) {
      errors.unitNumber = "Unit number cannot exceed 50 characters.";
    } else if (!/^[A-Za-z0-9][A-Za-z0-9\-\/ ]*$/.test(unitNumber)) {
      errors.unitNumber = "Unit number contains invalid characters.";
    }

    NUMERIC_FIELDS.forEach((field) => {
      const rawValue = formData[field];

      if (rawValue === "") {
        if (field === "area") {
          errors.area = "Area is required.";
        }

        if (field === "monthlyRent") {
          errors.monthlyRent = "Monthly rent is required.";
        }

        return;
      }

      const value = Number(rawValue);

      if (!Number.isFinite(value)) {
        errors[field] = `Please enter a valid ${FIELD_LABELS[field].toLowerCase()}.`;
        return;
      }

      if (value < 0) {
        errors[field] = `${FIELD_LABELS[field]} cannot be negative.`;
        return;
      }

      if (INTEGER_FIELDS.includes(field) && !Number.isInteger(value)) {
        errors[field] = `${FIELD_LABELS[field]} must be a whole number.`;
        return;
      }

      if (["area", "monthlyRent"].includes(field) && value <= 0) {
        errors[field] = `${FIELD_LABELS[field]} must be greater than 0.`;
      }
    });

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (savingRef.current || !property) return;

    setError("");

    if (!validateForm()) return;

    const payload = {
      unitNumber: formData.unitNumber.trim(),
      floorNumber:
        formData.floorNumber === "" ? null : Number(formData.floorNumber),
      bedrooms: formData.bedrooms === "" ? null : Number(formData.bedrooms),
      bathrooms: formData.bathrooms === "" ? null : Number(formData.bathrooms),
      area: Number(formData.area),
      monthlyRent: Number(formData.monthlyRent),
      securityDeposit:
        formData.securityDeposit === "" ? 0 : Number(formData.securityDeposit),
      maintenanceCharge:
        formData.maintenanceCharge === ""
          ? 0
          : Number(formData.maintenanceCharge),
      parkingAvailable: formData.parkingAvailable,
      balconyAvailable: formData.balconyAvailable,
    };

    savingRef.current = true;
    setSaving(true);

    try {
      await createUnit(propertyId, payload);

      navigate(unitsPath, {
        replace: true,
        state: {
          success: "Unit created successfully.",
        },
      });
    } catch (err) {
      console.error("Failed to create unit:", err);

      const responseData = err?.response?.data;
      const backendErrors = responseData?.errors;

      if (backendErrors && typeof backendErrors === "object") {
        setFieldErrors(backendErrors);
      }

      setError(
        responseData?.message ||
          err?.message ||
          "Unable to create unit. Please try again.",
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (!saving) {
      navigate(unitsPath);
    }
  };

  if (loading) {
    return (
      <main className="create-unit-page" aria-busy="true">
        <div className="create-unit-loading">
          <Loader2 size={22} className="create-unit-spinner" />
          <span>Loading property...</span>
        </div>
      </main>
    );
  }

  if (!property) {
    return (
      <main className="create-unit-page">
        <section className="create-unit-error" role="alert">
          <div className="create-unit-error-icon">
            <AlertCircle size={23} />
          </div>

          <h2>Unable to load property</h2>
          <p>{error || "The requested property could not be found."}</p>

          <div className="create-unit-error-actions">
            <button
              type="button"
              className="create-unit-secondary-button"
              onClick={handleBack}
            >
              <ArrowLeft size={16} />
              Back to Units
            </button>

            <button
              type="button"
              className="create-unit-primary-button"
              onClick={loadProperty}
            >
              <Loader2 size={16} />
              Try Again
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="create-unit-page">
      <header className="create-unit-header">
        <button
          type="button"
          className="create-unit-back-button"
          onClick={handleBack}
          disabled={saving}
        >
          <ArrowLeft size={17} />
          Back to Units
        </button>

        <div className="create-unit-title-row">
          <div className="create-unit-title-icon">
            <Building2 size={21} />
          </div>

          <div className="create-unit-title-content">
            <h1>Add Unit</h1>
            <p>
              Add a new unit to{" "}
              <strong>{property.propertyName || "this property"}</strong>
            </p>
          </div>
        </div>
      </header>

      <form
        className="create-unit-form"
        onSubmit={handleSubmit}
        noValidate
      >
        {error && (
          <div className="create-unit-alert" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <section className="create-unit-section">
          <div className="create-unit-section-header">
            <h2>Basic Information</h2>
            <p>Enter the unit identification and location details.</p>
          </div>

          <div className="create-unit-grid">
            <div className="create-unit-field">
              <label htmlFor="unitNumber">
                Unit Number <span className="required-mark">*</span>
              </label>
              <input
                id="unitNumber"
                name="unitNumber"
                type="text"
                value={formData.unitNumber}
                onChange={handleChange}
                placeholder="e.g. 201, A-101"
                maxLength={50}
                autoComplete="off"
                aria-invalid={Boolean(fieldErrors.unitNumber)}
                aria-describedby={
                  fieldErrors.unitNumber ? "unitNumber-error" : undefined
                }
                required
                disabled={saving}
              />
              {fieldErrors.unitNumber && (
                <small id="unitNumber-error" className="field-error">
                  {fieldErrors.unitNumber}
                </small>
              )}
            </div>

            <div className="create-unit-field">
              <label htmlFor="floorNumber">Floor Number</label>
              <input
                id="floorNumber"
                name="floorNumber"
                type="number"
                min="0"
                step="1"
                value={formData.floorNumber}
                onChange={handleChange}
                placeholder="e.g. 2"
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.floorNumber)}
              />
              {fieldErrors.floorNumber && (
                <small className="field-error">
                  {fieldErrors.floorNumber}
                </small>
              )}
            </div>
          </div>
        </section>

        <section className="create-unit-section">
          <div className="create-unit-section-header">
            <h2>Unit Details</h2>
            <p>Specify the size and room configuration of the unit.</p>
          </div>

          <div className="create-unit-grid">
            <div className="create-unit-field">
              <label htmlFor="bedrooms">Bedrooms</label>
              <input
                id="bedrooms"
                name="bedrooms"
                type="number"
                min="0"
                step="1"
                value={formData.bedrooms}
                onChange={handleChange}
                placeholder="e.g. 2"
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.bedrooms)}
              />
              {fieldErrors.bedrooms && (
                <small className="field-error">{fieldErrors.bedrooms}</small>
              )}
            </div>

            <div className="create-unit-field">
              <label htmlFor="bathrooms">Bathrooms</label>
              <input
                id="bathrooms"
                name="bathrooms"
                type="number"
                min="0"
                step="1"
                value={formData.bathrooms}
                onChange={handleChange}
                placeholder="e.g. 2"
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.bathrooms)}
              />
              {fieldErrors.bathrooms && (
                <small className="field-error">{fieldErrors.bathrooms}</small>
              )}
            </div>

            <div className="create-unit-field">
              <label htmlFor="area">
                Area (sq. ft.) <span className="required-mark">*</span>
              </label>
              <input
                id="area"
                name="area"
                type="number"
                min="0.01"
                step="0.01"
                value={formData.area}
                onChange={handleChange}
                placeholder="e.g. 1050"
                required
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.area)}
              />
              {fieldErrors.area && (
                <small className="field-error">{fieldErrors.area}</small>
              )}
            </div>
          </div>
        </section>

        <section className="create-unit-section">
          <div className="create-unit-section-header">
            <h2>Financial Details</h2>
            <p>Configure the rent and charges for this unit.</p>
          </div>

          <div className="create-unit-grid">
            <div className="create-unit-field">
              <label htmlFor="monthlyRent">
                Monthly Rent <span className="required-mark">*</span>
              </label>
              <div className="input-with-prefix">
                <span aria-hidden="true">₹</span>
                <input
                  id="monthlyRent"
                  name="monthlyRent"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={formData.monthlyRent}
                  onChange={handleChange}
                  placeholder="18000"
                  required
                  disabled={saving}
                  aria-invalid={Boolean(fieldErrors.monthlyRent)}
                />
              </div>
              {fieldErrors.monthlyRent && (
                <small className="field-error">
                  {fieldErrors.monthlyRent}
                </small>
              )}
            </div>

            <div className="create-unit-field">
              <label htmlFor="securityDeposit">Security Deposit</label>
              <div className="input-with-prefix">
                <span aria-hidden="true">₹</span>
                <input
                  id="securityDeposit"
                  name="securityDeposit"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.securityDeposit}
                  onChange={handleChange}
                  placeholder="50000"
                  disabled={saving}
                  aria-invalid={Boolean(fieldErrors.securityDeposit)}
                />
              </div>
              {fieldErrors.securityDeposit && (
                <small className="field-error">
                  {fieldErrors.securityDeposit}
                </small>
              )}
            </div>

            <div className="create-unit-field">
              <label htmlFor="maintenanceCharge">Maintenance Charge</label>
              <div className="input-with-prefix">
                <span aria-hidden="true">₹</span>
                <input
                  id="maintenanceCharge"
                  name="maintenanceCharge"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.maintenanceCharge}
                  onChange={handleChange}
                  placeholder="2000"
                  disabled={saving}
                  aria-invalid={Boolean(fieldErrors.maintenanceCharge)}
                />
              </div>
              {fieldErrors.maintenanceCharge && (
                <small className="field-error">
                  {fieldErrors.maintenanceCharge}
                </small>
              )}
            </div>
          </div>
        </section>

        <section className="create-unit-section">
          <div className="create-unit-section-header">
            <h2>Features</h2>
            <p>Select the facilities available in this unit.</p>
          </div>

          <div className="create-unit-features">
            <label className="feature-checkbox">
              <input
                type="checkbox"
                name="parkingAvailable"
                checked={formData.parkingAvailable}
                onChange={handleChange}
                disabled={saving}
              />
              <span className="custom-checkbox" aria-hidden="true">
                ✓
              </span>
              <span>Parking Available</span>
            </label>

            <label className="feature-checkbox">
              <input
                type="checkbox"
                name="balconyAvailable"
                checked={formData.balconyAvailable}
                onChange={handleChange}
                disabled={saving}
              />
              <span className="custom-checkbox" aria-hidden="true">
                ✓
              </span>
              <span>Balcony Available</span>
            </label>
          </div>
        </section>

        <footer className="create-unit-form-footer">
          <button
            type="button"
            className="create-unit-secondary-button"
            onClick={handleBack}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="create-unit-primary-button"
            disabled={saving}
          >
            {saving ? (
              <>
                <Loader2 size={17} className="create-unit-spinner" />
                Creating...
              </>
            ) : (
              <>
                <Save size={17} />
                Create Unit
              </>
            )}
          </button>
        </footer>
      </form>
    </main>
  );
};

export default CreateUnit;
