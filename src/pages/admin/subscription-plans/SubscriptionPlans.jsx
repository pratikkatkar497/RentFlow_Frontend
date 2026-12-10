
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Crown,
  Edit3,
  Layers3,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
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

const PAGE_SIZE_OPTIONS = [5, 10, 20];

function getResponseData(response) {
  const payload = response?.data ?? response;

  if (payload?.success === false) {
    throw new Error(payload.message || "Unable to load subscription plans.");
  }

  const data = payload?.data ?? payload;

  if (data?.success === false) {
    throw new Error(data.message || "Unable to load subscription plans.");
  }

  return data?.data ?? data;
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
  const amount = Number(price);

  if (!Number.isFinite(amount)) return "—";

  return amount.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function formatBillingCycle(value) {
  const labels = {
    MONTHLY: "Monthly",
    YEARLY: "Yearly",
    ONE_TIME: "One time",
  };

  return labels[value] || value || "—";
}

function getPlanLimits(form) {
  return {
    maxProperties: Number(form.maxProperties),
    maxUnits: Number(form.maxUnits),
    maxTenants: Number(form.maxTenants),
    maxUsers: Number(form.maxUsers),
  };
}

function validatePlanForm(form) {
  const name = form.name.trim();

  if (!name) return "Please enter a plan name.";

  if (name.length > 100) {
    return "Plan name must not exceed 100 characters.";
  }

  if (form.price.trim() === "") {
    return "Please enter a plan price.";
  }

  const price = Number(form.price);

  if (!Number.isFinite(price) || price < 0) {
    return "Enter a valid non-negative price.";
  }

  const limitValues = [
    form.maxProperties,
    form.maxUnits,
    form.maxTenants,
    form.maxUsers,
  ];

  if (
    limitValues.some(
      (value) =>
        String(value).trim() === "" ||
        !Number.isInteger(Number(value)) ||
        Number(value) < 0,
    )
  ) {
    return "Enter non-negative whole numbers for all plan limits.";
  }

  if (!["MONTHLY", "YEARLY", "ONE_TIME"].includes(form.billingCycle)) {
    return "Select a valid billing cycle.";
  }

  return "";
}

function SummaryCard({ icon: Icon, label, value, detail, tone }) {
  return (
    <article className="plans-summary-card">
      <div className={`plans-summary-icon ${tone}`}>
        <Icon size={20} />
      </div>

      <div className="plans-summary-content">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}

export default function SubscriptionPlans() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);

  const [editingPlan, setEditingPlan] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);
  const savingRef = useRef(false);
  const actionRef = useRef(false);

  const showNotice = useCallback((type, message) => {
    setNotice({ type, message });
  }, []);

  const fetchPlans = useCallback(
    async ({ refresh = false } = {}) => {
      const requestId = ++requestIdRef.current;

      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const response = await api.get("/admin/subscription-plans");
        const data = getResponseData(response);

        if (!Array.isArray(data)) {
          throw new Error("The subscription plans response is invalid.");
        }

        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        setPlans(data);
        setNotice(null);
      } catch (error) {
        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        showNotice("error", getErrorMessage(error));
      } finally {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [showNotice],
  );

  useEffect(() => {
    mountedRef.current = true;
    fetchPlans();

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, [fetchPlans]);

  const activePlans = useMemo(
    () => plans.filter((plan) => plan.active === true),
    [plans],
  );

  const inactivePlans = useMemo(
    () => plans.filter((plan) => plan.active !== true),
    [plans],
  );

  const filteredPlans = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return plans.filter((plan) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          plan.name,
          plan.billingCycle,
          plan.id,
          plan.price,
        ].some((value) =>
          String(value ?? "").toLowerCase().includes(normalizedSearch),
        );

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && plan.active === true) ||
        (statusFilter === "INACTIVE" && plan.active !== true);

      return matchesSearch && matchesStatus;
    });
  }, [plans, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredPlans.length / pageSize));

  const visiblePlans = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredPlans.slice(startIndex, startIndex + pageSize);
  }, [filteredPlans, currentPage, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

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
    if (savingRef.current) return;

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

    if (!editingPlan || savingRef.current) return;

    const validationError = validatePlanForm(form);

    if (validationError) {
      showNotice("error", validationError);
      return;
    }

    const payload = {
      name: form.name.trim(),
      price: Number(form.price),
      billingCycle: form.billingCycle,
      ...getPlanLimits(form),
    };

    savingRef.current = true;
    setSaving(true);
    setNotice(null);

    try {
      await api.put(
        `/admin/subscription-plans/${editingPlan.id}`,
        payload,
      );

      if (!mountedRef.current) return;

      setEditingPlan(null);
      setForm(EMPTY_FORM);
      showNotice("success", "Subscription plan updated successfully.");

      await fetchPlans({ refresh: true });
    } catch (error) {
      if (mountedRef.current) {
        showNotice("error", getErrorMessage(error));
      }
    } finally {
      savingRef.current = false;

      if (mountedRef.current) {
        setSaving(false);
      }
    }
  };

  const requestPlanAction = (plan, type) => {
    if (isFreePlan(plan)) {
      showNotice(
        "error",
        type === "delete"
          ? "The FREE plan cannot be deleted."
          : "The FREE plan cannot be deactivated or reactivated.",
      );
      return;
    }

    if (type === "delete" && plan.active === true) {
      showNotice(
        "error",
        "Deactivate this plan before attempting to delete it.",
      );
      return;
    }

    setNotice(null);
    setConfirmAction({ plan, type });
  };

  const closeConfirmModal = () => {
    if (actionRef.current) return;
    setConfirmAction(null);
  };

  const performConfirmedAction = async () => {
    if (!confirmAction || actionRef.current) return;

    const { plan, type } = confirmAction;

    actionRef.current = true;
    setActionId(plan.id);
    setNotice(null);

    try {
      if (type === "delete") {
        await api.delete(`/admin/subscription-plans/${plan.id}`);
      } else {
        const endpoint =
          plan.active === true ? "deactivate" : "reactivate";

        await api.patch(
          `/admin/subscription-plans/${plan.id}/${endpoint}`,
        );
      }

      if (!mountedRef.current) return;

      setConfirmAction(null);

      if (type === "delete") {
        showNotice("success", `Plan "${plan.name}" deleted successfully.`);
      } else {
        showNotice(
          "success",
          `Plan "${plan.name}" ${
            plan.active === true ? "deactivated" : "reactivated"
          } successfully.`,
        );
      }

      await fetchPlans({ refresh: true });
    } catch (error) {
      if (mountedRef.current) {
        showNotice("error", getErrorMessage(error));
      }
    } finally {
      actionRef.current = false;

      if (mountedRef.current) {
        setActionId(null);
      }
    }
  };

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    setCurrentPage(1);
  };

  const handleStatusFilter = (value) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (event) => {
    setPageSize(Number(event.target.value));
    setCurrentPage(1);
  };

  const rangeStart =
    filteredPlans.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;

  const rangeEnd = Math.min(currentPage * pageSize, filteredPlans.length);

  const confirmationIsDelete = confirmAction?.type === "delete";
  const confirmationIsDeactivate =
    confirmAction?.type === "status" &&
    confirmAction?.plan?.active === true;

  return (
    <main className="subscription-plans-page">
      <header className="plans-page-header">
        <div className="plans-header-copy">
          <span className="plans-eyebrow">SUPER ADMINISTRATION</span>
          <h1>Subscription Plans</h1>
          <p>
            Manage RentFlow pricing, resource limits, and plan availability
            across organizations.
          </p>
        </div>

        <div className="plans-header-actions">
          <button
            type="button"
            className="plans-button plans-button-secondary"
            onClick={() => fetchPlans({ refresh: true })}
            disabled={loading || refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "plans-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          <Link
            to="/admin/subscription-plans/new"
            className="plans-button plans-button-primary"
          >
            <Plus size={17} />
            Create plan
          </Link>
        </div>
      </header>

      {notice && (
        <div
          className={`plans-notice plans-notice-${notice.type}`}
          role={notice.type === "error" ? "alert" : "status"}
        >
          {notice.type === "error" ? (
            <AlertCircle size={18} />
          ) : (
            <CheckCircle2 size={18} />
          )}

          <span>{notice.message}</span>

          <button
            type="button"
            className="plans-notice-close"
            aria-label="Dismiss notification"
            onClick={() => setNotice(null)}
          >
            <X size={17} />
          </button>
        </div>
      )}

      <section className="plans-summary">
        <SummaryCard
          icon={Layers3}
          label="Total plans"
          value={plans.length}
          detail="All configured plans"
          tone="plans-summary-blue"
        />

        <SummaryCard
          icon={CheckCircle2}
          label="Active plans"
          value={activePlans.length}
          detail="Available for selection"
          tone="plans-summary-green"
        />

        <SummaryCard
          icon={ShieldCheck}
          label="Inactive plans"
          value={inactivePlans.length}
          detail="Not available for new selection"
          tone="plans-summary-orange"
        />
      </section>

      <section className="plans-table-section">
        <div className="plans-section-heading">
          <div>
            <div className="plans-section-title-row">
              <h2>All plans</h2>
              <span className="plans-count">{filteredPlans.length}</span>
            </div>
            <p>Review pricing, billing cycles, limits, and availability.</p>
          </div>
        </div>

        <div className="plans-toolbar">
          <label className="plans-search">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search by plan name, ID, price..."
              aria-label="Search subscription plans"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCurrentPage(1);
                }}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </label>

          <div className="plans-filter-group" aria-label="Filter plans">
            {[
              { value: "ALL", label: "All plans" },
              { value: "ACTIVE", label: "Active" },
              { value: "INACTIVE", label: "Inactive" },
            ].map((option) => (
              <button
                type="button"
                key={option.value}
                className={
                  statusFilter === option.value ? "selected" : ""
                }
                onClick={() => handleStatusFilter(option.value)}
                aria-pressed={statusFilter === option.value}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="plans-state" role="status">
            <Loader2 size={25} className="plans-spin" />
            <strong>Loading subscription plans</strong>
            <p>Fetching the latest plan configuration...</p>
          </div>
        ) : plans.length === 0 ? (
          <div className="plans-state">
            <div className="plans-empty-icon">
              <CircleDollarSign size={27} />
            </div>
            <h3>No subscription plans found</h3>
            <p>Create a plan to configure pricing and organization limits.</p>
            <Link
              to="/admin/subscription-plans/new"
              className="plans-button plans-button-primary"
            >
              <Plus size={16} />
              Create first plan
            </Link>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="plans-state plans-state-compact">
            <Search size={24} />
            <h3>No matching plans</h3>
            <p>Try changing your search or status filter.</p>
            <button
              type="button"
              className="plans-button plans-button-secondary"
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
                setCurrentPage(1);
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="plans-table-wrapper">
              <table className="plans-table">
                <thead>
                  <tr>
                    <th>Plan</th>
                    <th>Price</th>
                    <th>Billing cycle</th>
                    <th>Properties</th>
                    <th>Units</th>
                    <th>Tenants</th>
                    <th>Staff / Users</th>
                    <th>Status</th>
                    <th className="plans-actions-heading">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {visiblePlans.map((plan) => {
                    const free = isFreePlan(plan);
                    const busy = actionId === plan.id;

                    return (
                      <tr key={plan.id}>
                        <td>
                          <div className="plans-name-cell">
                            <div className="plans-plan-avatar">
                              {free ? (
                                <ShieldCheck size={17} />
                              ) : (
                                <Crown size={17} />
                              )}
                            </div>

                            <div className="plans-plan-info">
                              <strong>{plan.name || "Unnamed plan"}</strong>
                              <span>
                                {plan.id !== undefined
                                  ? `Plan ID: ${plan.id}`
                                  : "Subscription plan"}
                              </span>
                              {free && (
                                <span className="plans-free-label">
                                  Protected plan
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="plans-price">
                            <strong>₹{formatPrice(plan.price)}</strong>
                          </div>
                        </td>

                        <td>
                          <span className="plans-billing">
                            {formatBillingCycle(plan.billingCycle)}
                          </span>
                        </td>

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
                              className="plans-icon-button plans-edit-action"
                              onClick={() => openEditModal(plan)}
                              disabled={free || busy}
                              title={
                                free
                                  ? "The FREE plan cannot be edited"
                                  : "Edit plan"
                              }
                              aria-label={`Edit ${plan.name} plan`}
                            >
                              <Edit3 size={16} />
                            </button>

                            <button
                              type="button"
                              className={`plans-icon-button ${
                                plan.active === true
                                  ? "plans-deactivate-action"
                                  : "plans-activate-action"
                              }`}
                              onClick={() =>
                                requestPlanAction(plan, "status")
                              }
                              disabled={free || busy}
                              title={
                                free
                                  ? "The FREE plan status is permanent"
                                  : plan.active
                                    ? "Deactivate plan"
                                    : "Reactivate plan"
                              }
                              aria-label={`${
                                plan.active === true
                                  ? "Deactivate"
                                  : "Reactivate"
                              } ${plan.name} plan`}
                            >
                              {busy ? (
                                <Loader2
                                  size={16}
                                  className="plans-spin"
                                />
                              ) : (
                                <ShieldCheck size={16} />
                              )}
                            </button>

                            <button
                              type="button"
                              className="plans-icon-button plans-delete-action"
                              onClick={() =>
                                requestPlanAction(plan, "delete")
                              }
                              disabled={
                                free || plan.active === true || busy
                              }
                              title={
                                free
                                  ? "The FREE plan cannot be deleted"
                                  : plan.active
                                    ? "Deactivate the plan before deleting it"
                                    : "Delete plan"
                              }
                              aria-label={`Delete ${plan.name} plan`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="plans-mobile-list">
              {visiblePlans.map((plan) => {
                const free = isFreePlan(plan);
                const busy = actionId === plan.id;

                return (
                  <article className="plans-mobile-card" key={plan.id}>
                    <div className="plans-mobile-card-header">
                      <div className="plans-name-cell">
                        <div className="plans-plan-avatar">
                          {free ? (
                            <ShieldCheck size={17} />
                          ) : (
                            <Crown size={17} />
                          )}
                        </div>

                        <div className="plans-plan-info">
                          <strong>{plan.name || "Unnamed plan"}</strong>
                          <span>Plan ID: {plan.id ?? "—"}</span>
                        </div>
                      </div>

                      <span
                        className={`plans-status ${
                          plan.active === true
                            ? "plans-status-active"
                            : "plans-status-inactive"
                        }`}
                      >
                        {plan.active === true ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="plans-mobile-price">
                      <strong>₹{formatPrice(plan.price)}</strong>
                      <span>{formatBillingCycle(plan.billingCycle)}</span>
                    </div>

                    <div className="plans-mobile-limits">
                      <div>
                        <span>Properties</span>
                        <strong>{plan.maxProperties ?? "—"}</strong>
                      </div>
                      <div>
                        <span>Units</span>
                        <strong>{plan.maxUnits ?? "—"}</strong>
                      </div>
                      <div>
                        <span>Tenants</span>
                        <strong>{plan.maxTenants ?? "—"}</strong>
                      </div>
                      <div>
                        <span>Staff / Users</span>
                        <strong>{plan.maxUsers ?? "—"}</strong>
                      </div>
                    </div>

                    {free && (
                      <p className="plans-mobile-protected">
                        <ShieldCheck size={14} />
                        This plan is protected from changes.
                      </p>
                    )}

                    <div className="plans-mobile-actions">
                      <button
                        type="button"
                        className="plans-button plans-button-edit"
                        onClick={() => openEditModal(plan)}
                        disabled={free || busy}
                      >
                        <Edit3 size={15} />
                        Edit
                      </button>

                      <button
                        type="button"
                        className="plans-button plans-button-secondary"
                        onClick={() =>
                          requestPlanAction(plan, "status")
                        }
                        disabled={free || busy}
                      >
                        <ShieldCheck size={15} />
                        {plan.active === true ? "Deactivate" : "Reactivate"}
                      </button>

                      <button
                        type="button"
                        className="plans-button plans-button-danger"
                        onClick={() =>
                          requestPlanAction(plan, "delete")
                        }
                        disabled={free || plan.active === true || busy}
                        aria-label={`Delete ${plan.name} plan`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {filteredPlans.length > 0 && !loading && (
          <footer className="plans-pagination">
            <div className="plans-pagination-info">
              Showing <strong>{rangeStart}–{rangeEnd}</strong> of{" "}
              <strong>{filteredPlans.length}</strong> plans
            </div>

            <div className="plans-pagination-controls">
              <label>
                <span>Rows</span>
                <select
                  value={pageSize}
                  onChange={handlePageSizeChange}
                  aria-label="Plans per page"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option value={size} key={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className="plans-page-button"
                onClick={() =>
                  setCurrentPage((page) => Math.max(1, page - 1))
                }
                disabled={currentPage <= 1}
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>

              <span className="plans-page-number">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                className="plans-page-button"
                onClick={() =>
                  setCurrentPage((page) =>
                    Math.min(totalPages, page + 1),
                  )
                }
                disabled={currentPage >= totalPages}
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </footer>
        )}

        <p className="plans-footer-note">
          The FREE plan is protected. A plan can only be deleted after it is
          deactivated, and the backend may reject deletion if subscriptions
          or payment records still reference it.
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
                <span className="plans-eyebrow">PLAN CONFIGURATION</span>
                <h2 id="edit-plan-title">Edit subscription plan</h2>
                <p>
                  Update pricing, billing cycle, and organization resource
                  limits.
                </p>
              </div>

              <button
                type="button"
                className="plans-modal-close"
                onClick={closeEditModal}
                disabled={saving}
                aria-label="Close edit form"
              >
                <X size={19} />
              </button>
            </header>

            <form onSubmit={savePlan}>
              <div className="plans-form-grid">
                <label className="plans-field plans-field-full">
                  <span>Plan name</span>
                  <input
                    name="name"
                    type="text"
                    value={form.name}
                    onChange={handleFormChange}
                    required
                    maxLength={100}
                    disabled={saving}
                    autoFocus
                  />
                </label>

                <label className="plans-field">
                  <span>Price (₹)</span>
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
                  <span>Billing cycle</span>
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
                  <span>Maximum properties</span>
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
                  <span>Maximum units</span>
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
                  <span>Maximum tenants</span>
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
                  <span>Maximum staff / users</span>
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
                  {saving ? (
                    <Loader2 size={16} className="plans-spin" />
                  ) : (
                    <CheckCircle2 size={16} />
                  )}
                  {saving ? "Saving changes..." : "Save changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {confirmAction && (
        <div
          className="plans-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeConfirmModal();
            }
          }}
        >
          <section
            className="plans-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="plans-confirm-title"
          >
            <div
              className={`plans-confirm-icon ${
                confirmationIsDelete ? "danger" : "warning"
              }`}
            >
              {confirmationIsDelete ? (
                <Trash2 size={23} />
              ) : (
                <ShieldCheck size={23} />
              )}
            </div>

            <h2 id="plans-confirm-title">
              {confirmationIsDelete
                ? "Delete subscription plan?"
                : confirmationIsDeactivate
                  ? "Deactivate subscription plan?"
                  : "Reactivate subscription plan?"}
            </h2>

            <p>
              {confirmationIsDelete
                ? `You are about to permanently delete "${confirmAction.plan.name}". This cannot be undone. The server may reject deletion if records still reference this plan.`
                : confirmationIsDeactivate
                  ? `New organizations will no longer be able to select "${confirmAction.plan.name}". Existing subscriptions may be affected according to backend rules.`
                  : `"${confirmAction.plan.name}" will become available for selection again.`}
            </p>

            <div className="plans-confirm-actions">
              <button
                type="button"
                className="plans-button plans-button-secondary"
                onClick={closeConfirmModal}
                disabled={actionId !== null}
              >
                Cancel
              </button>

              <button
                type="button"
                className={`plans-button ${
                  confirmationIsDelete
                    ? "plans-button-danger-solid"
                    : "plans-button-primary"
                }`}
                onClick={performConfirmedAction}
                disabled={actionId !== null}
              >
                {actionId !== null ? (
                  <Loader2 size={16} className="plans-spin" />
                ) : confirmationIsDelete ? (
                  <Trash2 size={16} />
                ) : (
                  <ArrowUpRight size={16} />
                )}
                {actionId !== null
                  ? "Please wait..."
                  : confirmationIsDelete
                    ? "Delete plan"
                    : confirmationIsDeactivate
                      ? "Deactivate plan"
                      : "Reactivate plan"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
