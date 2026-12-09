
import { useCallback, useEffect, useState } from "react";
import api from "../../../services/api";
import "./SubscriptionPlans.css";

const EMPTY_FORM = {
  name: "",
  price: "",
  billingCycle: "MONTHLY",
  maxProperties: "",
  maxUnits: "",
  maxTenants: "",
  maxUsers: "",
};

function getResponseData(response) {
  // Supports the backend ApiResponse wrapper.
  return response?.data?.data ?? response?.data;
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again."
  );
}

function isFreePlan(plan) {
  return String(plan?.name || "").trim().toUpperCase() === "FREE";
}

function formatPrice(price) {
  return Number(price || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
}

export default function Subscription() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [editingPlan, setEditingPlan] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [notice, setNotice] = useState(null);

  const showNotice = (type, message) => {
    setNotice({ type, message });
  };

  const fetchPlans = useCallback(async () => {
    setLoading(true);

    try {
      const response = await api.get("/admin/subscription-plans");
      const data = getResponseData(response);
      setPlans(Array.isArray(data) ? data : []);
    } catch (error) {
      showNotice("error", getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const activePlans = plans.filter((plan) => plan.active === true);
  const inactivePlans = plans.filter((plan) => plan.active !== true);

  const openEditModal = (plan) => {
    if (isFreePlan(plan)) {
      showNotice("error", "The FREE plan cannot be edited.");
      return;
    }

    setEditingPlan(plan);
    setForm({
      name: plan.name ?? "",
      price: String(plan.price ?? ""),
      billingCycle: plan.billingCycle ?? "MONTHLY",
      maxProperties: String(plan.maxProperties ?? ""),
      maxUnits: String(plan.maxUnits ?? ""),
      maxTenants: String(plan.maxTenants ?? ""),
      maxUsers: String(plan.maxUsers ?? ""),
    });
    setNotice(null);
  };

  const closeEditModal = () => {
    if (saving) return;

    setEditingPlan(null);
    setForm(EMPTY_FORM);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const savePlan = async (event) => {
    event.preventDefault();

    if (!editingPlan) return;

    const name = form.name.trim();
    const price = Number(form.price);
    const maxProperties = Number(form.maxProperties);
    const maxUnits = Number(form.maxUnits);
    const maxTenants = Number(form.maxTenants);
    const maxUsers = Number(form.maxUsers);

    if (!name) {
      showNotice("error", "Please enter a plan name.");
      return;
    }

    if (
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(maxProperties) ||
      maxProperties < 0 ||
      !Number.isInteger(maxUnits) ||
      maxUnits < 0 ||
      !Number.isInteger(maxTenants) ||
      maxTenants < 0 ||
      !Number.isInteger(maxUsers) ||
      maxUsers < 0
    ) {
      showNotice(
        "error",
        "Enter a valid price and non-negative whole-number limits."
      );
      return;
    }

    const payload = {
      name,
      price,
      billingCycle: form.billingCycle,
      maxProperties,
      maxUnits,
      maxTenants,
      maxUsers,
    };

    setSaving(true);
    setNotice(null);

    try {
      await api.put(
        `/admin/subscription-plans/${editingPlan.id}`,
        payload
      );

      setEditingPlan(null);
      setForm(EMPTY_FORM);
      showNotice("success", "Subscription plan updated successfully.");
      await fetchPlans();
    } catch (error) {
      showNotice("error", getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const changePlanStatus = async (plan) => {
    if (isFreePlan(plan)) {
      showNotice(
        "error",
        "The FREE plan cannot be deactivated or reactivated."
      );
      return;
    }

    const isCurrentlyActive = plan.active === true;
    const action = isCurrentlyActive ? "deactivate" : "reactivate";
    const endpoint = isCurrentlyActive ? "deactivate" : "reactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} the "${plan.name}" plan?`
    );

    if (!confirmed) return;

    setActionId(plan.id);
    setNotice(null);

    try {
      await api.patch(
        `/admin/subscription-plans/${plan.id}/${endpoint}`
      );

      showNotice(
        "success",
        `Plan "${plan.name}" ${isCurrentlyActive ? "deactivated" : "reactivated"} successfully.`
      );

      await fetchPlans();
    } catch (error) {
      showNotice("error", getErrorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  const deletePlan = async (plan) => {
    if (isFreePlan(plan)) {
      showNotice("error", "The FREE plan cannot be deleted.");
      return;
    }

    if (plan.active === true) {
      showNotice(
        "error",
        "Deactivate this plan before attempting to delete it."
      );
      return;
    }

    const confirmed = window.confirm(
      `Delete the "${plan.name}" plan permanently? This action cannot be undone.`
    );

    if (!confirmed) return;

    setActionId(plan.id);
    setNotice(null);

    try {
      await api.delete(`/admin/subscription-plans/${plan.id}`);

      showNotice("success", `Plan "${plan.name}" deleted successfully.`);
      await fetchPlans();
    } catch (error) {
      showNotice("error", getErrorMessage(error));
    } finally {
      setActionId(null);
    }
  };

  return (
    <main className="subscription-plans-page">
      <header className="plans-page-header">
        <div>
          <span className="plans-eyebrow">ADMINISTRATION</span>
          <h1>Subscription Plans</h1>
          <p>Manage pricing, plan limits, and plan availability.</p>
        </div>

        <button
          type="button"
          className="plans-button plans-button-secondary"
          onClick={fetchPlans}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {notice && (
        <div
          className={`plans-notice plans-notice-${notice.type}`}
          role="status"
        >
          <span>{notice.message}</span>
          <button
            type="button"
            className="plans-notice-close"
            aria-label="Dismiss notification"
            onClick={() => setNotice(null)}
          >
            ×
          </button>
        </div>
      )}

      <section className="plans-summary">
        <article className="plans-summary-card">
          <span>Total plans</span>
          <strong>{plans.length}</strong>
        </article>

        <article className="plans-summary-card">
          <span>Active plans</span>
          <strong>{activePlans.length}</strong>
        </article>

        <article className="plans-summary-card">
          <span>Inactive plans</span>
          <strong>{inactivePlans.length}</strong>
        </article>
      </section>

      <section className="plans-table-section">
        <div className="plans-section-heading">
          <div>
            <h2>All Plans</h2>
            <p>Inactive plans remain visible here for administration.</p>
          </div>
          <span className="plans-count">{plans.length} plans</span>
        </div>

        {loading ? (
          <div className="plans-state">
            <span className="plans-spinner" />
            <p>Loading subscription plans...</p>
          </div>
        ) : plans.length === 0 ? (
          <div className="plans-state">
            <h3>No subscription plans found</h3>
            <p>There are no plans to display.</p>
            <button
              type="button"
              className="plans-button plans-button-primary"
              onClick={fetchPlans}
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="plans-table-wrapper">
            <table className="plans-table">
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>Price</th>
                  <th>Billing</th>
                  <th>Properties</th>
                  <th>Units</th>
                  <th>Tenants</th>
                  <th>Staff</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {plans.map((plan) => {
                  const free = isFreePlan(plan);
                  const busy = actionId === plan.id;

                  return (
                    <tr key={plan.id}>
                      <td>
                        <div className="plans-name-cell">
                          <strong>{plan.name}</strong>
                          {free && (
                            <span className="plans-free-label">
                              Permanent
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="plans-price">
                        ₹{formatPrice(plan.price)}
                      </td>

                      <td>{plan.billingCycle || "—"}</td>
                      <td>{plan.maxProperties ?? "—"}</td>
                      <td>{plan.maxUnits ?? "—"}</td>
                      <td>{plan.maxTenants ?? "—"}</td>
                      <td>{plan.maxUsers ?? "—"}</td>

                      <td>
                        <span
                          className={`plans-status ${
                            plan.active === true
                              ? "plans-status-active"
                              : "plans-status-inactive"
                          }`}
                        >
                          {plan.active === true ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <div className="plans-actions">
                          <button
                            type="button"
                            className="plans-button plans-button-edit"
                            onClick={() => openEditModal(plan)}
                            disabled={free || busy}
                            title={
                              free
                                ? "The FREE plan cannot be edited"
                                : "Edit plan"
                            }
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className={`plans-button ${
                              plan.active === true
                                ? "plans-button-warning"
                                : "plans-button-success"
                            }`}
                            onClick={() => changePlanStatus(plan)}
                            disabled={free || busy}
                            title={
                              free
                                ? "The FREE plan status is permanent"
                                : plan.active
                                  ? "Deactivate plan"
                                  : "Reactivate plan"
                            }
                          >
                            {busy
                              ? "Please wait..."
                              : plan.active === true
                                ? "Deactivate"
                                : "Reactivate"}
                          </button>

                          <button
                            type="button"
                            className="plans-button plans-button-danger"
                            onClick={() => deletePlan(plan)}
                            disabled={free || plan.active === true || busy}
                            title={
                              free
                                ? "The FREE plan cannot be deleted"
                                : plan.active
                                  ? "Deactivate the plan before deleting it"
                                  : "Delete plan"
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="plans-footer-note">
          The FREE plan is protected. A plan can only be deleted after it is
          deactivated, and the backend may reject deletion if subscriptions or
          payment records still reference it.
        </p>
      </section>

      {editingPlan && (
        <div
          className="plans-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeEditModal();
          }}
        >
          <section
            className="plans-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-plan-title"
          >
            <header className="plans-modal-header">
              <div>
                <span className="plans-eyebrow">PLAN SETTINGS</span>
                <h2 id="edit-plan-title">Edit Subscription Plan</h2>
                <p>Update the plan name, price, and usage limits.</p>
              </div>

              <button
                type="button"
                className="plans-modal-close"
                onClick={closeEditModal}
                disabled={saving}
                aria-label="Close edit form"
              >
                ×
              </button>
            </header>

            <form onSubmit={savePlan}>
              <div className="plans-form-grid">
                <label className="plans-field plans-field-full">
                  Plan name
                  <input
                    name="name"
                    type="text"
                    value={form.name}
                    onChange={handleFormChange}
                    required
                    maxLength={100}
                    disabled={saving}
                  />
                </label>

                <label className="plans-field">
                  Price (₹)
                  <input
                    name="price"
                    type="number"
                    value={form.price}
                    onChange={handleFormChange}
                    min="0"
                    step="0.01"
                    required
                    disabled={saving}
                  />
                </label>

                <label className="plans-field">
                  Billing cycle
                  <select
                    name="billingCycle"
                    value={form.billingCycle}
                    onChange={handleFormChange}
                    required
                    disabled={saving}
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="YEARLY">Yearly</option>
                    <option value="ONE_TIME">One time</option>
                  </select>
                </label>

                <label className="plans-field">
                  Max properties
                  <input
                    name="maxProperties"
                    type="number"
                    min="0"
                    step="1"
                    value={form.maxProperties}
                    onChange={handleFormChange}
                    required
                    disabled={saving}
                  />
                </label>

                <label className="plans-field">
                  Max units
                  <input
                    name="maxUnits"
                    type="number"
                    min="0"
                    step="1"
                    value={form.maxUnits}
                    onChange={handleFormChange}
                    required
                    disabled={saving}
                  />
                </label>

                <label className="plans-field">
                  Max tenants
                  <input
                    name="maxTenants"
                    type="number"
                    min="0"
                    step="1"
                    value={form.maxTenants}
                    onChange={handleFormChange}
                    required
                    disabled={saving}
                  />
                </label>

                <label className="plans-field">
                  Max staff / users
                  <input
                    name="maxUsers"
                    type="number"
                    min="0"
                    step="1"
                    value={form.maxUsers}
                    onChange={handleFormChange}
                    required
                    disabled={saving}
                  />
                </label>
              </div>

              <div className="plans-modal-footer">
                <button
                  type="button"
                  className="plans-button plans-button-secondary"
                  onClick={closeEditModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="plans-button plans-button-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
