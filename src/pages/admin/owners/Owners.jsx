
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  getOwners,
  updateOwnerStatus,
} from "../../../services/adminOwnerService";
import "./Owners.css";

const PAGE_SIZE_OPTIONS = [10, 20, 50];

const getErrorMessage = (error, fallback) => {
  if (error?.response?.status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (error?.response?.status === 403) {
    return "You do not have permission to perform this action.";
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

const extractOwners = (response) => {
  if (response?.success === false) {
    throw new Error(response.message || "Failed to load owners.");
  }

  let payload = response?.data ?? response;

  if (payload?.success === false) {
    throw new Error(payload.message || "Failed to load owners.");
  }

  if (payload?.data !== undefined) {
    payload = payload.data;
  }

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.content)) return payload.content;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.owners)) return payload.owners;

  return [];
};

const getOwnerName = (owner) =>
  `${owner?.firstName || ""} ${owner?.lastName || ""}`.trim() ||
  "Unnamed Owner";

const getInitials = (owner) => {
  const name = getOwnerName(owner);
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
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

const Owners = () => {
  const navigate = useNavigate();

  const [owners, setOwners] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedOwner, setSelectedOwner] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [updating, setUpdating] = useState(false);

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);
  const updatingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  const loadOwners = useCallback(async (isRefresh = false) => {
    const requestId = ++requestIdRef.current;

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setInitialLoading(true);
    }

    setError("");
    setSuccessMessage("");

    try {
      const response = await getOwners();
      const records = extractOwners(response);

      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      setOwners(records);
    } catch (err) {
      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      setError(getErrorMessage(err, "Unable to load owners."));
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setInitialLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    loadOwners();
  }, [loadOwners]);

  const filteredOwners = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return owners.filter((owner) => {
      const fullName = getOwnerName(owner).toLowerCase();
      const email = String(owner?.email || "").toLowerCase();
      const phone = String(owner?.phone || "").toLowerCase();
      const organization = String(
        owner?.organizationName || "",
      ).toLowerCase();

      const matchesSearch =
        !searchText ||
        fullName.includes(searchText) ||
        email.includes(searchText) ||
        phone.includes(searchText) ||
        organization.includes(searchText);

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && owner?.enabled === true) ||
        (statusFilter === "INACTIVE" && owner?.enabled === false);

      return matchesSearch && matchesStatus;
    });
  }, [owners, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredOwners.length / pageSize),
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedOwners = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize;
    return filteredOwners.slice(startIndex, startIndex + pageSize);
  }, [filteredOwners, safePage, pageSize]);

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
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const summary = useMemo(() => {
    const active = owners.filter((owner) => owner?.enabled === true).length;
    const inactive = owners.filter(
      (owner) => owner?.enabled === false,
    ).length;

    return {
      total: owners.length,
      active,
      inactive,
    };
  }, [owners]);

  const openStatusModal = (owner) => {
    setError("");
    setSuccessMessage("");
    setSelectedOwner(owner);
    setShowModal(true);
  };

  const closeModal = () => {
    if (updatingRef.current) return;

    setShowModal(false);
    setSelectedOwner(null);
  };

  const handleStatusChange = async () => {
    if (!selectedOwner || updatingRef.current) return;

    updatingRef.current = true;
    setUpdating(true);
    setError("");
    setSuccessMessage("");

    const ownerId = selectedOwner.id;
    const newStatus = !selectedOwner.enabled;

    try {
      const response = await updateOwnerStatus(ownerId, newStatus);

      if (response?.success === false) {
        throw new Error(
          response.message || "Failed to update owner status.",
        );
      }

      if (!mountedRef.current) return;

      setOwners((currentOwners) =>
        currentOwners.map((owner) =>
          owner.id === ownerId
            ? { ...owner, enabled: newStatus }
            : owner,
        ),
      );

      setSuccessMessage(
        `${getOwnerName(selectedOwner)} has been ${
          newStatus ? "enabled" : "disabled"
        } successfully.`,
      );

      setShowModal(false);
      setSelectedOwner(null);
    } catch (err) {
      if (mountedRef.current) {
        setError(
          getErrorMessage(err, "Failed to update owner status."),
        );
      }
    } finally {
      updatingRef.current = false;

      if (mountedRef.current) {
        setUpdating(false);
      }
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setCurrentPage(1);
  };

  const renderStatus = (owner) => (
    <span
      className={`owner-status ${
        owner?.enabled ? "is-active" : "is-inactive"
      }`}
    >
      <span className="owner-status-dot" />
      {owner?.enabled ? "Active" : "Inactive"}
    </span>
  );

  const renderActions = (owner, mobile = false) => (
    <div className={mobile ? "owner-mobile-actions" : "owner-actions"}>
      <button
        type="button"
        className="owner-action-view"
        onClick={() => navigate(`/admin/owners/${owner.id}`)}
      >
        View {mobile ? "Details" : ""}
      </button>

      <button
        type="button"
        className={
          owner?.enabled
            ? "owner-action-disable"
            : "owner-action-enable"
        }
        onClick={() => openStatusModal(owner)}
      >
        {owner?.enabled ? "Disable" : "Enable"}
      </button>
    </div>
  );

  const renderPagination = () => {
    const firstItem =
      filteredOwners.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
    const lastItem = Math.min(
      safePage * pageSize,
      filteredOwners.length,
    );

    return (
      <div className="owners-pagination">
        <p className="owners-pagination-info">
          Showing <strong>{firstItem}–{lastItem}</strong> of{" "}
          <strong>{filteredOwners.length}</strong> owners
        </p>

        <div className="owners-pagination-controls">
          <label className="owners-page-size">
            <span>Rows per page</span>
            <select
              value={pageSize}
              onChange={(event) =>
                setPageSize(Number(event.target.value))
              }
              aria-label="Rows per page"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="owners-page-button"
            onClick={() =>
              setCurrentPage((page) => Math.max(1, page - 1))
            }
            disabled={safePage === 1}
            aria-label="Previous page"
          >
            ‹
          </button>

          {pageNumbers.map((page) => (
            <button
              type="button"
              key={page}
              className={`owners-page-button ${
                safePage === page ? "is-current" : ""
              }`}
              onClick={() => setCurrentPage(page)}
              aria-label={`Page ${page}`}
              aria-current={safePage === page ? "page" : undefined}
            >
              {page}
            </button>
          ))}

          <button
            type="button"
            className="owners-page-button"
            onClick={() =>
              setCurrentPage((page) => Math.min(totalPages, page + 1))
            }
            disabled={safePage === totalPages}
            aria-label="Next page"
          >
            ›
          </button>
        </div>
      </div>
    );
  };

  if (initialLoading) {
    return (
      <main className="owners-page">
        <div className="owners-header">
          <div>
            <div className="owners-skeleton-title" />
            <div className="owners-skeleton-subtitle" />
          </div>
          <div className="owners-skeleton-button" />
        </div>

        <div className="owners-summary">
          {[1, 2, 3].map((item) => (
            <div className="owner-summary-card" key={item}>
              <div className="owners-skeleton-label" />
              <div className="owners-skeleton-value" />
            </div>
          ))}
        </div>

        <div className="owners-skeleton-table" />
      </main>
    );
  }

  return (
    <main className="owners-page">
      <header className="owners-header">
        <div className="owners-heading">
          <span className="owners-eyebrow">SUPER ADMIN / MANAGEMENT</span>
          <h1>Owners</h1>
          <p>
            Manage owner accounts, organization access, and account status.
          </p>
        </div>

        <button
          type="button"
          className="owners-create-button"
          onClick={() => navigate("/admin/owners/new")}
        >
          <span aria-hidden="true">＋</span>
          Create Owner
        </button>
      </header>

      {error && (
        <div className="owners-alert owners-alert-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadOwners(true)}
            disabled={refreshing}
          >
            Retry
          </button>
        </div>
      )}

      {successMessage && (
        <div className="owners-alert owners-alert-success" role="status">
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss success message"
          >
            ×
          </button>
        </div>
      )}

      <section className="owners-summary" aria-label="Owner statistics">
        <article className="owner-summary-card">
          <div className="owner-summary-top">
            <span className="owner-summary-label">Total Owners</span>
            <span className="owner-summary-icon total-icon">O</span>
          </div>
          <strong className="owner-summary-value">{summary.total}</strong>
          <span className="owner-summary-caption">
            Registered owner accounts
          </span>
        </article>

        <article className="owner-summary-card">
          <div className="owner-summary-top">
            <span className="owner-summary-label">Active Owners</span>
            <span className="owner-summary-icon active-icon">✓</span>
          </div>
          <strong className="owner-summary-value">{summary.active}</strong>
          <span className="owner-summary-caption">
            Accounts currently enabled
          </span>
        </article>

        <article className="owner-summary-card">
          <div className="owner-summary-top">
            <span className="owner-summary-label">Inactive Owners</span>
            <span className="owner-summary-icon inactive-icon">—</span>
          </div>
          <strong className="owner-summary-value">{summary.inactive}</strong>
          <span className="owner-summary-caption">
            Accounts currently disabled
          </span>
        </article>
      </section>

      <section className="owners-content-card">
        <div className="owners-content-heading">
          <div>
            <h2>Owner Directory</h2>
            <p>Search, review, and manage registered owners.</p>
          </div>

          <button
            type="button"
            className="owners-refresh-button"
            onClick={() => loadOwners(true)}
            disabled={refreshing}
          >
            <span className={refreshing ? "owners-refreshing" : ""}>
              ↻
            </span>
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="owners-filters">
          <label className="owners-search">
            <span className="owners-search-icon" aria-hidden="true">
              ⌕
            </span>
            <input
              type="search"
              placeholder="Search name, email, phone or organization"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search owners"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </label>

          <label className="owners-status-filter">
            <span>Status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter owners by status"
            >
              <option value="ALL">All owners</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </label>
        </div>

        {filteredOwners.length === 0 ? (
          <div className="owners-empty">
            <div className="owners-empty-icon" aria-hidden="true">
              ◯
            </div>
            <h3>
              {owners.length === 0
                ? "No owners yet"
                : "No matching owners"}
            </h3>
            <p>
              {owners.length === 0
                ? "Create an owner account to get started."
                : "Try a different search term or update your status filter."}
            </p>

            {owners.length === 0 ? (
              <button
                type="button"
                className="owners-create-button"
                onClick={() => navigate("/admin/owners/new")}
              >
                ＋ Create Owner
              </button>
            ) : (
              <button
                type="button"
                className="owners-clear-button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="owners-table-wrap">
              <table className="owners-table">
                <thead>
                  <tr>
                    <th>Owner</th>
                    <th>Contact</th>
                    <th>Organization</th>
                    <th>Plan</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th className="owners-actions-heading">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedOwners.map((owner) => (
                    <tr key={owner.id}>
                      <td>
                        <div className="owner-identity">
                          <div className="owner-avatar">
                            {getInitials(owner) || "O"}
                          </div>
                          <div className="owner-identity-text">
                            <strong>{getOwnerName(owner)}</strong>
                            <span>ID: {owner.id ?? "—"}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="owner-contact">
                          <span>{owner.email || "—"}</span>
                          <small>{owner.phone || "No phone added"}</small>
                        </div>
                      </td>

                      <td>
                        <div className="owner-organization">
                          <strong>{owner.organizationName || "—"}</strong>
                          {owner.organizationId && (
                            <small>Org ID: {owner.organizationId}</small>
                          )}
                        </div>
                      </td>

                      <td>
                        <span className="owner-plan-badge">
                          {owner.planName || "Free Plan"}
                        </span>
                      </td>

                      <td>{renderStatus(owner)}</td>
                      <td className="owner-date">
                        {formatDate(owner.createdAt)}
                      </td>
                      <td>{renderActions(owner)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="owners-mobile-list">
              {paginatedOwners.map((owner) => (
                <article className="owner-mobile-card" key={owner.id}>
                  <div className="owner-mobile-top">
                    <div className="owner-identity">
                      <div className="owner-avatar">
                        {getInitials(owner) || "O"}
                      </div>
                      <div className="owner-identity-text">
                        <strong>{getOwnerName(owner)}</strong>
                        <span>ID: {owner.id ?? "—"}</span>
                      </div>
                    </div>
                    {renderStatus(owner)}
                  </div>

                  <div className="owner-mobile-details">
                    <div>
                      <span>Email</span>
                      <strong>{owner.email || "—"}</strong>
                    </div>
                    <div>
                      <span>Phone</span>
                      <strong>{owner.phone || "—"}</strong>
                    </div>
                    <div>
                      <span>Organization</span>
                      <strong>{owner.organizationName || "—"}</strong>
                    </div>
                    <div>
                      <span>Plan</span>
                      <strong>{owner.planName || "Free Plan"}</strong>
                    </div>
                    <div>
                      <span>Created</span>
                      <strong>{formatDate(owner.createdAt)}</strong>
                    </div>
                  </div>

                  {renderActions(owner, true)}
                </article>
              ))}
            </div>

            {renderPagination()}
          </>
        )}
      </section>

      {showModal && selectedOwner && (
        <div
          className="owner-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            className="owner-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="owner-modal-title"
          >
            <div
              className={`owner-modal-icon ${
                selectedOwner.enabled ? "warning" : "positive"
              }`}
            >
              {selectedOwner.enabled ? "!" : "✓"}
            </div>

            <h2 id="owner-modal-title">
              {selectedOwner.enabled ? "Disable owner?" : "Enable owner?"}
            </h2>

            <p>
              Are you sure you want to{" "}
              {selectedOwner.enabled ? "disable" : "enable"}{" "}
              <strong>{getOwnerName(selectedOwner)}</strong>?
            </p>

            {selectedOwner.enabled && (
              <div className="owner-modal-warning">
                This owner will no longer be able to log in while the account
                is disabled.
              </div>
            )}

            <div className="owner-modal-actions">
              <button
                type="button"
                className="owner-modal-cancel"
                onClick={closeModal}
                disabled={updating}
              >
                Cancel
              </button>

              <button
                type="button"
                className={
                  selectedOwner.enabled
                    ? "owner-modal-confirm-disable"
                    : "owner-modal-confirm-enable"
                }
                onClick={handleStatusChange}
                disabled={updating}
              >
                {updating
                  ? "Updating..."
                  : selectedOwner.enabled
                    ? "Disable Owner"
                    : "Enable Owner"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
};

export default Owners;
