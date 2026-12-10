
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Layers3,
  Building2,
  Home,
  Users,
  UserRound,
  IndianRupee,
  CalendarDays,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import api from "../../../services/api";
import "./CreateSubscriptionPlan.css";

const INITIAL_FORM = {
  name: "",
  price: "",
  billingCycle: "MONTHLY",
  maxProperties: "3",
  maxUnits: "5",
  maxTenants: "2",
  maxUsers: "1",
};

const FREE_PLAN = {
  price: "0",
  maxProperties: "3",
  maxUnits: "5",
  maxTenants: "2",
  maxUsers: "1",
};

const FREE_PLAN_NAME = "FREE";

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Unable to create subscription plan. Please try again.";

function validateForm(form, isFreePlan) {
  const name = form.name.trim();

  if (!name) {
    return "Plan name is required.";
  }

  if (name.length > 50) {
    return "Plan name must not exceed 50 characters.";
  }

  if (form.price.trim() === "") {
    return "Plan price is required.";
  }

  const price = Number(form.price);

  if (!Number.isFinite(price) || price < 0) {
    return "Enter a valid non-negative price.";
  }

  if (!["MONTHLY", "YEARLY"].includes(form.billingCycle)) {
    return "Please select a valid billing cycle.";
  }

  const limitFields = [
    ["maxProperties", "Properties"],
    ["maxUnits", "Units"],
    ["maxTenants", "Tenants"],
    ["maxUsers", "Staff / users"],
  ];

  for (const [field, label] of limitFields) {
    const value = form[field];

    if (
      String(value).trim() === "" ||
      !/^\d+$/.test(String(value)) ||
      Number(value) < 1
    ) {
      return `${label} limit must be a positive whole number.`;
    }
  }

  if (isFreePlan) {
    const matchesFixedLimits =
      price === 0 &&
      form.maxProperties === FREE_PLAN.maxProperties &&
      form.maxUnits === FREE_PLAN.maxUnits &&
      form.maxTenants === FREE_PLAN.maxTenants &&
      form.maxUsers === FREE_PLAN.maxUsers;

    if (!matchesFixedLimits) {
      return (
        "The FREE plan must have price ₹0, 3 properties, 5 units, " +
        "2 tenants, and 1 user."
      );
    }
  }

  return "";
}

function LimitField({
  id,
  name,
  label,
  value,
  onChange,
  disabled,
  icon: Icon,
}) {
  return (
    <label className="create-plan-field" htmlFor={id}>
      <span className="create-plan-label">
        {Icon && (
          <span className="create-plan-label-icon">
            <Icon size={15} />
          </span>
        )}
        {label}
        <span className="create-plan-required">*</span>
      </span>

      <input
        id={id}
        name={name}
        type="number"
        min="1"
        step="1"
        inputMode="numeric"
        value={value}
        onChange={onChange}
        required
        disabled={disabled}
      />
    </label>
  );
}

