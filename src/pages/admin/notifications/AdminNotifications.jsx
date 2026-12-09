import { useCallback, useEffect, useMemo, useState } from "react";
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

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString();
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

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

function AdminNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [organizations, setOrganizations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [title, setTitle] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [audience, setAudience] = useState("ALL");
  const [organizationId, setOrganizationId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchPageData = useCallback(async () => {
    setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      getMyNotifications(),
      getAnnouncementHistory(),
      getOrganizations(),
    ]);

    const [notificationResult, announcementResult, organizationResult] =
      results;

    if (notificationResult.status === "fulfilled") {
      const response = notificationResult.value;

      setNotifications(
        response?.success === false
          ? []
          : Array.isArray(response?.data)
            ? response.data
            : []
      );
    } else {
      setNotifications([]);
      setError(
        getErrorMessage(
          notificationResult.reason,
          "Unable to load your notifications."
        )
      );
    }

    if (announcementResult.status === "fulfilled") {
      const response = announcementResult.value;

      setAnnouncements(
        response?.success === false || !Array.isArray(response?.data)
          ? []
          : response.data
      );
    } else {
      setAnnouncements([]);
      setError((current) =>
        current ||
        getErrorMessage(
          announcementResult.reason,
          "Unable to load announcement history."
        )
      );
    }

    if (organizationResult.status === "fulfilled") {
      const response = organizationResult.value;

      setOrganizations(
        response?.success === false || !Array.isArray(response?.data)
          ? []
          : response.data
      );
    } else {
      setOrganizations([]);
      setError((current) =>
        current ||
        getErrorMessage(
          organizationResult.reason,
          "Unable to load organizations."
        )
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPageData();
  }, [fetchPageData]);

  const unreadCount = notifications.filter(
    (item) => item.status === "UNREAD"
  ).length;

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
        (item.title || "").toLowerCase().includes(query) ||
        (item.message || "").toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [notifications, filter, search]);

  const handleMarkAsRead = async (id) => {
    setError("");
    setSuccess("");

    try {
      await markAsRead(id);

      setNotifications((current) =>
        current.map((item) =>
          item.id === id ? { ...item, status: "READ" } : item
        )
      );
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Could not mark notification as read.")
      );
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    setMarkingAll(true);
    setError("");
    setSuccess("");

    try {
      await markAllAsRead();

      setNotifications((current) =>
        current.map((item) => ({ ...item, status: "READ" }))
      );

      setSuccess("All notifications marked as read.");
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Could not mark all notifications as read.")
      );
    } finally {
      setMarkingAll(false);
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

    const confirmed = window.confirm(
      "Send this announcement to the selected audience? This action cannot be undone."
    );

    if (!confirmed) return;

    setSending(true);

    try {
      const payload = {
        title: title.trim(),
        message: announcementMessage.trim(),
        audience,
        ...(audience === "ORGANIZATION"
          ? { organizationId: Number(organizationId) }
          : {}),
      };

      const response = await sendAnnouncement(payload);

      if (response?.success === false) {
        throw new Error(response.message || "Announcement could not be sent.");
      }

      const sentAnnouncement = response?.data;

      setTitle("");
      setAnnouncementMessage("");
      setAudience("ALL");
      setOrganizationId("");

      setSuccess(
        `Announcement sent successfully to ${
          sentAnnouncement?.recipientCount ?? 0
        } recipient(s).`
      );

      await fetchPageData();
    } catch (requestError) {
      setError(
        getErrorMessage(requestError, "Failed to send announcement.")
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="admin-notifications-page">
      <header className="admin-notifications-header">
        <div>
          <div className="admin-notifications-eyebrow">
            <Bell size={15} />
            PLATFORM ADMINISTRATION
          </div>

          <h1>Notifications & Announcements</h1>

          <p>
            Manage your notifications and send platform announcements to
            selected users.
          </p>
        </div>

        <div className="admin-notifications-header-actions">
          <span className="admin-notifications-count">
            {unreadCount} unread
          </span>

          <button
            type="button"
            className="admin-notification-button"
            onClick={fetchPageData}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            className="admin-notification-button"
            onClick={handleMarkAllAsRead}
            disabled={unreadCount === 0 || markingAll}
          >
            <CheckCheck size={16} />
            {markingAll ? "Saving..." : "Mark all read"}
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="admin-announcement-alert error">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="admin-announcement-alert success">
          {success}
        </div>
      )}

      <section className="admin-announcement-panel">
        <div className="admin-announcement-panel-heading">
          <span className="admin-announcement-icon">
            <Megaphone size={21} />
          </span>

          <div>
            <h2>Compose announcement</h2>
            <p>
              Sending creates an announcement record and a persistent
              notification for every eligible recipient.
            </p>
          </div>
        </div>

        <form onSubmit={handleSendAnnouncement}>
          <div className="admin-announcement-field">
            <label htmlFor="announcement-title">Title</label>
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
            <label htmlFor="announcement-message">Message</label>
            <textarea
              id="announcement-message"
              value={announcementMessage}
              onChange={(event) =>
                setAnnouncementMessage(event.target.value)
              }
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
                  Organization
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
              </div>
            )}
          </div>

          <div className="admin-announcement-submit-row">
            <span className="admin-announcement-recipient-hint">
              {audience === "ALL" && (
                <>
                  <Users size={15} /> All enabled users
                </>
              )}
              {audience === "OWNER" && "Enabled Owner accounts"}
              {audience === "MANAGER" && "Enabled Manager accounts"}
              {audience === "TENANT" && "Enabled Tenant accounts"}
              {audience === "ORGANIZATION" && (
                <>
                  <Building2 size={15} /> Enabled users in the selected
                  organization
                </>
              )}
            </span>

            <button
              type="submit"
              className="admin-announcement-send-button"
              disabled={sending || loading}
            >
              <Send size={16} />
              {sending ? "Sending..." : "Send announcement"}
            </button>
          </div>
        </form>
      </section>

      <section className="admin-announcement-panel">
        <div className="admin-announcement-panel-heading">
          <span className="admin-announcement-icon">
            <CheckCircle2 size={21} />
          </span>

          <div>
            <h2>Announcement history</h2>
            <p>Previously sent announcements and their recipient counts.</p>
          </div>
        </div>

        {loading ? (
          <p className="admin-announcement-empty">Loading history...</p>
        ) : announcements.length === 0 ? (
          <p className="admin-announcement-empty">
            No announcements have been sent yet.
          </p>
        ) : (
          <div className="admin-announcement-history">
            {announcements.map((announcement) => (
              <article
                key={announcement.id}
                className="admin-announcement-history-item"
              >
                <div className="admin-announcement-history-top">
                  <h3>{announcement.title}</h3>
                  <span className="admin-announcement-recipient-count">
                    {announcement.recipientCount} recipients
                  </span>
                </div>

                <p>{announcement.message}</p>

                <div className="admin-announcement-history-meta">
                  <span>
                    Audience:{" "}
                    {announcement.audience === "ORGANIZATION"
                      ? announcement.organizationName || "Organization"
                      : announcement.audience}
                  </span>
                  <span>Sent: {formatDate(announcement.sentAt)}</span>
                  {announcement.createdBy && (
                    <span>By: {announcement.createdBy}</span>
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
            <h2>Your notifications</h2>
            <p>These are personal notifications for your Super Admin account.</p>
          </div>

          <div className="admin-notification-search">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search notifications"
              aria-label="Search notifications"
            />
          </div>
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
                ? "All"
                : option === "UNREAD"
                  ? "Unread"
                  : "Read"}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="admin-announcement-empty">Loading notifications...</p>
        ) : filteredNotifications.length === 0 ? (
          <p className="admin-announcement-empty">
            No notifications match your current filters.
          </p>
        ) : (
          <div className="admin-notification-list">
            {filteredNotifications.map((item) => {
              const isUnread = item.status === "UNREAD";

              return (
                <article
                  key={item.id}
                  className={`admin-notification-item ${
                    isUnread ? "unread" : ""
                  }`}
                >
                  <span className="admin-notification-item-icon">
                    {getNotificationIcon(item.type)}
                  </span>

                  <div className="admin-notification-item-content">
                    <div className="admin-notification-item-title-row">
                      <h3>{item.title}</h3>
                      {isUnread && (
                        <span className="admin-notification-unread-label">
                          Unread
                        </span>
                      )}
                    </div>

                    <p>{item.message}</p>

                    <span className="admin-notification-item-date">
                      {formatDate(item.createdAt)}
                    </span>
                  </div>

                  {isUnread && (
                    <button
                      type="button"
                      className="admin-notification-button"
                      onClick={() => handleMarkAsRead(item.id)}
                    >
                      Mark read
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminNotifications;