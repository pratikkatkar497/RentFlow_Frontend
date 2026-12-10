
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ShieldCheck,
  UserPlus,
  RefreshCw,
  UserCheck,
  UserX,
  Loader2,
  X,
  Search,
  Users,
  Mail,
  Phone,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  createAdmin,
  getAdmins,
  updateAdminStatus,
} from "../../../services/adminManagementService";
import "./AdminManagement.css";

const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
};

const PAGE_SIZES = [10, 20, 50];

const getErrorMessage = (error, fallback) => {
  const status = error?.response?.status;

  if (status === 401) return "Your session has expired. Please log in again.";
  if (status === 403) return "You do not have permission to perform this action.";
  if (status === 409) {
    return error?.response?.data?.message || "An account with these details already exists.";
  }

  return error?.response?.data?.message || error?.message || fallback;
};

const extractAdmins = (response) => {
  if (response?.success === false) {
    throw new Error(response.message || "Unable to load admins.");
  }

  let payload = response?.data ?? response;

  if (payload?.success === false) {
    throw new Error(payload.message || "Unable to load admins.");
  }

  if (payload?.data !== undefined) payload = payload.data;

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.content)) return payload.content;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.admins)) return payload.admins;

  return [];
};

const getAdminName = (admin) =>
  `${admin?.firstName || ""} ${admin?.lastName || ""}`.trim() ||
  "Administrator";

