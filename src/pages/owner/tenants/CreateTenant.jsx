
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  UserPlus,
  User,
  Contact,
  BriefcaseBusiness,
  Building2,
  MapPin,
  IdCard,
  LockKeyhole,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Save,
  X,
} from "lucide-react";

import { createTenant } from "../../../services/tenantService";
import { getUnitsByProperty } from "../../../services/unitService";
import api from "../../../services/api";
import "./CreateTenant.css";

const INITIAL_FORM_DATA = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  phone: "",
  gender: "",
  occupation: "",
  companyName: "",
  emergencyContact: "",
  aadhaarNumber: "",
  permanentAddress: "",
  propertyId: "",
  unitId: "",
  moveInDate: "",
};

const getListFromResponse = (response) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.content)) return data.data.content;

  return [];
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

const FormField = ({
  id,
  label,
  required = false,
  hint,
  children,
  className = "",
}) => (
  <div className={`tenant-form-group ${className}`}>
    <label htmlFor={id}>
      {label}
      {required && <span className="required-mark"> *</span>}
    </label>

    {children}

    {hint && <small className="tenant-field-hint">{hint}</small>}
  </div>
);

const CreateTenant = () => {
  const navigate = useNavigate();

  const unitRequestRef = useRef(0);
  const submittingRef = useRef(false);

  const [properties, setProperties] = useState([]);
  const [units, setUnits] = useState([]);

  const [loadingProperties, setLoadingProperties] = useState(true);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);

  const loadProperties = useCallback(async () => {
    try {
      setLoadingProperties(true);
      setError("");

      const response = await api.get("/properties?page=0&size=100");
      const propertyList = getListFromResponse(response);

      // Preserve the existing rule: only AVAILABLE properties can be assigned.
      setProperties(
        propertyList.filter(
          (property) => property.status === "AVAILABLE",
        ),
      );
    } catch (err) {
      console.error("Failed to load properties:", err);
      setError(
        getErrorMessage(err, "Failed to load properties. Please try again."),
      );
    } finally {
      setLoadingProperties(false);
    }
  }, []);

  useEffect(() => {
    loadProperties();

    return () => {
      // Invalidate any pending unit request when the page unmounts.
      unitRequestRef.current += 1;
    };
  }, [loadProperties]);

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }, []);

  const handlePropertyChange = useCallback(async (event) => {
    const propertyId = event.target.value;
    const requestId = ++unitRequestRef.current;

    setFormData((previous) => ({
      ...previous,
      propertyId,
      unitId: "",
    }));

    setUnits([]);
    setError("");
    setSuccess("");

    if (!propertyId) {
      setLoadingUnits(false);
      return;
    }

    try {
      setLoadingUnits(true);

      const response = await getUnitsByProperty(propertyId);

      // Ignore an older response if the user selected another property.
      if (requestId !== unitRequestRef.current) return;

      const unitList = getListFromResponse(response);

      // Preserve the existing rule: only AVAILABLE units can be assigned.
      const availableUnits = unitList.filter(
        (unit) => unit.status === "AVAILABLE",
      );

      setUnits(availableUnits);

      if (availableUnits.length === 0) {
        setError("No available units were found for this property.");
      }
    } catch (err) {
      if (requestId !== unitRequestRef.current) return;

      console.error("Failed to load units:", err);
      setUnits([]);

      setError(
        getErrorMessage(
          err,
          "Failed to load units for the selected property.",
        ),
      );
    } finally {
      if (requestId === unitRequestRef.current) {
        setLoadingUnits(false);
      }
    }
  }, []);

  const validateForm = useCallback(() => {
    const {
      firstName,
      lastName,
      email,
      password,
      phone,
      emergencyContact,
      propertyId,
      unitId,
      moveInDate,
      aadhaarNumber,
    } = formData;

    if (!firstName.trim()) return "First name is required.";
    if (!lastName.trim()) return "Last name is required.";
    if (!email.trim()) return "Email is required.";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "Please enter a valid email address.";
    }

    if (!password) return "Password is required.";
    if (!phone.trim()) return "Phone number is required.";
    if (!emergencyContact.trim()) return "Emergency contact is required.";

    if (!/^[0-9]{10}$/.test(emergencyContact.trim())) {
      return "Emergency contact must contain exactly 10 digits.";
    }

    if (!propertyId) return "Please select a property.";
    if (!unitId) return "Please select an available unit.";
    if (!moveInDate) return "Move-in date is required.";

    if (
      aadhaarNumber.trim() &&
      !/^[0-9]{12}$/.test(aadhaarNumber.trim())
    ) {
      return "Aadhaar number must contain exactly 12 digits.";
    }

    return "";
  }, [formData]);

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();

      if (submittingRef.current) return;

      const validationError = validateForm();

      if (validationError) {
        setError(validationError);
        setSuccess("");
        return;
      }

      submittingRef.current = true;

      try {
        setSubmitting(true);
        setError("");
        setSuccess("");

        const payload = {
          ...formData,
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          emergencyContact: formData.emergencyContact.trim(),
          aadhaarNumber: formData.aadhaarNumber.trim(),
          propertyId: Number(formData.propertyId),
          unitId: Number(formData.unitId),
        };

        await createTenant(payload);

        setSuccess("Tenant created successfully.");

        navigate("/tenants", {
          replace: true,
          state: { successMessage: "Tenant created successfully." },
        });
      } catch (err) {
        console.error("Failed to create tenant:", err);

        setError(
          getErrorMessage(err, "Failed to create tenant. Please try again."),
        );
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [formData, navigate, validateForm],
  );

  const handleCancel = useCallback(() => {
    if (!submitting) {
      navigate("/tenants");
    }
  }, [navigate, submitting]);

  const selectedProperty = properties.find(
    (property) => String(property.id) === String(formData.propertyId),
  );

  const selectedUnit = units.find(
    (unit) => String(unit.id) === String(formData.unitId),
  );

  const canSubmit =
    !submitting &&
    !loadingProperties &&
    !loadingUnits &&
    properties.length > 0 &&
    units.length > 0;

  return (
    <div className="create-tenant-page">
      <div className="create-tenant-container">
        <header className="create-tenant-header">
          <button
            type="button"
            className="tenant-back-btn"
            onClick={handleCancel}
            disabled={submitting}
          >
            <ArrowLeft size={17} />
            <span>Back to Tenants</span>
          </button>

          <div className="create-tenant-title-row">
            <div className="create-tenant-title-icon">
              <UserPlus size={24} />
            </div>

            <div className="create-tenant-title-content">
              <span className="create-tenant-eyebrow">
                TENANT MANAGEMENT
              </span>
              <h1>Add New Tenant</h1>
              <p>
                Create a tenant profile and assign a property and available
                unit.
              </p>
            </div>
          </div>
        </header>

        {error && (
          <div className="tenant-form-message tenant-form-error" role="alert">
            <AlertCircle size={19} />
            <span>{error}</span>

            <button
              type="button"
              className="tenant-message-close"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div
            className="tenant-form-message tenant-form-success"
            role="status"
          >
            <CheckCircle2 size={19} />
            <span>{success}</span>
          </div>
        )}

        <form className="create-tenant-form" onSubmit={handleSubmit}>
          <div className="create-tenant-layout">
            <div className="create-tenant-main">
              <section className="tenant-form-section">
                <div className="tenant-section-heading">
                  <div className="tenant-section-icon">
                    <User size={19} />
                  </div>
                  <div>
                    <h2>Personal Information</h2>
                    <p>Basic information about the tenant.</p>
                  </div>
                </div>

                <div className="tenant-form-grid">
                  <FormField id="firstName" label="First Name" required>
                    <input
                      id="firstName"
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="Enter first name"
                      autoComplete="given-name"
                      maxLength={100}
                      required
                    />
                  </FormField>

                  <FormField id="lastName" label="Last Name" required>
                    <input
                      id="lastName"
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="Enter last name"
                      autoComplete="family-name"
                      maxLength={100}
                      required
                    />
                  </FormField>

                  <FormField id="gender" label="Gender">
                    <select
                      id="gender"
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                    >
                      <option value="">Select gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </FormField>
                </div>
              </section>

              <section className="tenant-form-section">
                <div className="tenant-section-heading">
                  <div className="tenant-section-icon">
                    <Contact size={19} />
                  </div>
                  <div>
                    <h2>Contact Information</h2>
                    <p>Contact details and account credentials.</p>
                  </div>
                </div>

                <div className="tenant-form-grid">
                  <FormField id="email" label="Email Address" required>
                    <input
                      id="email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="tenant@example.com"
                      autoComplete="email"
                      maxLength={150}
                      required
                    />
                  </FormField>

                  <FormField
                    id="password"
                    label="Temporary Password"
                    required
                    hint="Share the login credentials securely with the tenant."
                  >
                    <input
                      id="password"
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Enter temporary password"
                      autoComplete="new-password"
                      required
                    />
                  </FormField>

                  <FormField id="phone" label="Phone Number" required>
                    <input
                      id="phone"
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="Enter phone number"
                      autoComplete="tel"
                      maxLength={15}
                      required
                    />
                  </FormField>

                  <FormField
                    id="emergencyContact"
                    label="Emergency Contact"
                    required
                    hint="Enter a 10-digit contact number."
                  >
                    <input
                      id="emergencyContact"
                      type="tel"
                      name="emergencyContact"
                      value={formData.emergencyContact}
                      onChange={handleChange}
                      placeholder="10-digit contact number"
                      maxLength={10}
                      inputMode="numeric"
                      pattern="[0-9]{10}"
                      required
                    />
                  </FormField>
                </div>
              </section>

              <section className="tenant-form-section">
                <div className="tenant-section-heading">
                  <div className="tenant-section-icon">
                    <BriefcaseBusiness size={19} />
                  </div>
                  <div>
                    <h2>Employment & Identification</h2>
                    <p>Optional employment and identity information.</p>
                  </div>
                </div>

                <div className="tenant-form-grid">
                  <FormField id="occupation" label="Occupation">
                    <input
                      id="occupation"
                      type="text"
                      name="occupation"
                      value={formData.occupation}
                      onChange={handleChange}
                      placeholder="e.g. Software Engineer"
                      maxLength={100}
                    />
                  </FormField>

                  <FormField id="companyName" label="Company Name">
                    <input
                      id="companyName"
                      type="text"
                      name="companyName"
                      value={formData.companyName}
                      onChange={handleChange}
                      placeholder="Enter company name"
                      maxLength={150}
                    />
                  </FormField>

                  <FormField
                    id="aadhaarNumber"
                    label="Aadhaar Number"
                    hint="Optional. Enter 12 digits if provided."
                  >
                    <input
                      id="aadhaarNumber"
                      type="text"
                      name="aadhaarNumber"
                      value={formData.aadhaarNumber}
                      onChange={handleChange}
                      placeholder="12-digit Aadhaar number"
                      maxLength={12}
                      inputMode="numeric"
                      autoComplete="off"
                    />
                  </FormField>
                </div>
              </section>

              <section className="tenant-form-section tenant-assignment-section">
                <div className="tenant-section-heading">
                  <div className="tenant-section-icon">
                    <Building2 size={19} />
                  </div>
                  <div>
                    <h2>Property Assignment</h2>
                    <p>
                      Select the property and available unit for this tenant.
                    </p>
                  </div>
                </div>

                <div className="tenant-form-grid">
                  <FormField id="propertyId" label="Property" required>
                    <select
                      id="propertyId"
                      name="propertyId"
                      value={formData.propertyId}
                      onChange={handlePropertyChange}
                      disabled={loadingProperties || submitting}
                      required
                    >
                      <option value="">
                        {loadingProperties
                          ? "Loading properties..."
                          : properties.length === 0
                            ? "No available properties"
                            : "Select property"}
                      </option>

                      {properties.map((property) => (
                        <option key={property.id} value={property.id}>
                          {property.propertyName ||
                            property.name ||
                            `Property #${property.id}`}
                        </option>
                      ))}
                    </select>

                    {loadingProperties && (
                      <small className="tenant-field-hint tenant-loading-hint">
                        <Loader2 size={13} className="tenant-spinner" />
                        Loading your properties...
                      </small>
                    )}
                  </FormField>

                  <FormField id="unitId" label="Available Unit" required>
                    <select
                      id="unitId"
                      name="unitId"
                      value={formData.unitId}
                      onChange={handleChange}
                      disabled={
                        !formData.propertyId ||
                        loadingUnits ||
                        units.length === 0 ||
                        submitting
                      }
                      required
                    >
                      <option value="">
                        {!formData.propertyId
                          ? "Select a property first"
                          : loadingUnits
                            ? "Loading units..."
                            : units.length === 0
                              ? "No available units"
                              : "Select available unit"}
                      </option>

                      {units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.unitNumber
                            ? `Unit ${unit.unitNumber}`
                            : `Unit #${unit.id}`}
                        </option>
                      ))}
                    </select>

                    {loadingUnits && (
                      <small className="tenant-field-hint tenant-loading-hint">
                        <Loader2 size={13} className="tenant-spinner" />
                        Fetching available units...
                      </small>
                    )}
                  </FormField>

                  <FormField id="moveInDate" label="Move-in Date" required>
                    <input
                      id="moveInDate"
                      type="date"
                      name="moveInDate"
                      value={formData.moveInDate}
                      onChange={handleChange}
                      required
                    />
                  </FormField>
                </div>

                {selectedProperty && selectedUnit && (
                  <div className="tenant-assignment-summary">
                    <div className="tenant-assignment-summary-icon">
                      <CheckCircle2 size={19} />
                    </div>
                    <div>
                      <strong>Assignment selected</strong>
                      <span>
                        {selectedProperty.propertyName ||
                          selectedProperty.name ||
                          "Property"}{" "}
                        ·{" "}
                        {selectedUnit.unitNumber
                          ? `Unit ${selectedUnit.unitNumber}`
                          : `Unit #${selectedUnit.id}`}
                      </span>
                    </div>
                  </div>
                )}
              </section>

              <section className="tenant-form-section">
                <div className="tenant-section-heading">
                  <div className="tenant-section-icon">
                    <MapPin size={19} />
                  </div>
                  <div>
                    <h2>Permanent Address</h2>
                    <p>Optional residential address of the tenant.</p>
                  </div>
                </div>

                <FormField id="permanentAddress" label="Address">
                  <textarea
                    id="permanentAddress"
                    name="permanentAddress"
                    value={formData.permanentAddress}
                    onChange={handleChange}
                    placeholder="Enter house number, street, area, city and postal code..."
                    rows={4}
                    maxLength={1000}
                  />
                </FormField>
              </section>
            </div>

            <aside className="create-tenant-sidebar">
              <div className="tenant-sidebar-card">
                <div className="tenant-sidebar-icon">
                  <IdCard size={21} />
                </div>

                <h3>Tenant Registration</h3>
                <p>
                  Complete the required information to create a tenant
                  account and assign an available unit.
                </p>

                <div className="tenant-sidebar-divider" />

                <div className="tenant-sidebar-point">
                  <CheckCircle2 size={16} />
                  <span>Personal and contact details</span>
                </div>

                <div className="tenant-sidebar-point">
                  <CheckCircle2 size={16} />
                  <span>Property and unit assignment</span>
                </div>

                <div className="tenant-sidebar-point">
                  <CheckCircle2 size={16} />
                  <span>Move-in date information</span>
                </div>
              </div>

              <div className="tenant-sidebar-note">
                <LockKeyhole size={17} />
                <div>
                  <strong>Keep information secure</strong>
                  <p>
                    Handle tenant credentials and identity details
                    responsibly.
                  </p>
                </div>
              </div>
            </aside>
          </div>

          <div className="tenant-form-actions">
            <div className="tenant-form-action-note">
              <span className="required-mark">*</span>
              Required fields
            </div>

            <div className="tenant-form-action-buttons">
              <button
                type="button"
                className="tenant-cancel-btn"
                onClick={handleCancel}
                disabled={submitting}
              >
                <X size={16} />
                Cancel
              </button>

              <button
                type="submit"
                className="tenant-submit-btn"
                disabled={!canSubmit}
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="tenant-spinner" />
                    Creating Tenant...
                  </>
                ) : (
                  <>
                    <Save size={17} />
                    Create Tenant
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTenant;
