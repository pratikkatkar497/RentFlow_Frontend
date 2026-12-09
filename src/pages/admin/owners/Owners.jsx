import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getOwners,
  updateOwnerStatus,
} from "../../../services/adminOwnerService";
import "./Owners.css";

const PAGE_SIZE_OPTIONS = [10, 20, 50];

const Owners = () => {
  const navigate = useNavigate();

  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedOwner, setSelectedOwner] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [updating, setUpdating] = useState(false);

  const loadOwners = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getOwners();

      if (response?.success === false) {
        throw new Error(response.message || "Failed to load owners.");
      }

      setOwners(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      if (err.response?.status === 401) {
        setError("Your session has expired. Please login again.");
      } else if (err.response?.status === 403) {
        setError("You do not have permission to view owners.");
      } else {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load owners.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOwners();
  }, [loadOwners]);

  const filteredOwners = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return owners.filter((owner) => {
      const fullName =
        `${owner.firstName || ""} ${owner.lastName || ""}`.toLowerCase();
      const email = (owner.email || "").toLowerCase();
      const phone = String(owner.phone || "").toLowerCase();
      const organization = (owner.organizationName || "").toLowerCase();

      const matchesSearch =
        !searchText ||
        fullName.includes(searchText) ||
        email.includes(searchText) ||
        phone.includes(searchText) ||
        organization.includes(searchText);

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && owner.enabled === true) ||
        (statusFilter === "INACTIVE" && owner.enabled === false);

      return matchesSearch && matchesStatus;
    });
  }, [owners, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredOwners.length / pageSize));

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

  const totalOwners = owners.length;
  const activeOwners = owners.filter((owner) => owner.enabled === true).length;
  const inactiveOwners = owners.filter(
    (owner) => owner.enabled === false,
  ).length;

  const handleStatusClick = (owner) => {
    setError("");
    setSelectedOwner(owner);
    setShowModal(true);
  };

  const closeModal = () => {
    if (updating) return;
    setShowModal(false);
    setSelectedOwner(null);
  };

  const handleStatusChange = async () => {
    if (!selectedOwner || updating) return;

    try {
      setUpdating(true);
      setError("");

      const newStatus = !selectedOwner.enabled;
      const response = await updateOwnerStatus(selectedOwner.id, newStatus);

      if (response?.success === false) {
        throw new Error(response.message || "Failed to update owner status.");
      }

      setOwners((currentOwners) =>
        currentOwners.map((owner) =>
          owner.id === selectedOwner.id
            ? { ...owner, enabled: newStatus }
            : owner,
        ),
      );

      setShowModal(false);
      setSelectedOwner(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to update owner status.",
      );
    } finally {
      setUpdating(false);
    }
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

  const getOwnerName = (owner) =>
    `${owner.firstName || ""} ${owner.lastName || ""}`.trim() ||
    "Unnamed Owner";

  const renderStatus = (owner) => (
    <span
      className={
        owner.enabled ? "status-badge active" : "status-badge inactive"
      }
    >
      {owner.enabled ? "Active" : "Inactive"}
    </span>
  );

  const renderOwnerActions = (owner, mobile = false) => (
    <div className={mobile ? "mobile-owner-actions" : "owner-actions"}>
      <button
        type="button"
        className="view-button"
        onClick={() => navigate(`/admin/owners/${owner.id}`)}
      >
        {mobile ? "View Details" : "View"}
      </button>

      <button
        type="button"
        className={owner.enabled ? "disable-button" : "enable-button"}
        onClick={() => handleStatusClick(owner)}
      >
        {owner.enabled ? "Disable" : "Enable"}
      </button>
    </div>
  );

  const renderPagination = () => {
    const firstItem =
      filteredOwners.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
    const lastItem = Math.min(safePage * pageSize, filteredOwners.length);

    return (
      <div className="owners-pagination">
        <div className="owners-pagination-info">
          Showing <strong>{firstItem}</strong>– <strong>{lastItem}</strong> of{" "}
          <strong>{filteredOwners.length}</strong> owners
        </div>

        <div className="owners-pagination-controls">
          <label className="owners-page-size">
            <span>Rows per page</span>
            <select
              value={pageSize}
              onChange={(event) => setPageSize(Number(event.target.value))}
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
              className={`owners-page-button ${
                safePage === page ? "active" : ""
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

  if (loading) {
    return (
      <div className="owners-page">
        <div className="owners-header">
          <div>
            <div className="skeleton-title" />
            <div className="skeleton-subtitle" />
          </div>
        </div>

        <div className="owners-summary">
          {[1, 2, 3].map((item) => (
            <div className="owner-summary-card skeleton-card" key={item}>
              <div className="skeleton-small" />
              <div className="skeleton-number" />
            </div>
          ))}
        </div>

        <div className="owners-table-card">
          <div className="skeleton-table" />
        </div>
      </div>
    );
  }

  return (
    <div className="owners-page">
      {/* Header */}
      <div className="owners-header">
        <div>
          <h1>Owners</h1>
          <p>Manage property owners across your organizations.</p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={() => navigate("/admin/owners/new")}
        >
          + Create Owner
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="owners-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={loadOwners} disabled={loading}>
            Retry
          </button>
        </div>
      )}

      {/* Summary */}
      <div className="owners-summary">
        <div className="owner-summary-card">
          <div className="summary-label">Total Owners</div>
          <div className="summary-value">{totalOwners}</div>
        </div>

        <div className="owner-summary-card">
          <div className="summary-label">Active Owners</div>
          <div className="summary-value">{activeOwners}</div>
        </div>

        <div className="owner-summary-card">
          <div className="summary-label">Inactive Owners</div>
          <div className="summary-value">{inactiveOwners}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="owners-filters">
        <div className="owner-search">
          <input
            type="search"
            placeholder="Search by name, email, phone or organization..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search owners"
          />
        </div>

        <div className="owner-status-filter">
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter owners by status"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <button
          type="button"
          className="refresh-button"
          onClick={loadOwners}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      {/* Empty state or owner records */}
      {filteredOwners.length === 0 ? (
        <div className="owners-empty">
          <div className="empty-icon">👤</div>

          <h2>
            {owners.length === 0 ? "No owners found" : "No matching owners"}
          </h2>

          <p>
            {owners.length === 0
              ? "Create your first owner to get started."
              : "Try changing your search or status filter."}
          </p>

          {owners.length === 0 ? (
            <button
              type="button"
              className="primary-button"
              onClick={() => navigate("/admin/owners/new")}
            >
              + Create Owner
            </button>
          ) : (
            <button
              type="button"
              className="refresh-button"
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
                setCurrentPage(1);
              }}
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="owners-table-wrapper">
            <table className="owners-table">
              <thead>
                <tr>
                  <th>Owner</th>
                  <th>Contact</th>
                  <th>Organization</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {paginatedOwners.map((owner) => (
                  <tr key={owner.id}>
                    <td>
                      <div className="owner-info">
                        <div className="owner-avatar">
                          {(owner.firstName || "O").charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <div className="owner-name">
                            {getOwnerName(owner)}
                          </div>
                          <div className="owner-id">ID: {owner.id}</div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="contact-info">
                        <span>{owner.email || "—"}</span>
                        <span>{owner.phone || "—"}</span>
                      </div>
                    </td>

                    <td>
                      <div className="organization-info">
                        <span>{owner.organizationName || "—"}</span>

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
                    <td>{formatDate(owner.createdAt)}</td>
                    <td>{renderOwnerActions(owner)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="owners-mobile-list">
            {paginatedOwners.map((owner) => (
              <div className="owner-mobile-card" key={owner.id}>
                <div className="mobile-owner-header">
                  <div className="owner-info">
                    <div className="owner-avatar">
                      {(owner.firstName || "O").charAt(0).toUpperCase()}
                    </div>

                    <div>
                      <div className="owner-name">{getOwnerName(owner)}</div>
                      <div className="owner-email">{owner.email || "—"}</div>
                    </div>
                  </div>

                  {renderStatus(owner)}
                </div>

                <div className="mobile-owner-details">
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

                {renderOwnerActions(owner, true)}
              </div>
            ))}
          </div>

          {/* Pagination */}
          {renderPagination()}
        </>
      )}

      {/* Enable/disable confirmation modal */}
      {showModal && selectedOwner && (
        <div
          className="owner-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div
            className="owner-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="owner-modal-title"
          >
            <div className="modal-icon">
              {selectedOwner.enabled ? "⚠️" : "✓"}
            </div>

            <h2 id="owner-modal-title">
              {selectedOwner.enabled ? "Disable Owner?" : "Enable Owner?"}
            </h2>

            <p>
              Are you sure you want to{" "}
              {selectedOwner.enabled ? "disable" : "enable"}{" "}
              <strong>{getOwnerName(selectedOwner)}</strong>?
            </p>

            {selectedOwner.enabled && (
              <p className="modal-warning">
                The owner will no longer be able to log in while disabled.
              </p>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={closeModal}
                disabled={updating}
              >
                Cancel
              </button>

              <button
                type="button"
                className={
                  selectedOwner.enabled
                    ? "confirm-disable-button"
                    : "confirm-enable-button"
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
          </div>
        </div>
      )}
    </div>
  );
};

export default Owners;