const getInitials = (admin) => {
  const first = admin?.firstName?.trim()?.[0] || "";
  const last = admin?.lastName?.trim()?.[0] || "";
  return `${first}${last}`.toUpperCase() || admin?.email?.[0]?.toUpperCase() || "A";
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function AdminManagement() {
  const [admins, setAdmins] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingId, setChangingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedAdmin, setSelectedAdmin] = useState(null);

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);
  const savingRef = useRef(false);
  const changingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  const loadAdmins = useCallback(async (isRefresh = false) => {
    const requestId = ++requestIdRef.current;

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await getAdmins();
      const records = extractAdmins(response);

      if (!mountedRef.current || requestId !== requestIdRef.current) return;

      setAdmins(records);
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      setError(getErrorMessage(err, "Unable to load administrators."));
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleCreateAdmin = async (event) => {
    event.preventDefault();

    if (savingRef.current) return;

    const payload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      password: form.password,
    };

    if (!payload.firstName || !payload.lastName || !payload.email || !payload.phone || !payload.password) {
      setError("Please complete all required fields.");
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await createAdmin(payload);

      if (response?.success === false) {
        throw new Error(response.message || "Unable to create admin.");
      }

      if (!mountedRef.current) return;

      setForm(INITIAL_FORM);
      setShowForm(false);
      setSuccess("Admin account created successfully.");

      await loadAdmins(true);
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err, "Unable to create admin."));
      }
    } finally {
      savingRef.current = false;
      if (mountedRef.current) setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!selectedAdmin || changingRef.current) return;

    changingRef.current = true;
    setChangingId(selectedAdmin.id);
    setError("");
    setSuccess("");

    const adminId = selectedAdmin.id;
    const nextEnabled = !selectedAdmin.enabled;

    try {
      const response = await updateAdminStatus(adminId, nextEnabled);

      if (response?.success === false) {
        throw new Error(response.message || "Unable to update admin status.");
      }

      if (!mountedRef.current) return;

      setAdmins((current) =>
        current.map((admin) =>
          admin.id === adminId ? { ...admin, enabled: nextEnabled } : admin,
        ),
      );

      setSuccess(
        `${getAdminName(selectedAdmin)} has been ${nextEnabled ? "activated" : "deactivated"} successfully.`,
      );
      setSelectedAdmin(null);
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err, "Unable to update admin status."));
      }
    } finally {
      changingRef.current = false;
      if (mountedRef.current) setChangingId(null);
    }
  };

  const filteredAdmins = useMemo(() => {
    const query = search.trim().toLowerCase();

    return admins.filter((admin) => {
      const name = getAdminName(admin).toLowerCase();
      const email = String(admin?.email || "").toLowerCase();
      const phone = String(admin?.phone || "").toLowerCase();
      const role = String(admin?.role || "ADMIN").toLowerCase();

      const matchesSearch =
        !query ||
        name.includes(query) ||
        email.includes(query) ||
        phone.includes(query) ||
        role.includes(query);

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && admin.enabled === true) ||
        (statusFilter === "INACTIVE" && admin.enabled === false);

      return matchesSearch && matchesStatus;
    });
  }, [admins, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAdmins.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedAdmins = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredAdmins.slice(start, start + pageSize);
  }, [filteredAdmins, safePage, pageSize]);

  const pageNumbers = useMemo(() => {
    const start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + 4);
    const adjustedStart = Math.max(1, end - 4);

    return Array.from(
      { length: end - adjustedStart + 1 },
      (_, index) => adjustedStart + index,
    );
  }, [safePage, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const stats = useMemo(() => {
    const active = admins.filter((admin) => admin.enabled === true).length;
    const inactive = admins.filter((admin) => admin.enabled === false).length;

    return { total: admins.length, active, inactive };
  }, [admins]);

  const closeCreateForm = () => {
    if (savingRef.current) return;
    setShowForm(false);
    setForm(INITIAL_FORM);
    setError("");
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setCurrentPage(1);
  };

  const renderStatus = (admin) => (
    <span className={`am-status ${admin.enabled ? "is-active" : "is-inactive"}`}>
      <span className="am-status-dot" />
      {admin.enabled ? "Active" : "Inactive"}
    </span>
  );

  const renderAdminActions = (admin, mobile = false) => (
    <button
      type="button"
      className={`am-button am-action-button ${
        admin.enabled ? "am-deactivate" : "am-activate"
      }`}
      onClick={() => setSelectedAdmin(admin)}
      disabled={changingId !== null}
    >
      {admin.enabled ? <UserX size={15} /> : <UserCheck size={15} />}
      {admin.enabled ? "Deactivate" : "Activate"}
    </button>
  );

  const renderPagination = () => {
    const first = filteredAdmins.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
    const last = Math.min(safePage * pageSize, filteredAdmins.length);

    return (
      <div className="am-pagination">
        <p>
          Showing <strong>{first}–{last}</strong> of{" "}
          <strong>{filteredAdmins.length}</strong> administrators
        </p>

        <div className="am-pagination-controls">
          <label className="am-page-size">
            <span>Rows per page</span>
            <select
              value={pageSize}
              onChange={(event) => setPageSize(Number(event.target.value))}
              aria-label="Rows per page"
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="am-page-button"
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            disabled={safePage === 1}
            aria-label="Previous page"
          >
            ‹
          </button>

          {pageNumbers.map((page) => (
            <button
              type="button"
              key={page}
              className={`am-page-button ${safePage === page ? "is-current" : ""}`}
              onClick={() => setCurrentPage(page)}
              aria-current={safePage === page ? "page" : undefined}
            >
              {page}
            </button>
          ))}

          <button
            type="button"
            className="am-page-button"
            onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
            disabled={safePage === totalPages}
            aria-label="Next page"
          >
            ›
          </button>
        </div>
      </div>
    );
  };

  return (
    <main className="admin-management-page">
      <header className="admin-management-header">
        <div className="am-heading-copy">
          <span className="admin-management-eyebrow">PLATFORM CONTROL</span>
          <h1>Admin Management</h1>
          <p>Create administrator accounts and manage their access to RentFlow.</p>
        </div>

        <div className="admin-management-header-actions">
          <button
            type="button"
            className="am-button am-button-secondary"
            onClick={() => loadAdmins(true)}
            disabled={refreshing}
          >
            <RefreshCw size={16} className={refreshing ? "am-spin" : ""} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          <button
            type="button"
            className="am-button am-button-primary"
            onClick={() => {
              if (showForm) {
                closeCreateForm();
              } else {
                setShowForm(true);
                setError("");
                setSuccess("");
              }
            }}
          >
            {showForm ? <X size={17} /> : <UserPlus size={17} />}
            {showForm ? "Cancel" : "Create Admin"}
          </button>
        </div>
      </header>

      {error && (
        <div className="am-alert am-alert-error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
          <button type="button" aria-label="Dismiss error" onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="am-alert am-alert-success" role="status">
          <CheckCircle2 size={17} />
          <span>{success}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <section className="am-stats" aria-label="Administrator statistics">
        <article className="am-stat-card">
          <span className="am-stat-icon">
            <ShieldCheck size={20} />
          </span>
          <div>
            <span>Total admins</span>
            <strong>{stats.total}</strong>
            <small>Registered administrators</small>
          </div>
        </article>

        <article className="am-stat-card">
          <span className="am-stat-icon am-stat-active">
            <UserCheck size={20} />
          </span>
          <div>
            <span>Active admins</span>
            <strong>{stats.active}</strong>
            <small>Accounts currently enabled</small>
          </div>
        </article>

        <article className="am-stat-card">
          <span className="am-stat-icon am-stat-inactive">
            <UserX size={20} />
          </span>
          <div>
            <span>Inactive admins</span>
            <strong>{stats.inactive}</strong>
            <small>Accounts currently disabled</small>
          </div>
        </article>
      </section>

      {showForm && (
        <section className="am-panel am-create-panel">
          <div className="am-panel-heading">
            <div>
              <span className="am-section-eyebrow">NEW ACCOUNT</span>
              <h2>Create administrator</h2>
              <p>The new account will receive the ADMIN role.</p>
            </div>
            <span className="am-role">ADMIN</span>
          </div>

          <form onSubmit={handleCreateAdmin}>
            <div className="am-form-grid">
              <label>
                First name <span className="am-required">*</span>
                <input
                  name="firstName"
                  value={form.firstName}
                  onChange={handleInputChange}
                  maxLength={50}
                  autoComplete="given-name"
                  placeholder="Enter first name"
                  required
                />
              </label>

              <label>
                Last name <span className="am-required">*</span>
                <input
                  name="lastName"
                  value={form.lastName}
                  onChange={handleInputChange}
                  maxLength={50}
                  autoComplete="family-name"
                  placeholder="Enter last name"
                  required
                />
              </label>

              <label>
                Email address <span className="am-required">*</span>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleInputChange}
                  maxLength={100}
                  autoComplete="email"
                  placeholder="admin@example.com"
                  required
                />
              </label>

              <label>
                Phone number <span className="am-required">*</span>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleInputChange}
                  inputMode="numeric"
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  title="Enter a valid 10-digit Indian mobile number."
                  autoComplete="tel"
                  placeholder="10-digit mobile number"
                  required
                />
              </label>

              <label className="am-full-width">
                Temporary password <span className="am-required">*</span>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleInputChange}
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  placeholder="Create a temporary password"
                  required
                />
                <small>
                  Use at least 8 characters. Share credentials securely with the new administrator.
                </small>
              </label>
            </div>

            <div className="am-form-actions">
              <button
                type="button"
                className="am-button am-button-secondary"
                onClick={closeCreateForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="am-button am-button-primary"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 size={16} className="am-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <UserPlus size={16} />
                    Create Admin
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="am-panel">
        <div className="am-panel-heading">
          <div>
            <span className="am-section-eyebrow">ACCESS CONTROL</span>
            <h2>Administrators</h2>
            <p>Only accounts with the ADMIN role are listed here.</p>
          </div>
          <span className="am-count">{admins.length} total</span>
        </div>

        <div className="am-toolbar">
          <label className="am-search">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email or phone"
              aria-label="Search administrators"
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
                <X size={15} />
              </button>
            )}
          </label>

          <label className="am-filter">
            <span>Status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter administrators by status"
            >
              <option value="ALL">All admins</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </label>
        </div>

        {loading ? (
          <div className="am-state">
            <Loader2 size={27} className="am-spin" />
            <p>Loading administrators...</p>
          </div>
        ) : filteredAdmins.length === 0 ? (
          <div className="am-empty">
            <span className="am-empty-icon">
              <Users size={27} />
            </span>
            <h3>{admins.length === 0 ? "No administrators yet" : "No matching administrators"}</h3>
            <p>
              {admins.length === 0
                ? "Create an admin account to delegate platform administration."
                : "Try another search term or change the status filter."}
            </p>
            {admins.length === 0 ? (
              <button
                type="button"
                className="am-button am-button-primary"
                onClick={() => setShowForm(true)}
              >
                <UserPlus size={16} />
                Create first admin
              </button>
            ) : (
              <button type="button" className="am-button am-button-secondary" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="am-table-wrapper">
              <table className="am-table">
                <thead>
                  <tr>
                    <th>Administrator</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th className="am-actions-heading">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedAdmins.map((admin) => (
                    <tr key={admin.id}>
                      <td>
                        <div className="am-person">
                          <span className="am-avatar">{getInitials(admin)}</span>
                          <div>
                            <strong>{getAdminName(admin)}</strong>
                            <span>{admin.email || "No email available"}</span>
                          </div>
                        </div>
                      </td>
                      <td>{admin.phone || "—"}</td>
                      <td><span className="am-role">{admin.role || "ADMIN"}</span></td>
                      <td>{renderStatus(admin)}</td>
                      <td>{formatDate(admin.createdAt)}</td>
                      <td className="am-actions-cell">{renderAdminActions(admin)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="am-mobile-list">
              {paginatedAdmins.map((admin) => (
                <article className="am-mobile-card" key={admin.id}>
                  <div className="am-mobile-card-top">
                    <div className="am-person">
                      <span className="am-avatar">{getInitials(admin)}</span>
                      <div>
                        <strong>{getAdminName(admin)}</strong>
                        <span>{admin.email || "No email available"}</span>
                      </div>
                    </div>
                    {renderStatus(admin)}
                  </div>

                  <div className="am-mobile-details">
                    <div>
                      <span><Phone size={13} /> Phone</span>
                      <strong>{admin.phone || "—"}</strong>
                    </div>
                    <div>
                      <span><ShieldCheck size={13} /> Role</span>
                      <strong>{admin.role || "ADMIN"}</strong>
                    </div>
                    <div>
                      <span><CalendarDays size={13} /> Created</span>
                      <strong>{formatDate(admin.createdAt)}</strong>
                    </div>
                  </div>

                  <div className="am-mobile-actions">
                    {renderAdminActions(admin, true)}
                  </div>
                </article>
              ))}
            </div>

            {renderPagination()}
          </>
        )}
      </section>

      {selectedAdmin && (
        <div
          className="am-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !changingRef.current) {
              setSelectedAdmin(null);
            }
          }}
        >
          <section
            className="am-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="am-confirm-title"
          >
            <div className={`am-modal-icon ${selectedAdmin.enabled ? "warning" : "positive"}`}>
              {selectedAdmin.enabled ? <UserX size={23} /> : <UserCheck size={23} />}
            </div>

            <h2 id="am-confirm-title">
              {selectedAdmin.enabled ? "Deactivate administrator?" : "Activate administrator?"}
            </h2>

            <p>
              Are you sure you want to {selectedAdmin.enabled ? "deactivate" : "activate"}{" "}
              <strong>{getAdminName(selectedAdmin)}</strong>?
            </p>

            {selectedAdmin.enabled && (
              <div className="am-modal-warning">
                This administrator will lose access to the admin portal while the account is inactive.
              </div>
            )}

            <div className="am-modal-actions">
              <button
                type="button"
                className="am-button am-button-secondary"
                onClick={() => setSelectedAdmin(null)}
                disabled={changingId !== null}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`am-button ${selectedAdmin.enabled ? "am-modal-danger" : "am-modal-success"}`}
                onClick={handleToggleStatus}
                disabled={changingId !== null}
              >
                {changingId === selectedAdmin.id ? (
                  <><Loader2 size={15} className="am-spin" /> Updating...</>
                ) : selectedAdmin.enabled ? "Deactivate Admin" : "Activate Admin"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
