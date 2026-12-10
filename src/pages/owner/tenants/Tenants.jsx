
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  Mail,
  Phone,
  Building2,
  Eye,
  Pencil,
  CheckCircle2,
  UserX,
  AlertCircle,
  X,
  Loader2,
} from "lucide-react";

import { getTenants } from "../../../services/tenantService";
import "./Tenants.css";

const getTenantName = (tenant) =>
  [tenant?.firstName, tenant?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim() || "Unnamed Tenant";

const getInitials = (tenant) => {
  const first = tenant?.firstName?.trim()?.charAt(0) || "";
  const last = tenant?.lastName?.trim()?.charAt(0) || "";

  return `${first}${last}`.toUpperCase() || "T";
};

const normalizeTenantResponse = (response) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.content)) {
    return data.content;
  }

  if (Array.isArray(data?.tenants)) {
    return data.tenants;
  }

  return [];
};

const Tenants = () => {
  const navigate = useNavigate();

  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const loadTenants = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await getTenants();
      const tenantList = normalizeTenantResponse(response);

      setTenants(tenantList);
    } catch (err) {
      console.error("Failed to load tenants:", err);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load tenants. Please try again.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTenants();
  }, [loadTenants]);

  const filteredTenants = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return tenants.filter((tenant) => {
      const fullName = getTenantName(tenant).toLowerCase();

      const matchesSearch =
        !searchText ||
        String(tenant?.id ?? "")
          .toLowerCase()
          .includes(searchText) ||
        fullName.includes(searchText) ||
        String(tenant?.email ?? "")
          .toLowerCase()
          .includes(searchText) ||
        String(tenant?.phone ?? "")
          .toLowerCase()
          .includes(searchText) ||
        String(tenant?.propertyName ?? "")
          .toLowerCase()
          .includes(searchText);

      const matchesStatus =
        statusFilter === "ALL" ||
        String(tenant?.status ?? "").toUpperCase() === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [tenants, search, statusFilter]);

  const stats = useMemo(() => {
    const active = tenants.filter(
      (tenant) =>
        String(tenant?.status ?? "").toUpperCase() === "ACTIVE",
    ).length;

    const inactive = tenants.filter(
      (tenant) =>
        String(tenant?.status ?? "").toUpperCase() === "INACTIVE",
    ).length;

    return {
      total: tenants.length,
      active,
      inactive,
    };
  }, [tenants]);

  const handleClearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
  };

  const hasActiveFilters = search.trim() !== "" || statusFilter !== "ALL";

  const renderTenantCard = (tenant) => {
    const status = String(tenant?.status ?? "UNKNOWN").toUpperCase();

    return (
      <article className="tenant-card" key={tenant.id}>
        <div className="tenant-card-header">
          <div className="tenant-avatar">
            {getInitials(tenant)}
          </div>

          <div className="tenant-card-heading">
            <h3 title={getTenantName(tenant)}>
              {getTenantName(tenant)}
            </h3>

            <span className="tenant-id">
              Tenant #{tenant.id}
            </span>
          </div>

          <span
            className={`tenant-status ${status.toLowerCase()}`}
          >
            <span className="tenant-status-dot" />
            {status}
          </span>
        </div>

        <div className="tenant-card-body">
          <div className="tenant-info">
            <span className="tenant-info-icon">
              <Mail size={15} />
            </span>

            <div className="tenant-info-content">
              <span>Email address</span>
              <strong title={tenant.email || ""}>
                {tenant.email || "Not provided"}
              </strong>
            </div>
          </div>

          <div className="tenant-info">
            <span className="tenant-info-icon">
              <Phone size={15} />
            </span>

            <div className="tenant-info-content">
              <span>Phone number</span>
              <strong>{tenant.phone || "Not provided"}</strong>
            </div>
          </div>

          <div className="tenant-info">
            <span className="tenant-info-icon">
              <Building2 size={15} />
            </span>

            <div className="tenant-info-content">
              <span>Property</span>
              <strong title={tenant.propertyName || ""}>
                {tenant.propertyName || "Not assigned"}
              </strong>
            </div>
          </div>
        </div>

        <div className="tenant-card-actions">
          <button
            type="button"
            className="tenant-action-btn tenant-view-btn"
            onClick={() => navigate(`/tenants/${tenant.id}`)}
            aria-label={`View ${getTenantName(tenant)}`}
          >
            <Eye size={16} />
            View Details
          </button>

          <button
            type="button"
            className="tenant-action-btn tenant-edit-btn"
            onClick={() => navigate(`/tenants/${tenant.id}/edit`)}
            aria-label={`Edit ${getTenantName(tenant)}`}
          >
            <Pencil size={15} />
            Edit
          </button>
        </div>
      </article>
    );
  };

  if (loading) {
    return (
      <div className="tenants-page">
        <div className="tenants-loading" role="status">
          <Loader2 size={28} className="tenant-spinner" />
          <span>Loading tenants...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="tenants-page">
      <header className="tenants-header">
        <div className="tenants-heading-content">
          <div className="tenants-heading-icon">
            <Users size={23} />
          </div>

          <div>
            <h1>Tenants</h1>
            <p>
              Manage tenant profiles and their rental information.
            </p>
          </div>
        </div>

        <div className="tenants-header-actions">
          <button
            type="button"
            className="tenant-refresh-btn"
            onClick={() => loadTenants(true)}
            disabled={refreshing}
            aria-label="Refresh tenants"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "tenant-spinner" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            className="tenant-create-btn"
            onClick={() => navigate("/tenants/new")}
          >
            <UserPlus size={17} />
            Add Tenant
          </button>
        </div>
      </header>

      {error && (
        <div className="tenant-error" role="alert">
          <div className="tenant-error-message">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>

          <button
            type="button"
            onClick={() => loadTenants(true)}
            disabled={refreshing}
          >
            Retry
          </button>
        </div>
      )}

      <section className="tenant-stats-grid">
        <div className="tenant-stat-card">
          <div className="tenant-stat-icon total">
            <Users size={20} />
          </div>

          <div className="tenant-stat-content">
            <span>Total Tenants</span>
            <strong>{stats.total.toLocaleString("en-IN")}</strong>
          </div>
        </div>

        <div className="tenant-stat-card">
          <div className="tenant-stat-icon active">
            <CheckCircle2 size={20} />
          </div>

          <div className="tenant-stat-content">
            <span>Active Tenants</span>
            <strong>{stats.active.toLocaleString("en-IN")}</strong>
          </div>
        </div>

        <div className="tenant-stat-card">
          <div className="tenant-stat-icon inactive">
            <UserX size={20} />
          </div>

          <div className="tenant-stat-content">
            <span>Inactive Tenants</span>
            <strong>{stats.inactive.toLocaleString("en-IN")}</strong>
          </div>
        </div>
      </section>

      <section className="tenant-list-section">
        <div className="tenant-list-toolbar">
          <div className="tenant-list-title">
            <h2>All Tenants</h2>
            <span>
              {filteredTenants.length}{" "}
              {filteredTenants.length === 1 ? "tenant" : "tenants"}
            </span>
          </div>

          <div className="tenant-filters">
            <div className="tenant-search">
              <Search size={17} />

              <input
                type="search"
                placeholder="Search name, email, phone or property..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search tenants"
              />

              {search && (
                <button
                  type="button"
                  className="tenant-search-clear"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <select
              className="tenant-status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter tenants by status"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>

        {filteredTenants.length > 0 ? (
          <div className="tenant-grid">
            {filteredTenants.map(renderTenantCard)}
          </div>
        ) : (
          <div className="tenant-empty">
            <div className="tenant-empty-icon">
              {hasActiveFilters ? (
                <Search size={27} />
              ) : (
                <Users size={27} />
              )}
            </div>

            <h3>
              {hasActiveFilters
                ? "No matching tenants"
                : "No tenants added yet"}
            </h3>

            <p>
              {hasActiveFilters
                ? "Try a different search term or clear your filters."
                : "Add your first tenant to start managing rental information."}
            </p>

            {hasActiveFilters ? (
              <button
                type="button"
                className="tenant-clear-filters-btn"
                onClick={handleClearFilters}
              >
                <X size={16} />
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                className="tenant-create-btn"
                onClick={() => navigate("/tenants/new")}
              >
                <UserPlus size={17} />
                Add Your First Tenant
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default Tenants;
