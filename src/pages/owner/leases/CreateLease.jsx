
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useNavigate } from "react-router-dom";
import {
    AlertCircle,
    ArrowLeft,
    Building2,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    FileText,
    IndianRupee,
    LoaderCircle,
    ShieldCheck,
    UserRound,
} from "lucide-react";

import { createLease } from "../../../services/leaseService";
import { getProperties } from "../../../services/propertyService";
import { getTenants } from "../../../services/tenantService";
import { getUnitsByProperty } from "../../../services/unitService";

import "./CreateLease.css";

const extractList = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.content)) return response.content;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.data?.content)) return response.data.content;
    if (Array.isArray(response?.data?.data)) return response.data.data;
    if (Array.isArray(response?.data?.data?.content)) {
        return response.data.data.content;
    }

    return [];
};

const getErrorMessage = (error, fallback) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback;

const getPropertyId = (tenant) =>
    tenant?.propertyId ??
    tenant?.property?.id ??
    tenant?.unit?.propertyId ??
    tenant?.unit?.property?.id;

const getUnitId = (tenant) =>
    tenant?.unitId ??
    tenant?.unit?.id;

const getPropertyName = (property) =>
    property?.propertyName ||
    property?.name ||
    `Property #${property?.id}`;

const getTenantName = (tenant) =>
    [tenant?.firstName, tenant?.lastName]
        .filter(Boolean)
        .join(" ") ||
    tenant?.name ||
    `Tenant #${tenant?.id}`;

const formatCurrency = (value) => {
    const amount = Number(value);

    if (!Number.isFinite(amount)) return "—";

    return `₹${amount.toLocaleString("en-IN", {
        maximumFractionDigits: 2,
    })}`;
};

