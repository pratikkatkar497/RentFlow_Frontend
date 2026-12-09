
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle, AlertCircle } from "lucide-react";
import api from "../../../services/api";
import "./CreateSubscriptionPlan.css";

const initialForm = {
  name: "",
  price: "",
  billingCycle: "MONTHLY",
  maxProperties: "3",
  maxUnits: "5",
  maxTenants: "2",
  maxUsers: "1",
};

function CreateSubscriptionPlan() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isFreePlan = form.name.trim().toUpperCase() === "FREE";

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => {
      const updated = { ...previous, [name]: value };

      if (name === "name" && value.trim().toUpperCase() === "FREE") {
        updated.price = "0";
        updated.maxProperties = "3";
        updated.maxUnits = "5";
        updated.maxTenants = "2";
        updated.maxUsers = "1";
      }

      return updated;
    });

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const price = Number(form.price);
    const limits = [
      form.maxProperties,
      form.maxUnits,
      form.maxTenants,
      form.maxUsers,
    ];

    if (form.name.trim().length === 0) {
      setError("Plan name is required.");
      return;
    }

    if (
      form.price.trim() === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError("Enter a valid non-negative price.");
      return;
    }

    if (limits.some((value) => !/^\d+$/.test(value) || Number(value) < 1)) {
      setError("All plan limits must be positive whole numbers.");
      return;
    }

    if (
      isFreePlan &&
      (price !== 0 ||
        form.maxProperties !== "3" ||
        form.maxUnits !== "5" ||
        form.maxTenants !== "2" ||
        form.maxUsers !== "1")
    ) {
      setError(
        "The FREE plan must have price 0, 3 properties, 5 units, 2 tenants, and 1 user."
      );
      return;
    }

    const payload = {
      name: form.name.trim(),
      price,
      billingCycle: form.billingCycle,
      maxProperties: Number(form.maxProperties),
      maxUnits: Number(form.maxUnits),
      maxTenants: Number(form.maxTenants),
      maxUsers: Number(form.maxUsers),
    };

    try {
      setLoading(true);

      const response = await api.post(
        "/admin/subscription-plans",
        payload
      );

      const result = response?.data;

      if (result?.success === false) {
        throw new Error(result.message || "Unable to create subscription plan.");
      }

      setSuccess("Subscription plan created successfully.");
      setForm(initialForm);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to create subscription plan."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-plan-page">
      <div className="create-plan-header">
        <button
          type="button"
          className="create-plan-back"
          onClick={() => navigate("/admin/dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <h1>Create Subscription Plan</h1>
        <p>Configure pricing and usage limits for a RentFlow plan.</p>
      </div>

      {error && (
        <div className="create-plan-alert create-plan-error" role="alert">
          <AlertCircle size={19} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="create-plan-alert create-plan-success" role="status">
          <CheckCircle size={19} />
          <span>{success}</span>
        </div>
      )}

      <form className="create-plan-form" onSubmit={handleSubmit}>
        <section className="create-plan-section">
          <h2>Plan Details</h2>

          <div className="create-plan-grid">
            <div className="create-plan-field">
              <label htmlFor="name">Plan Name *</label>
              <input
                id="name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                maxLength={50}
                placeholder="e.g. BASIC, PRO, FREE"
                required
                disabled={loading}
              />
              {isFreePlan && (
                <small>
                  FREE plan limits and price are fixed.
                </small>
              )}
            </div>

            <div className="create-plan-field">
              <label htmlFor="price">Price (₹) *</label>
              <input
                id="price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                placeholder="e.g. 499"
                required
                disabled={loading || isFreePlan}
              />
            </div>

            <div className="create-plan-field">
              <label htmlFor="billingCycle">Billing Cycle *</label>
              <select
                id="billingCycle"
                name="billingCycle"
                value={form.billingCycle}
                onChange={handleChange}
                required
                disabled={loading}
              >
                <option value="MONTHLY">Monthly</option>
                <option value="YEARLY">Yearly</option>
              </select>
            </div>
          </div>
        </section>

        <section className="create-plan-section">
          <h2>Usage Limits</h2>
          <p className="create-plan-hint">
            Set the maximum resources allowed for each organization.
          </p>

          <div className="create-plan-grid">
            <div className="create-plan-field">
              <label htmlFor="maxProperties">Maximum Properties *</label>
              <input
                id="maxProperties"
                name="maxProperties"
                type="number"
                min="1"
                step="1"
                value={form.maxProperties}
                onChange={handleChange}
                required
                disabled={loading || isFreePlan}
              />
            </div>

            <div className="create-plan-field">
              <label htmlFor="maxUnits">Maximum Units *</label>
              <input
                id="maxUnits"
                name="maxUnits"
                type="number"
                min="1"
                step="1"
                value={form.maxUnits}
                onChange={handleChange}
                required
                disabled={loading || isFreePlan}
              />
            </div>

            <div className="create-plan-field">
              <label htmlFor="maxTenants">Maximum Tenants *</label>
              <input
                id="maxTenants"
                name="maxTenants"
                type="number"
                min="1"
                step="1"
                value={form.maxTenants}
                onChange={handleChange}
                required
                disabled={loading || isFreePlan}
              />
            </div>

            <div className="create-plan-field">
              <label htmlFor="maxUsers">Maximum Staff / Users *</label>
              <input
                id="maxUsers"
                name="maxUsers"
                type="number"
                min="1"
                step="1"
                value={form.maxUsers}
                onChange={handleChange}
                required
                disabled={loading || isFreePlan}
              />
            </div>
          </div>
        </section>

        <div className="create-plan-actions">
          <button
            type="button"
            className="create-plan-cancel"
            onClick={() => navigate("/admin/dashboard")}
            disabled={loading}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="create-plan-submit"
            disabled={loading}
          >
            {loading ? "Creating Plan..." : "Create Plan"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default CreateSubscriptionPlan;
