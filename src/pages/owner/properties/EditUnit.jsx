
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  Save,
} from "lucide-react";

import { getUnitById, updateUnit } from "../../../services/unitService";
import "./EditUnit.css";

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
  status: "AVAILABLE",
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

const EditUnit = () => {
  const { unitId } = useParams();
  const navigate = useNavigate();

  const [unit, setUnit] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const requestIdRef = useRef(0);
  const redirectTimerRef = useRef(null);

  const loadUnit = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!unitId || unitId === "undefined") {
      setUnit(null);
      setError("Invalid unit ID.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await getUnitById(unitId);

      if (requestId !== requestIdRef.current) return;

      const data = response?.data ?? response;

      if (!data || data.id === null || data.id === undefined) {
        throw new Error("Invalid unit response received from server.");
      }

      setUnit(data);
      setForm({
        unitNumber: data.unitNumber ?? "",
        floorNumber: data.floorNumber ?? "",
        bedrooms: data.bedrooms ?? "",
        bathrooms: data.bathrooms ?? "",
        area: data.area ?? "",
        monthlyRent: data.monthlyRent ?? "",
        securityDeposit: data.securityDeposit ?? "",
        maintenanceCharge: data.maintenanceCharge ?? "",
        parkingAvailable: data.parkingAvailable ?? false,
        balconyAvailable: data.balconyAvailable ?? false,
        status: data.status ?? "AVAILABLE",
      });
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      console.error("Failed to load unit:", err);
      setUnit(null);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load unit. Please try again.",
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [unitId]);

  useEffect(() => {
    loadUnit();

    return () => {
      requestIdRef.current += 1;

      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, [loadUnit]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setError("");
    setSuccess("");
  };

  const validateForm = () => {
    if (!form.unitNumber.trim()) {
      return "Unit number is required.";
    }

    for (const field of NUMERIC_FIELDS) {
      const value = form[field];

      if (value === "") continue;

      const number = Number(value);

      if (!Number.isFinite(number)) {
        return `Please enter a valid ${field.replace(/([A-Z])/g, " $1").toLowerCase()}.`;
      }

      if (number < 0) {
        return `${field.replace(/([A-Z])/g, " $1")} cannot be negative.`;
      }
    }

    if (form.monthlyRent === "" || Number(form.monthlyRent) <= 0) {
      return "Please enter a monthly rent greater than zero.";
    }

    if (form.securityDeposit === "") {
      return "Security deposit is required.";
    }

    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    const payload = {
      unitNumber: form.unitNumber.trim(),
      floorNumber: form.floorNumber === "" ? null : Number(form.floorNumber),
      bedrooms: form.bedrooms === "" ? null : Number(form.bedrooms),
      bathrooms: form.bathrooms === "" ? null : Number(form.bathrooms),
      area: form.area === "" ? null : Number(form.area),
      monthlyRent: Number(form.monthlyRent),
      securityDeposit: Number(form.securityDeposit),
      maintenanceCharge:
        form.maintenanceCharge === "" ? null : Number(form.maintenanceCharge),
      parkingAvailable: Boolean(form.parkingAvailable),
      balconyAvailable: Boolean(form.balconyAvailable),
      status: form.status,
    };

    try {
      setSaving(true);

      await updateUnit(unitId, payload);

      setSuccess("Unit updated successfully.");

      redirectTimerRef.current = setTimeout(() => {
        navigate(`/units/${unitId}`);
      }, 600);
    } catch (err) {
      console.error("Failed to update unit:", err);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to update unit. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (saving) return;

    if (unit?.propertyId) {
      navigate(`/properties/${unit.propertyId}/units`);
      return;
    }

    navigate(-1);
  };

  if (loading) {
    return (
      <main className="edit-unit-page" aria-busy="true">
        <div className="edit-unit-loading">
          <Loader2 size={20} className="edit-unit-spinner" />
          <span>Loading unit details...</span>
        </div>
      </main>
    );
  }

  if (!unit) {
    return (
      <main className="edit-unit-page">
        <section className="edit-unit-error-page" role="alert">
          <div className="edit-unit-error-icon">
            <AlertCircle size={23} />
          </div>

          <h2>Unable to load unit</h2>
          <p>{error || "The requested unit could not be found."}</p>

          <div className="edit-unit-error-actions">
            <button
              type="button"
              className="edit-unit-btn edit-unit-btn-secondary"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft size={16} />
              Go Back
            </button>

            <button
              type="button"
              className="edit-unit-btn edit-unit-btn-primary"
              onClick={loadUnit}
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
    <main className="edit-unit-page">
      <header className="edit-unit-header">
        <button
          type="button"
          className="edit-unit-back-button"
          onClick={handleBack}
          disabled={saving}
          aria-label="Back to units"
          title="Back to units"
        >
          <ArrowLeft size={19} />
        </button>

        <div className="edit-unit-header-content">
          <div className="edit-unit-title">
            <Building2 size={21} />
            <h1>Edit Unit</h1>
          </div>

          <p>
            Update details for Unit{" "}
            <strong>{unit.unitNumber || form.unitNumber}</strong>
          </p>
        </div>
      </header>

      <form
        className="edit-unit-form"
        onSubmit={handleSubmit}
        noValidate
      >
        {error && (
          <div className="edit-unit-alert error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="edit-unit-alert success" role="status">
            <CheckCircle2 size={18} />
            <span>{success}</span>
          </div>
        )}

        <section className="edit-unit-section">
          <div className="edit-unit-section-heading">
            <h2>Basic Information</h2>
            <p>Identify the individual unit.</p>
          </div>

          <div className="edit-unit-form-grid">
            <div className="edit-unit-field">
              <label htmlFor="unitNumber">
                Unit Number <span className="required-mark">*</span>
              </label>
              <input
                id="unitNumber"
                name="unitNumber"
                type="text"
                value={form.unitNumber}
                onChange={handleChange}
                placeholder="e.g. 201"
                maxLength={50}
                autoComplete="off"
                required
                disabled={saving}
              />
            </div>

            <div className="edit-unit-field">
              <label htmlFor="floorNumber">Floor Number</label>
              <input
                id="floorNumber"
                name="floorNumber"
                type="number"
                min="0"
                step="1"
                value={form.floorNumber}
                onChange={handleChange}
                placeholder="e.g. 2"
                disabled={saving}
              />
            </div>
          </div>
        </section>

        <section className="edit-unit-section">
          <div className="edit-unit-section-heading">
            <h2>Unit Specifications</h2>
            <p>Update the physical characteristics of the unit.</p>
          </div>

          <div className="edit-unit-form-grid">
            <div className="edit-unit-field">
              <label htmlFor="bedrooms">Bedrooms / BHK</label>
              <input
                id="bedrooms"
                name="bedrooms"
                type="number"
                min="0"
                step="1"
                value={form.bedrooms}
                onChange={handleChange}
                placeholder="e.g. 2"
                disabled={saving}
              />
            </div>

            <div className="edit-unit-field">
              <label htmlFor="bathrooms">Bathrooms</label>
              <input
                id="bathrooms"
                name="bathrooms"
                type="number"
                min="0"
                step="1"
                value={form.bathrooms}
                onChange={handleChange}
                placeholder="e.g. 2"
                disabled={saving}
              />
            </div>

            <div className="edit-unit-field">
              <label htmlFor="area">Area (sq.ft)</label>
              <input
                id="area"
                name="area"
                type="number"
                min="0"
                step="0.01"
                value={form.area}
                onChange={handleChange}
                placeholder="e.g. 1050"
                disabled={saving}
              />
            </div>
          </div>
        </section>

        <section className="edit-unit-section">
          <div className="edit-unit-section-heading">
            <h2>Financial Information</h2>
            <p>Configure rent and unit-related charges.</p>
          </div>

          <div className="edit-unit-form-grid">
            <div className="edit-unit-field">
              <label htmlFor="monthlyRent">
                Monthly Rent <span className="required-mark">*</span>
              </label>
              <input
                id="monthlyRent"
                name="monthlyRent"
                type="number"
                min="0.01"
                step="0.01"
                value={form.monthlyRent}
                onChange={handleChange}
                placeholder="e.g. 18000"
                required
                disabled={saving}
              />
            </div>

            <div className="edit-unit-field">
              <label htmlFor="securityDeposit">
                Security Deposit <span className="required-mark">*</span>
              </label>
              <input
                id="securityDeposit"
                name="securityDeposit"
                type="number"
                min="0"
                step="0.01"
                value={form.securityDeposit}
                onChange={handleChange}
                placeholder="e.g. 50000"
                required
                disabled={saving}
              />
            </div>

            <div className="edit-unit-field">
              <label htmlFor="maintenanceCharge">Maintenance Charge</label>
              <input
                id="maintenanceCharge"
                name="maintenanceCharge"
                type="number"
                min="0"
                step="0.01"
                value={form.maintenanceCharge}
                onChange={handleChange}
                placeholder="e.g. 2000"
                disabled={saving}
              />
            </div>
          </div>
        </section>

        <section className="edit-unit-section">
          <div className="edit-unit-section-heading">
            <h2>Features</h2>
            <p>Select the facilities available with this unit.</p>
          </div>

          <div className="edit-unit-checkbox-grid">
            <label className="edit-unit-checkbox-card">
              <input
                type="checkbox"
                name="parkingAvailable"
                checked={form.parkingAvailable}
                onChange={handleChange}
                disabled={saving}
              />
              <span>Parking Available</span>
            </label>

            <label className="edit-unit-checkbox-card">
              <input
                type="checkbox"
                name="balconyAvailable"
                checked={form.balconyAvailable}
                onChange={handleChange}
                disabled={saving}
              />
              <span>Balcony Available</span>
            </label>
          </div>
        </section>

        <section className="edit-unit-section">
          <div className="edit-unit-section-heading">
            <h2>Unit Status</h2>
            <p>Update the current operational status of the unit.</p>
          </div>

          <div className="edit-unit-field edit-unit-status-field">
            <label htmlFor="status">Status</label>
            <select
              id="status"
              name="status"
              value={form.status}
              onChange={handleChange}
              disabled={saving}
            >
              <option value="AVAILABLE">Available</option>
              <option value="OCCUPIED">Occupied</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </section>

        <div className="edit-unit-actions">
          <button
            type="button"
            className="edit-unit-btn edit-unit-btn-secondary"
            onClick={handleBack}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="edit-unit-btn edit-unit-btn-primary"
            disabled={saving}
          >
            {saving ? (
              <>
                <Loader2 size={17} className="edit-unit-spinner" />
                Saving...
              </>
            ) : (
              <>
                <Save size={17} />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </main>
  );
};

export default EditUnit;
