
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  CheckCheck,
  Send,
  RefreshCw,
  Search,
  Info,
  AlertTriangle,
  CheckCircle2,
  Users,
  Megaphone,
  Building2,
  X,
  Loader2,
  Check,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  ShieldCheck,
} from "lucide-react";

import {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
} from "../../../services/notificationService";

import {
  getAnnouncementHistory,
  sendAnnouncement,
} from "../../../services/announcementService";

import { getOrganizations } from "../../../services/adminOrganizationService";

import "./AdminNotifications.css";

const AUDIENCES = [
  { value: "ALL", label: "All enabled users" },
  { value: "OWNER", label: "Owners" },
  { value: "MANAGER", label: "Managers" },
  { value: "TENANT", label: "Tenants" },
  { value: "ORGANIZATION", label: "One organization" },
];

const PAGE_SIZE_OPTIONS = [5, 10, 20];

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

const unwrapResponse = (response) => {
  if (response?.success === false) {
    throw new Error(response.message || "The request could not be completed.");
  }

  let data = response?.data ?? response;

  if (data?.success === false) {
    throw new Error(data.message || "The request could not be completed.");
  }

  if (data?.data !== undefined) data = data.data;

  return data;
};

const extractList = (response, keys = []) => {
  const data = unwrapResponse(response);

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.items)) return data.items;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
};

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const getNotificationIcon = (type) => {
  switch (type) {
    case "SYSTEM_ANNOUNCEMENT":
      return <Megaphone size={19} />;
    case "PAYMENT_DUE":
    case "PAYMENT_OVERDUE":
      return <AlertTriangle size={19} />;
    case "PAYMENT_RECEIVED":
      return <CheckCircle2 size={19} />;
    default:
      return <Info size={19} />;
  }
};

const getAudienceLabel = (announcement) => {
  if (announcement?.audience === "ORGANIZATION") {
    return announcement.organizationName || "Organization";
  }

  return (
    AUDIENCES.find((item) => item.value === announcement?.audience)?.label ||
    announcement?.audience ||
    "—"
  );
};

function AdminNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [organizations, setOrganizations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState(null);

  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [title, setTitle] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [audience, setAudience] = useState("ALL");
  const [organizationId, setOrganizationId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showSendConfirmation, setShowSendConfirmation] = useState(false);

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);
  const markingRef = useRef(false);
  const markingAllRef = useRef(false);
  const sendingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  const fetchPageData = useCallback(async (isRefresh = false) => {
    const requestId = ++requestIdRef.current;

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    const results = await Promise.allSettled([
      getMyNotifications(),
      getAnnouncementHistory(),
      getOrganizations(),
    ]);

    if (!mountedRef.current || requestId !== requestIdRef.current) return;

    const [notificationResult, announcementResult, organizationResult] =
      results;

    const failures = [];

    if (notificationResult.status === "fulfilled") {
      try {
        setNotifications(
          extractList(notificationResult.value, ["notifications"]),
        );
      } catch (err) {
        failures.push(getErrorMessage(err, "Unable to load notifications."));
      }
    } else {
      failures.push(
        getErrorMessage(
          notificationResult.reason,
          "Unable to load your notifications.",
        ),
      );
    }

    if (announcementResult.status === "fulfilled") {
      try {
        setAnnouncements(
          extractList(announcementResult.value, ["announcements"]),
        );
      } catch (err) {
        failures.push(
          getErrorMessage(err, "Unable to load announcement history."),
        );
      }
    } else {
      failures.push(
        getErrorMessage(
          announcementResult.reason,
          "Unable to load announcement history.",
        ),
      );
    }

    if (organizationResult.status === "fulfilled") {
      try {
        setOrganizations(
          extractList(organizationResult.value, ["organizations"]),
        );
      } catch (err) {
        failures.push(getErrorMessage(err, "Unable to load organizations."));
      }
    } else {
      failures.push(
        getErrorMessage(
          organizationResult.reason,
          "Unable to load organizations.",
        ),
      );
    }

    if (failures.length) {
      setError(failures.join(" "));
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchPageData();
  }, [fetchPageData]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => item.status === "UNREAD").length,
    [notifications],
  );

  const filteredNotifications = useMemo(() => {
    const query = search.trim().toLowerCase();

    return notifications.filter((item) => {
      const isUnread = item.status === "UNREAD";

      const matchesFilter =
        filter === "ALL" ||
        (filter === "UNREAD" && isUnread) ||
        (filter === "READ" && !isUnread);

      const matchesSearch =
        !query ||
        String(item.title || "").toLowerCase().includes(query) ||
        String(item.message || "").toLowerCase().includes(query) ||
        String(item.type || "").toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [notifications, filter, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredNotifications.length / pageSize),
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedNotifications = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredNotifications.slice(start, start + pageSize);
  }, [filteredNotifications, safePage, pageSize]);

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
  }, [filter, search, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const handleMarkAsRead = async (id) => {
    if (markingRef.current) return;

    markingRef.current = true;
    setMarkingId(id);
    setError("");
    setSuccess("");

    try {
      await markAsRead(id);

      if (!mountedRef.current) return;

      setNotifications((current) =>
        current.map((item) =>
          item.id === id ? { ...item, status: "READ" } : item,
        ),
      );

      setSuccess("Notification marked as read.");
    } catch (requestError) {
      if (mountedRef.current) {
        setError(
          getErrorMessage(
            requestError,
            "Could not mark notification as read.",
          ),
        );
      }
    } finally {
      markingRef.current = false;
      if (mountedRef.current) setMarkingId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || markingAllRef.current) return;

    markingAllRef.current = true;
    setMarkingAll(true);
    setError("");
    setSuccess("");

    try {
      await markAllAsRead();

      if (!mountedRef.current) return;

      setNotifications((current) =>
        current.map((item) => ({ ...item, status: "READ" })),
      );

      setSuccess("All notifications marked as read.");
    } catch (requestError) {
      if (mountedRef.current) {
        setError(
          getErrorMessage(
            requestError,
            "Could not mark all notifications as read.",
          ),
        );
      }
    } finally {
      markingAllRef.current = false;
      if (mountedRef.current) setMarkingAll(false);
    }
  };

  const handleSendAnnouncement = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!title.trim() || !announcementMessage.trim()) {
      setError("Enter both an announcement title and message.");
      return;
    }

    if (audience === "ORGANIZATION" && !organizationId) {
      setError("Select an organization before sending.");
      return;
    }

    setShowSendConfirmation(true);
  };

  const confirmSendAnnouncement = async () => {
    if (sendingRef.current) return;

    sendingRef.current = true;
    setSending(true);
    setShowSendConfirmation(false);
    setError("");
    setSuccess("");

    const payload = {
      title: title.trim(),
      message: announcementMessage.trim(),
      audience,
      ...(audience === "ORGANIZATION"
        ? { organizationId: Number(organizationId) }
        : {}),
    };

    try {
      const response = await sendAnnouncement(payload);
      const sentAnnouncement = unwrapResponse(response);

      if (!mountedRef.current) return;

      setTitle("");
      setAnnouncementMessage("");
      setAudience("ALL");
      setOrganizationId("");

      setSuccess(
        `Announcement sent successfully to ${
          sentAnnouncement?.recipientCount ?? 0
        } recipient(s).`,
      );

      await fetchPageData(true);
    } catch (requestError) {
      if (mountedRef.current) {
        setError(
          getErrorMessage(requestError, "Failed to send announcement."),
        );
      }
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const clearNotificationFilters = () => {
    setSearch("");
    setFilter("ALL");
    setCurrentPage(1);
  };

  const firstItem =
    filteredNotifications.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const lastItem = Math.min(
    safePage * pageSize,
    filteredNotifications.length,
  );

  const recipientHint = {
    ALL: (
      <>
        <Users size={15} /> All enabled users
      </>
    ),
    OWNER: "Enabled Owner accounts",
    MANAGER: "Enabled Manager accounts",
    TENANT: "Enabled Tenant accounts",
    ORGANIZATION: (
      <>
        <Building2 size={15} /> Enabled users in the selected organization
      </>
    ),
  };

  return (
    <main className="admin-notifications-page">
      <header className="admin-notifications-header">
        <div className="admin-notifications-heading-copy">
          <div className="admin-notifications-eyebrow">
            <ShieldCheck size={15} />
            PLATFORM ADMINISTRATION
          </div>

          <h1>Notifications & Announcements</h1>

          <p>
            Manage your personal notifications and communicate important
            platform updates to selected users.
          </p>
        </div>

        <div className="admin-notifications-header-actions">
          <span className="admin-notifications-count">
            <Bell size={15} />
            {unreadCount} unread
          </span>

          <button
            type="button"
            className="admin-notification-button secondary"
            onClick={() => fetchPageData(true)}
            disabled={loading || refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "admin-notification-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          <button
            type="button"
            className="admin-notification-button primary"
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0 || markingAll}
          >
            {markingAll ? (
              <Loader2 size={16} className="admin-notification-spin" />
            ) : (
              <CheckCheck size={16} />
            )}
            {markingAll ? "Saving..." : "Mark all read"}
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="admin-announcement-alert error">
          <AlertTriangle size={17} />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div role="status" className="admin-announcement-alert success">
          <CheckCircle2 size={17} />
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss success message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <section className="admin-announcement-panel">
        <div className="admin-announcement-panel-heading">
          <span className="admin-announcement-icon">
            <Megaphone size={21} />
          </span>

          <div>
            <span className="admin-notifications-section-label">
              COMMUNICATION
            </span>
            <h2>Compose announcement</h2>
            <p>
              Send a platform-wide or targeted announcement. Eligible users
              receive a persistent notification.
            </p>
          </div>
        </div>

        <form onSubmit={handleSendAnnouncement}>
          <div className="admin-announcement-field">
            <label htmlFor="announcement-title">
              Announcement title <span>*</span>
            </label>
            <input
              id="announcement-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={150}
              placeholder="e.g. Scheduled maintenance"
              required
            />
            <small>{title.length}/150 characters</small>
          </div>

          <div className="admin-announcement-field">
            <label htmlFor="announcement-message">
              Message <span>*</span>
            </label>
            <textarea
              id="announcement-message"
              value={announcementMessage}
              onChange={(event) => setAnnouncementMessage(event.target.value)}
              maxLength={1000}
              rows={4}
              placeholder="Write a clear message for your selected audience..."
              required
            />
            <small>{announcementMessage.length}/1000 characters</small>
          </div>

          <div className="admin-announcement-form-row">
            <div className="admin-announcement-field">
              <label htmlFor="announcement-audience">Recipients</label>
              <select
                id="announcement-audience"
                value={audience}
                onChange={(event) => {
                  setAudience(event.target.value);
                  setOrganizationId("");
                }}
              >
                {AUDIENCES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {audience === "ORGANIZATION" && (
              <div className="admin-announcement-field">
                <label htmlFor="announcement-organization">
                  Organization <span>*</span>
                </label>
                <select
                  id="announcement-organization"
                  value={organizationId}
                  onChange={(event) => setOrganizationId(event.target.value)}
                  required
                >
                  <option value="">Select organization</option>
                  {organizations.map((organization) => (
                    <option key={organization.id} value={organization.id}>
                      {organization.name}
                    </option>
                  ))}
                </select>
                {organizations.length === 0 && !loading && (
                  <small>No organizations are currently available.</small>
                )}
              </div>
            )}
          </div>

          <div className="admin-announcement-submit-row">
            <span className="admin-announcement-recipient-hint">
              {recipientHint[audience]}
            </span>

            <button
              type="submit"
              className="admin-announcement-send-button"
              disabled={sending || loading}
            >
              <Send size={16} />
              Review announcement
            </button>
          </div>
        </form>
      </section>

      <section className="admin-announcement-panel">
        <div className="admin-announcement-panel-heading">
          <span className="admin-announcement-icon history">
            <CheckCircle2 size={21} />
          </span>

          <div>
            <span className="admin-notifications-section-label">
              SENT MESSAGES
            </span>
            <h2>Announcement history</h2>
            <p>Review previously sent announcements and recipient counts.</p>
          </div>
        </div>

        {loading ? (
          <div className="admin-notification-loading">
            <Loader2 size={23} className="admin-notification-spin" />
            <span>Loading announcement history...</span>
          </div>
        ) : announcements.length === 0 ? (
          <div className="admin-announcement-empty-state">
            <span><Megaphone size={23} /></span>
            <h3>No announcements yet</h3>
            <p>Your sent announcements will appear here.</p>
          </div>
        ) : (
          <div className="admin-announcement-history">
            {announcements.map((announcement) => (
              <article
                key={announcement.id}
                className="admin-announcement-history-item"
              >
                <div className="admin-announcement-history-top">
                  <div>
                    <h3>{announcement.title || "Untitled announcement"}</h3>
                    <span className="admin-announcement-history-date">
                      <CalendarDays size={13} />
                      {formatDate(announcement.sentAt || announcement.createdAt)}
                    </span>
                  </div>

                  <span className="admin-announcement-recipient-count">
                    <Users size={13} />
                    {announcement.recipientCount ?? 0} recipients
                  </span>
                </div>

                <p>{announcement.message}</p>

                <div className="admin-announcement-history-meta">
                  <span>
                    Audience: <strong>{getAudienceLabel(announcement)}</strong>
                  </span>
                  {announcement.createdBy && (
                    <span>
                      Sent by: <strong>{announcement.createdBy}</strong>
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="admin-notification-panel">
        <div className="admin-notification-toolbar">
          <div>
            <span className="admin-notifications-section-label">
              PERSONAL INBOX
            </span>
            <h2>Your notifications</h2>
            <p>Notifications delivered to your Super Admin account.</p>
          </div>

          <label className="admin-notification-search">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search notifications"
              aria-label="Search notifications"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </label>
        </div>

        <div className="admin-notification-filters">
          {["ALL", "UNREAD", "READ"].map((option) => (
            <button
              key={option}
              type="button"
              className={
                filter === option
                  ? "admin-notification-filter active"
                  : "admin-notification-filter"
              }
              onClick={() => setFilter(option)}
            >
              {option === "ALL"
                ? `All (${notifications.length})`
                : option === "UNREAD"
                  ? `Unread (${unreadCount})`
                  : `Read (${notifications.length - unreadCount})`}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="admin-notification-loading">
            <Loader2 size={23} className="admin-notification-spin" />
            <span>Loading notifications...</span>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="admin-announcement-empty-state">
            <span><Bell size={23} /></span>
            <h3>
              {notifications.length === 0
                ? "You're all caught up"
                : "No matching notifications"}
            </h3>
            <p>
              {notifications.length === 0
                ? "New notifications will appear here."
                : "Try another search term or change the selected filter."}
            </p>
            {(search || filter !== "ALL") && (
              <button
                type="button"
                className="admin-notification-button secondary"
                onClick={clearNotificationFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="admin-notification-list">
              {paginatedNotifications.map((item) => {
                const isUnread = item.status === "UNREAD";
                const isMarking = markingId === item.id;

                return (
                  <article
                    key={item.id}
                    className={`admin-notification-item ${
                      isUnread ? "unread" : ""
                    }`}
                  >
                    <span
                      className={`admin-notification-item-icon ${
                        isUnread ? "unread-icon" : ""
                      }`}
                    >
                      {getNotificationIcon(item.type)}
                    </span>

                    <div className="admin-notification-item-content">
                      <div className="admin-notification-item-title-row">
                        <h3>{item.title || "Notification"}</h3>
                        {isUnread && (
                          <span className="admin-notification-unread-label">
                            Unread
                          </span>
                        )}
                      </div>

                      <p>{item.message || "No additional details."}</p>

                      <span className="admin-notification-item-date">
                        <CalendarDays size={12} />
                        {formatDate(item.createdAt)}
                      </span>
                    </div>

                    {isUnread && (
                      <button
                        type="button"
                        className="admin-notification-mark-button"
                        onClick={() => handleMarkAsRead(item.id)}
                        disabled={markingId !== null || markingAll}
                      >
                        {isMarking ? (
                          <Loader2
                            size={15}
                            className="admin-notification-spin"
                          />
                        ) : (
                          <Check size={15} />
                        )}
                        {isMarking ? "Saving..." : "Mark read"}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="admin-notification-pagination">
              <p>
                Showing <strong>{firstItem}–{lastItem}</strong> of{" "}
                <strong>{filteredNotifications.length}</strong> notifications
              </p>

              <div className="admin-notification-pagination-controls">
                <label>
                  <span>Rows</span>
                  <select
                    value={pageSize}
                    onChange={(event) => setPageSize(Number(event.target.value))}
                    aria-label="Notifications per page"
                  >
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  className="admin-notification-page-button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={safePage === 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>

                {pageNumbers.map((page) => (
                  <button
                    type="button"
                    key={page}
                    className={`admin-notification-page-button ${
                      safePage === page ? "current" : ""
                    }`}
                    onClick={() => setCurrentPage(page)}
                    aria-current={safePage === page ? "page" : undefined}
                  >
                    {page}
                  </button>
                ))}

                <button
                  type="button"
                  className="admin-notification-page-button"
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  disabled={safePage === totalPages}
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {showSendConfirmation && (
        <div
          className="admin-announcement-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !sending) {
              setShowSendConfirmation(false);
            }
          }}
        >
          <section
            className="admin-announcement-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="announcement-confirm-title"
          >
            <span className="admin-announcement-confirm-icon">
              <Send size={22} />
            </span>

            <h2 id="announcement-confirm-title">Send this announcement?</h2>
            <p>
              This message will be delivered to the selected audience. This
              action cannot be undone.
            </p>

            <div className="admin-announcement-preview">
              <strong>{title.trim()}</strong>
              <p>{announcementMessage.trim()}</p>
              <span>
                Audience:{" "}
                {audience === "ORGANIZATION"
                  ? organizations.find(
                      (organization) =>
                        String(organization.id) === String(organizationId),
                    )?.name || "Selected organization"
                  : AUDIENCES.find((item) => item.value === audience)?.label}
              </span>
            </div>

            <div className="admin-announcement-modal-actions">
              <button
                type="button"
                className="admin-notification-button secondary"
                onClick={() => setShowSendConfirmation(false)}
                disabled={sending}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-notification-button primary"
                onClick={confirmSendAnnouncement}
                disabled={sending}
              >
                {sending ? (
                  <><Loader2 size={15} className="admin-notification-spin" /> Sending...</>
                ) : (
                  <><Send size={15} /> Confirm & send</>
                )}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default AdminNotifications;