const CreateLease = () => {
    const navigate = useNavigate();

    const unitRequestRef = useRef(0);
    const submittingRef = useRef(false);

    const [properties, setProperties] = useState([]);
    const [units, setUnits] = useState([]);
    const [tenants, setTenants] = useState([]);

    const [formData, setFormData] = useState({
        propertyId: "",
        unitId: "",
        tenantId: "",
        monthlyRent: "",
        securityDeposit: "",
        startDate: "",
        endDate: "",
    });

    const [loading, setLoading] = useState(true);
    const [loadingUnits, setLoadingUnits] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [validationErrors, setValidationErrors] = useState({});

    useEffect(() => {
        let isMounted = true;

        const loadFormData = async () => {
            try {
                setLoading(true);
                setError("");

                const [propertyResponse, tenantResponse] = await Promise.all([
                    getProperties({ page: 0, size: 100 }),
                    getTenants(),
                ]);

                if (!isMounted) return;

                setProperties(extractList(propertyResponse));
                setTenants(extractList(tenantResponse));
            } catch (err) {
                if (!isMounted) return;

                setError(
                    getErrorMessage(
                        err,
                        "Failed to load properties and tenants."
                    )
                );
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        loadFormData();

        return () => {
            isMounted = false;
            unitRequestRef.current += 1;
        };
    }, []);

    const selectedProperty = useMemo(
        () =>
            properties.find(
                (property) =>
                    String(property.id) === String(formData.propertyId)
            ),
        [properties, formData.propertyId]
    );

    const selectedUnit = useMemo(
        () =>
            units.find(
                (unit) => String(unit.id) === String(formData.unitId)
            ),
        [units, formData.unitId]
    );

    const availableTenants = useMemo(() => {
        if (!formData.propertyId || !formData.unitId) return [];

        return tenants.filter((tenant) => {
            const tenantPropertyId = getPropertyId(tenant);
            const tenantUnitId = getUnitId(tenant);

            return (
                tenant.status === "ACTIVE" &&
                String(tenantPropertyId) === String(formData.propertyId) &&
                String(tenantUnitId) === String(formData.unitId)
            );
        });
    }, [tenants, formData.propertyId, formData.unitId]);

    const handlePropertyChange = useCallback(async (event) => {
        const propertyId = event.target.value;
        const requestId = ++unitRequestRef.current;

        setError("");
        setValidationErrors({});
        setUnits([]);
        setLoadingUnits(false);

        setFormData((previous) => ({
            ...previous,
            propertyId,
            unitId: "",
            tenantId: "",
            monthlyRent: "",
            securityDeposit: "",
        }));

        if (!propertyId) return;

        try {
            setLoadingUnits(true);

            const response = await getUnitsByProperty(propertyId);

            if (requestId !== unitRequestRef.current) return;

            const unitList = extractList(response);

            // Unit availability is checked at the unit level.
            setUnits(
                unitList.filter((unit) => unit.status === "AVAILABLE")
            );
        } catch (err) {
            if (requestId !== unitRequestRef.current) return;

            setError(
                getErrorMessage(
                    err,
                    "Could not load units for this property."
                )
            );
        } finally {
            if (requestId === unitRequestRef.current) {
                setLoadingUnits(false);
            }
        }
    }, []);

    const handleUnitChange = useCallback((event) => {
        const unitId = event.target.value;

        const unit = units.find(
            (item) => String(item.id) === String(unitId)
        );

        setFormData((previous) => ({
            ...previous,
            unitId,
            tenantId: "",
            monthlyRent: unit?.monthlyRent ?? "",
            securityDeposit: unit?.securityDeposit ?? "",
        }));

        setValidationErrors((previous) => ({
            ...previous,
            unitId: "",
            tenantId: "",
            monthlyRent: "",
            securityDeposit: "",
        }));

        setError("");
    }, [units]);

    const handleChange = useCallback((event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setValidationErrors((previous) => ({
            ...previous,
            [name]: "",
        }));

        setError("");
    }, []);

    const validateForm = useCallback(() => {
        const errors = {};

        if (!formData.propertyId) {
            errors.propertyId = "Please select a property.";
        }

        if (!formData.unitId) {
            errors.unitId = "Please select an available unit.";
        }

        if (!formData.tenantId) {
            errors.tenantId =
                "Please select an active tenant assigned to this unit.";
        }

        const monthlyRent = Number(formData.monthlyRent);
        const securityDeposit = Number(formData.securityDeposit);

        if (
            formData.monthlyRent === "" ||
            !Number.isFinite(monthlyRent) ||
            monthlyRent <= 0
        ) {
            errors.monthlyRent =
                "The selected unit must have a valid monthly rent.";
        }

        if (
            formData.securityDeposit === "" ||
            !Number.isFinite(securityDeposit) ||
            securityDeposit < 0
        ) {
            errors.securityDeposit =
                "The selected unit must have a valid security deposit.";
        }

        if (!formData.startDate) {
            errors.startDate = "Start date is required.";
        }

        if (!formData.endDate) {
            errors.endDate = "End date is required.";
        }

        if (
            formData.startDate &&
            formData.endDate &&
            formData.endDate <= formData.startDate
        ) {
            errors.endDate = "End date must be after the start date.";
        }

        setValidationErrors(errors);

        return Object.keys(errors).length === 0;
    }, [formData]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submittingRef.current || loadingUnits) return;
        if (!validateForm()) return;

        // Ensure the selected tenant still belongs to the selected unit.
        const selectedTenant = availableTenants.find(
            (tenant) => String(tenant.id) === String(formData.tenantId)
        );

        if (!selectedTenant) {
            setValidationErrors((previous) => ({
                ...previous,
                tenantId: "Please select a valid tenant for this unit.",
            }));
            return;
        }

        // Prevent a stale or invalid unit selection from being submitted.
        if (!selectedUnit || selectedUnit.status !== "AVAILABLE") {
            setError(
                "The selected unit is no longer available. Please select another unit."
            );
            return;
        }

        try {
            submittingRef.current = true;
            setSubmitting(true);
            setError("");

            // Preserve the existing backend request contract.
            const requestData = {
                unitId: Number(formData.unitId),
                tenantId: Number(formData.tenantId),
                monthlyRent: Number(formData.monthlyRent),
                securityDeposit: Number(formData.securityDeposit),
                startDate: formData.startDate,
                endDate: formData.endDate,
            };

            await createLease(requestData);

            navigate("/leases", {
                replace: true,
                state: {
                    successMessage: "Lease created successfully.",
                },
            });
        } catch (err) {
            setError(
                getErrorMessage(err, "Failed to create lease.")
            );
        } finally {
            submittingRef.current = false;
            setSubmitting(false);
        }
    };

    const handleCancel = () => {
        if (submittingRef.current) return;
        navigate("/leases");
    };

    if (loading) {
        return (
            <div className="create-lease-page">
                <div className="create-lease-loading">
                    <LoaderCircle className="create-lease-loader-icon" size={30} />
                    <h2>Preparing your lease form</h2>
                    <p>Loading your properties and tenant records...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="create-lease-page">
            <div className="create-lease-container">
                <header className="create-lease-header">
                    <button
                        type="button"
                        className="back-btn"
                        onClick={handleCancel}
                        disabled={submitting}
                    >
                        <ArrowLeft size={17} />
                        Back to Leases
                    </button>

                    <div className="create-lease-title-row">
                        <div className="create-lease-title-icon">
                            <FileText size={23} />
                        </div>

                        <div>
                            <h1>Create Lease</h1>
                            <p>
                                Create a rental agreement for an available unit
                                and its assigned tenant.
                            </p>
                        </div>
                    </div>
                </header>

                {error && (
                    <div className="create-lease-error" role="alert">
                        <AlertCircle size={19} />
                        <span>{error}</span>
                    </div>
                )}

                {properties.length === 0 && (
                    <div className="create-lease-notice">
                        <AlertCircle size={18} />
                        <div>
                            <strong>No properties found</strong>
                            <p>
                                Add or get access to a property before creating a lease.
                            </p>
                        </div>
                    </div>
                )}

                <form
                    className="create-lease-form"
                    onSubmit={handleSubmit}
                    noValidate
                >
                    <section className="form-section">
                        <div className="section-heading">
                            <div className="section-heading-icon">
                                <Building2 size={19} />
                            </div>

                            <div>
                                <h2>Property and Tenant</h2>
                                <p>
                                    Choose the property, available unit, and
                                    tenant assigned to that unit.
                                </p>
                            </div>
                        </div>

                        <div className="form-grid">
                            <div className="form-group">
                                <label htmlFor="propertyId">
                                    Property <span>*</span>
                                </label>

                                <div className="select-wrapper">
                                    <select
                                        id="propertyId"
                                        name="propertyId"
                                        value={formData.propertyId}
                                        onChange={handlePropertyChange}
                                        disabled={
                                            submitting || properties.length === 0
                                        }
                                        aria-invalid={Boolean(
                                            validationErrors.propertyId
                                        )}
                                    >
                                        <option value="">Select property</option>

                                        {properties.map((property) => (
                                            <option
                                                key={property.id}
                                                value={property.id}
                                            >
                                                {getPropertyName(property)}
                                                {property.city
                                                    ? ` — ${property.city}`
                                                    : ""}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown size={16} />
                                </div>

                                {validationErrors.propertyId && (
                                    <small className="field-error">
                                        {validationErrors.propertyId}
                                    </small>
                                )}
                            </div>

                            <div className="form-group">
                                <label htmlFor="unitId">
                                    Available Unit <span>*</span>
                                </label>

                                <div className="select-wrapper">
                                    <select
                                        id="unitId"
                                        name="unitId"
                                        value={formData.unitId}
                                        onChange={handleUnitChange}
                                        disabled={
                                            !formData.propertyId ||
                                            loadingUnits ||
                                            submitting ||
                                            units.length === 0
                                        }
                                        aria-invalid={Boolean(
                                            validationErrors.unitId
                                        )}
                                    >
                                        <option value="">
                                            {loadingUnits
                                                ? "Loading available units..."
                                                : !formData.propertyId
                                                    ? "Select property first"
                                                    : units.length === 0
                                                        ? "No available units"
                                                        : "Select available unit"}
                                        </option>

                                        {units.map((unit) => (
                                            <option
                                                key={unit.id}
                                                value={unit.id}
                                            >
                                                Unit {unit.unitNumber ?? unit.id}
                                                {unit.floorNumber != null
                                                    ? ` — Floor ${unit.floorNumber}`
                                                    : ""}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown size={16} />
                                </div>

                                {loadingUnits && (
                                    <small className="field-helper">
                                        <LoaderCircle size={13} />
                                        Fetching available units...
                                    </small>
                                )}

                                {formData.propertyId &&
                                    !loadingUnits &&
                                    units.length === 0 && (
                                        <small className="field-warning">
                                            No available units were found for this property.
                                        </small>
                                    )}

                                {validationErrors.unitId && (
                                    <small className="field-error">
                                        {validationErrors.unitId}
                                    </small>
                                )}
                            </div>

                            <div className="form-group form-group-full">
                                <label htmlFor="tenantId">
                                    Tenant <span>*</span>
                                </label>

                                <div className="select-wrapper">
                                    <select
                                        id="tenantId"
                                        name="tenantId"
                                        value={formData.tenantId}
                                        onChange={handleChange}
                                        disabled={
                                            !formData.unitId ||
                                            submitting ||
                                            availableTenants.length === 0
                                        }
                                        aria-invalid={Boolean(
                                            validationErrors.tenantId
                                        )}
                                    >
                                        <option value="">
                                            {formData.unitId
                                                ? availableTenants.length > 0
                                                    ? "Select tenant"
                                                    : "No active tenant assigned"
                                                : "Select unit first"}
                                        </option>

                                        {availableTenants.map((tenant) => (
                                            <option
                                                key={tenant.id}
                                                value={tenant.id}
                                            >
                                                {getTenantName(tenant)}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown size={16} />
                                </div>

                                {formData.unitId &&
                                    availableTenants.length === 0 && (
                                        <small className="field-warning">
                                            No active tenant is assigned to this unit.
                                            Assign an active tenant before creating the lease.
                                        </small>
                                    )}

                                {validationErrors.tenantId && (
                                    <small className="field-error">
                                        {validationErrors.tenantId}
                                    </small>
                                )}
                            </div>
                        </div>

                        {selectedProperty && selectedUnit && (
                            <div className="selection-summary">
                                <div className="selection-summary-icon">
                                    <CheckCircle2 size={19} />
                                </div>

                                <div>
                                    <strong>Unit selected</strong>
                                    <p>
                                        {getPropertyName(selectedProperty)}
                                        {" · "}
                                        Unit {selectedUnit.unitNumber ?? selectedUnit.id}
                                    </p>
                                </div>
                            </div>
                        )}
                    </section>

                    <section className="form-section">
                        <div className="section-heading">
                            <div className="section-heading-icon financial-icon">
                                <IndianRupee size={19} />
                            </div>

                            <div>
                                <h2>Financial Details</h2>
                                <p>
                                    Rent and security deposit are taken from the
                                    selected unit's saved details.
                                </p>
                            </div>
                        </div>

                        <div className="financial-summary-grid">
                            <div className="financial-summary-card">
                                <div className="financial-card-heading">
                                    <span className="financial-card-icon rent-icon">
                                        <IndianRupee size={17} />
                                    </span>
                                    <span>Monthly Rent</span>
                                </div>

                                <strong>
                                    {selectedUnit
                                        ? formatCurrency(formData.monthlyRent)
                                        : "—"}
                                </strong>

                                <small>Recurring monthly amount</small>
                            </div>

                            <div className="financial-summary-card">
                                <div className="financial-card-heading">
                                    <span className="financial-card-icon deposit-icon">
                                        <ShieldCheck size={17} />
                                    </span>
                                    <span>Security Deposit</span>
                                </div>

                                <strong>
                                    {selectedUnit
                                        ? formatCurrency(formData.securityDeposit)
                                        : "—"}
                                </strong>

                                <small>One-time refundable deposit</small>
                            </div>
                        </div>

                        {validationErrors.monthlyRent && (
                            <small className="field-error financial-error">
                                {validationErrors.monthlyRent}
                            </small>
                        )}

                        {validationErrors.securityDeposit && (
                            <small className="field-error financial-error">
                                {validationErrors.securityDeposit}
                            </small>
                        )}

                        <div className="financial-note">
                            <ShieldCheck size={16} />
                            <span>
                                These amounts are read-only and are loaded from the
                                selected unit. Update the unit details if either
                                amount needs to change.
                            </span>
                        </div>
                    </section>

                    <section className="form-section">
                        <div className="section-heading">
                            <div className="section-heading-icon calendar-icon">
                                <CalendarDays size={19} />
                            </div>

                            <div>
                                <h2>Lease Period</h2>
                                <p>
                                    Set the agreement start date and end date.
                                </p>
                            </div>
                        </div>

                        <div className="form-grid">
                            <div className="form-group">
                                <label htmlFor="startDate">
                                    Start Date <span>*</span>
                                </label>

                                <input
                                    id="startDate"
                                    name="startDate"
                                    type="date"
                                    value={formData.startDate}
                                    onChange={handleChange}
                                    disabled={submitting}
                                    aria-invalid={Boolean(
                                        validationErrors.startDate
                                    )}
                                />

                                {validationErrors.startDate && (
                                    <small className="field-error">
                                        {validationErrors.startDate}
                                    </small>
                                )}
                            </div>

                            <div className="form-group">
                                <label htmlFor="endDate">
                                    End Date <span>*</span>
                                </label>

                                <input
                                    id="endDate"
                                    name="endDate"
                                    type="date"
                                    min={formData.startDate || undefined}
                                    value={formData.endDate}
                                    onChange={handleChange}
                                    disabled={submitting}
                                    aria-invalid={Boolean(
                                        validationErrors.endDate
                                    )}
                                />

                                {validationErrors.endDate && (
                                    <small className="field-error">
                                        {validationErrors.endDate}
                                    </small>
                                )}
                            </div>
                        </div>
                    </section>

                    <div className="create-lease-footer">
                        <div className="required-note">
                            <span>*</span> Required fields
                        </div>

                        <div className="form-actions">
                            <button
                                type="button"
                                className="cancel-lease-btn"
                                onClick={handleCancel}
                                disabled={submitting}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="save-lease-btn"
                                disabled={
                                    submitting ||
                                    loadingUnits ||
                                    properties.length === 0
                                }
                            >
                                {submitting ? (
                                    <>
                                        <LoaderCircle
                                            className="button-loader"
                                            size={17}
                                        />
                                        Creating Lease...
                                    </>
                                ) : (
                                    <>
                                        <FileText size={17} />
                                        Create Lease
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>

                <div className="create-lease-footer-note">
                    <UserRound size={15} />
                    <span>
                        The lease will be created for the selected active tenant
                        and available unit.
                    </span>
                </div>
            </div>
        </div>
    );
};

export default CreateLease;