export default function CreateSubscriptionPlan() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ ...INITIAL_FORM });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const mountedRef = useRef(false);
  const submittingRef = useRef(false);

  const isFreePlan =
    form.name.trim().toUpperCase() === FREE_PLAN_NAME;

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => {
      const updated = {
        ...previous,
        [name]: value,
      };

      if (name === "name" && value.trim().toUpperCase() === FREE_PLAN_NAME) {
        Object.assign(updated, FREE_PLAN);
      }

      return updated;
    });

    setError("");
    setSuccess("");
  };

  const handleReset = () => {
    if (submittingRef.current) return;

    setForm({ ...INITIAL_FORM });
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submittingRef.current) return;

    setError("");
    setSuccess("");

    const validationError = validateForm(form, isFreePlan);

    if (validationError) {
      setError(validationError);
      return;
    }

    const payload = {
      name: form.name.trim(),
      price: Number(form.price),
      billingCycle: form.billingCycle,
      maxProperties: Number(form.maxProperties),
      maxUnits: Number(form.maxUnits),
      maxTenants: Number(form.maxTenants),
      maxUsers: Number(form.maxUsers),
    };

    submittingRef.current = true;
    setLoading(true);

    try {
      const response = await api.post(
        "/admin/subscription-plans",
        payload,
      );

      const result = response?.data;

      if (result?.success === false) {
        throw new Error(
          result.message || "Unable to create subscription plan.",
        );
      }

      if (!mountedRef.current) return;

      setSuccess("Subscription plan created successfully.");
      setForm({ ...INITIAL_FORM });
    } catch (requestError) {
      if (mountedRef.current) {
        setError(getErrorMessage(requestError));
      }
    } finally {
      submittingRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <main className="create-plan-page">
      <header className="create-plan-header">
        <div className="create-plan-header-top">
          <button
            type="button"
            className="create-plan-back"
            onClick={() => navigate("/admin/subscription-plans")}
          >
            <ArrowLeft size={17} />
            Back to subscription plans
          </button>

          <span className="create-plan-header-badge">
            <ShieldCheck size={14} />
            SUPER ADMIN
          </span>
        </div>

        <div className="create-plan-heading">
          <div className="create-plan-heading-icon">
            <Layers3 size={23} />
          </div>

          <div>
            <h1>Create Subscription Plan</h1>
            <p>
              Configure pricing, billing, and resource limits for a
              RentFlow subscription.
            </p>
          </div>
        </div>
      </header>

      {error && (
        <div className="create-plan-alert create-plan-error" role="alert">
          <AlertCircle size={19} />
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

      {success && (
        <div className="create-plan-alert create-plan-success" role="status">
          <CheckCircle2 size={19} />
          <span>{success}</span>
          <Link to="/admin/subscription-plans">
            View plans
            <ArrowLeft size={14} />
          </Link>
        </div>
      )}

      <form className="create-plan-form" onSubmit={handleSubmit}>
        <div className="create-plan-main">
          <section className="create-plan-section">
            <div className="create-plan-section-heading">
              <div className="create-plan-section-icon">
                <Layers3 size={19} />
              </div>

              <div>
                <h2>Plan details</h2>
                <p>Set the plan identity, pricing, and billing frequency.</p>
              </div>
            </div>

            <div className="create-plan-grid">
              <label
                className="create-plan-field create-plan-field-full"
                htmlFor="plan-name"
              >
                <span className="create-plan-label">
                  Plan name <span className="create-plan-required">*</span>
                </span>

                <input
                  id="plan-name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handleChange}
                  maxLength={50}
                  placeholder="e.g. BASIC, PRO, FREE"
                  autoComplete="off"
                  required
                  disabled={loading}
                />

                <small>
                  {form.name.length}/50 characters. Use a clear name that
                  organizations can recognize.
                </small>
              </label>

              <label className="create-plan-field" htmlFor="plan-price">
                <span className="create-plan-label">
                  <span className="create-plan-label-icon">
                    <IndianRupee size={15} />
                  </span>
                  Price (₹)
                  <span className="create-plan-required">*</span>
                </span>

                <input
                  id="plan-price"
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="e.g. 499"
                  required
                  disabled={loading || isFreePlan}
                />

                {isFreePlan && (
                  <small className="create-plan-fixed-note">
                    FREE plan price is fixed at ₹0.
                  </small>
                )}
              </label>

              <label
                className="create-plan-field"
                htmlFor="plan-billing-cycle"
              >
                <span className="create-plan-label">
                  <span className="create-plan-label-icon">
                    <CalendarDays size={15} />
                  </span>
                  Billing cycle
                  <span className="create-plan-required">*</span>
                </span>

                <select
                  id="plan-billing-cycle"
                  name="billingCycle"
                  value={form.billingCycle}
                  onChange={handleChange}
                  required
                  disabled={loading}
                >
                  <option value="MONTHLY">Monthly</option>
                  <option value="YEARLY">Yearly</option>
                </select>

                <small>
                  Select how frequently the subscription is billed.
                </small>
              </label>
            </div>

            {isFreePlan && (
              <div className="create-plan-free-notice">
                <ShieldCheck size={18} />
                <div>
                  <strong>FREE plan configuration</strong>
                  <p>
                    This plan uses fixed pricing and limits. Its values
                    cannot be changed from this form.
                  </p>
                </div>
              </div>
            )}
          </section>

          <section className="create-plan-section">
            <div className="create-plan-section-heading">
              <div className="create-plan-section-icon">
                <Building2 size={19} />
              </div>

              <div>
                <h2>Organization usage limits</h2>
                <p>
                  Define the maximum resources an organization can use under
                  this plan.
                </p>
              </div>
            </div>

            <div className="create-plan-grid">
              <LimitField
                id="max-properties"
                name="maxProperties"
                label="Maximum properties"
                value={form.maxProperties}
                onChange={handleChange}
                disabled={loading || isFreePlan}
                icon={Building2}
              />

              <LimitField
                id="max-units"
                name="maxUnits"
                label="Maximum units"
                value={form.maxUnits}
                onChange={handleChange}
                disabled={loading || isFreePlan}
                icon={Home}
              />

              <LimitField
                id="max-tenants"
                name="maxTenants"
                label="Maximum tenants"
                value={form.maxTenants}
                onChange={handleChange}
                disabled={loading || isFreePlan}
                icon={Users}
              />

              <LimitField
                id="max-users"
                name="maxUsers"
                label="Maximum staff / users"
                value={form.maxUsers}
                onChange={handleChange}
                disabled={loading || isFreePlan}
                icon={UserRound}
              />
            </div>

            <p className="create-plan-limit-hint">
              Enter positive whole numbers. These limits are used by the
              platform when organizations create and manage resources.
            </p>
          </section>

          <div className="create-plan-actions">
            <button
              type="button"
              className="create-plan-cancel"
              onClick={handleReset}
              disabled={loading}
            >
              <RotateCcw size={16} />
              Reset form
            </button>

            <button
              type="submit"
              className="create-plan-submit"
              disabled={loading}
            >
              {loading ? (
                <Loader2 size={17} className="create-plan-spinner" />
              ) : (
                <CheckCircle2 size={17} />
              )}
              {loading ? "Creating plan..." : "Create subscription plan"}
            </button>
          </div>
        </div>

        <aside className="create-plan-sidebar">
          <section className="create-plan-preview-card">
            <div className="create-plan-preview-top">
              <span>PLAN PREVIEW</span>
              <span className="create-plan-preview-indicator">
                <span />
                Draft
              </span>
            </div>

            <div className="create-plan-preview-name">
              <div className="create-plan-preview-icon">
                <Layers3 size={20} />
              </div>
              <div>
                <strong>{form.name.trim() || "Your plan name"}</strong>
                <small>
                  {form.billingCycle === "YEARLY" ? "Yearly plan" : "Monthly plan"}
                </small>
              </div>
            </div>

            <div className="create-plan-preview-price">
              <strong>
                ₹
                {form.price.trim() !== "" &&
                Number.isFinite(Number(form.price))
                  ? Number(form.price).toLocaleString("en-IN", {
                      maximumFractionDigits: 2,
                    })
                  : "—"}
              </strong>
              <span>
                / {form.billingCycle === "YEARLY" ? "year" : "month"}
              </span>
            </div>

            <div className="create-plan-preview-divider" />

            <h3>Included limits</h3>

            <ul className="create-plan-preview-limits">
              <li>
                <Building2 size={16} />
                <span>Properties</span>
                <strong>{form.maxProperties || "—"}</strong>
              </li>
              <li>
                <Home size={16} />
                <span>Units</span>
                <strong>{form.maxUnits || "—"}</strong>
              </li>
              <li>
                <Users size={16} />
                <span>Tenants</span>
                <strong>{form.maxTenants || "—"}</strong>
              </li>
              <li>
                <UserRound size={16} />
                <span>Staff / users</span>
                <strong>{form.maxUsers || "—"}</strong>
              </li>
            </ul>

            <p className="create-plan-preview-footnote">
              This is a live preview of the values entered in the form. The
              plan is not available to organizations until it is successfully
              created and active.
            </p>
          </section>

          <section className="create-plan-guidance-card">
            <div className="create-plan-guidance-icon">
              <ShieldCheck size={18} />
            </div>
            <div>
              <strong>Before you create</strong>
              <ul>
                <li>Check the plan name and pricing.</li>
                <li>Set the correct resource limits.</li>
                <li>Review the preview before submitting.</li>
              </ul>
            </div>
          </section>
        </aside>
      </form>
    </main>
  );
}
