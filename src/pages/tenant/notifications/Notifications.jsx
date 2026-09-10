import { useEffect, useState } from "react";
import {
    Bell,
    Check,
    CheckCheck,
    CreditCard,
    FileText,
    Loader2,
    RefreshCw,
    Wrench,
    AlertCircle,
    CalendarDays,
} from "lucide-react";

import {
    getMyNotifications,
    markAsRead,
    markAllAsRead,
} from "../../../services/notificationService";

import "./Notifications.css";

const TenantNotifications = () => {

    const [notifications, setNotifications] = useState([]);
    const [activeFilter, setActiveFilter] = useState("ALL");

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const extractData = (response) => {

        if (Array.isArray(response)) {
            return response;
        }

        if (Array.isArray(response?.data)) {
            return response.data;
        }

        if (Array.isArray(response?.result)) {
            return response.result;
        }

        return [];
    };

    const loadNotifications = async (showLoader = true) => {

        try {

            if (showLoader) {
                setLoading(true);
            } else {
                setRefreshing(true);
            }

            setError("");

            const response = await getMyNotifications();

            const data = extractData(response);

            setNotifications(data);

        } catch (err) {

            console.error(
                "Failed to load tenant notifications:",
                err
            );

            setError(
                err?.response?.data?.message ||
                "Unable to load notifications."
            );

        } finally {

            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        loadNotifications();
    }, []);

    const unreadNotifications = notifications.filter(
        (notification) =>
            notification?.status === "UNREAD" ||
            notification?.status === "unread"
    );

    const filteredNotifications =
        activeFilter === "UNREAD"
            ? unreadNotifications
            : notifications;

    const handleMarkAsRead = async (notificationId) => {

        try {

            await markAsRead(notificationId);

            setNotifications((previous) =>
                previous.map((notification) =>
                    notification.id === notificationId
                        ? {
                              ...notification,
                              status: "READ",
                          }
                        : notification
                )
            );

        } catch (err) {

            console.error(
                "Failed to mark notification as read:",
                err
            );
        }
    };

    const handleMarkAllAsRead = async () => {

        if (unreadNotifications.length === 0) {
            return;
        }

        try {

            await markAllAsRead();

            setNotifications((previous) =>
                previous.map((notification) => ({
                    ...notification,
                    status: "READ",
                }))
            );

        } catch (err) {

            console.error(
                "Failed to mark all notifications as read:",
                err
            );
        }
    };

    const getNotificationIcon = (type) => {

        switch (type) {

            case "LEASE_CREATED":
            case "LEASE_ACTIVATED":
            case "LEASE_TERMINATED":
            case "LEASE_EXPIRING":

                return (
                    <div className="tenant-notification-icon lease">
                        <FileText size={19} />
                    </div>
                );

            case "PAYMENT_DUE":
            case "PAYMENT_OVERDUE":
            case "PAYMENT_RECEIVED":

                return (
                    <div className="tenant-notification-icon payment">
                        <CreditCard size={19} />
                    </div>
                );

            case "MAINTENANCE_CREATED":
            case "MAINTENANCE_STARTED":
            case "MAINTENANCE_RESOLVED":
            case "MAINTENANCE_CLOSED":

                return (
                    <div className="tenant-notification-icon maintenance">
                        <Wrench size={19} />
                    </div>
                );

            default:

                return (
                    <div className="tenant-notification-icon default">
                        <Bell size={19} />
                    </div>
                );
        }
    };

    const getNotificationType = (type) => {

        switch (type) {

            case "LEASE_CREATED":
                return "Lease";

            case "LEASE_ACTIVATED":
                return "Lease";

            case "LEASE_TERMINATED":
                return "Lease";

            case "LEASE_EXPIRING":
                return "Lease Reminder";

            case "PAYMENT_DUE":
                return "Payment";

            case "PAYMENT_OVERDUE":
                return "Payment Alert";

            case "PAYMENT_RECEIVED":
                return "Payment";

            case "MAINTENANCE_CREATED":
                return "Maintenance";

            case "MAINTENANCE_STARTED":
                return "Maintenance";

            case "MAINTENANCE_RESOLVED":
                return "Maintenance";

            case "MAINTENANCE_CLOSED":
                return "Maintenance";

            default:
                return "Notification";
        }
    };

    const formatDate = (date) => {

        if (!date) {
            return "Date unavailable";
        }

        try {

            return new Date(date).toLocaleString(
                "en-IN",
                {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                }
            );

        } catch {

            return "Date unavailable";
        }
    };

    const isUnread = (notification) =>
        notification?.status === "UNREAD" ||
        notification?.status === "unread";

    return (
        <div className="tenant-notifications-page">

            {/* Page Header */}
            <div className="tenant-notifications-header">

                <div>

                    <div className="tenant-notifications-title-row">

                        <div className="tenant-notifications-title-icon">
                            <Bell size={21} />
                        </div>

                        <div>
                            <h1>Notifications</h1>

                            <p>
                                Stay updated with your lease,
                                payments and maintenance requests.
                            </p>
                        </div>

                    </div>

                </div>

                <div className="tenant-notifications-actions">

                    <button
                        type="button"
                        className="tenant-refresh-button"
                        onClick={() =>
                            loadNotifications(false)
                        }
                        disabled={refreshing}
                    >

                        {refreshing ? (
                            <Loader2
                                size={16}
                                className="tenant-spin"
                            />
                        ) : (
                            <RefreshCw size={16} />
                        )}

                        <span>Refresh</span>

                    </button>

                </div>

            </div>

            {/* Summary */}
            <div className="tenant-notification-summary">

                <div className="tenant-summary-card">

                    <div className="tenant-summary-icon total">
                        <Bell size={19} />
                    </div>

                    <div>
                        <span>Total notifications</span>
                        <strong>
                            {notifications.length}
                        </strong>
                    </div>

                </div>

                <div className="tenant-summary-card">

                    <div className="tenant-summary-icon unread">
                        <AlertCircle size={19} />
                    </div>

                    <div>
                        <span>Unread notifications</span>
                        <strong>
                            {unreadNotifications.length}
                        </strong>
                    </div>

                </div>

                <div className="tenant-summary-card">

                    <div className="tenant-summary-icon activity">
                        <CalendarDays size={19} />
                    </div>

                    <div>
                        <span>Latest activity</span>
                        <strong>
                            {notifications.length > 0
                                ? formatDate(
                                      notifications[0]
                                          ?.createdAt
                                  ).split(",")[0]
                                : "None"}
                        </strong>
                    </div>

                </div>

            </div>

            {/* Toolbar */}
            <div className="tenant-notification-toolbar">

                <div className="tenant-notification-tabs">

                    <button
                        type="button"
                        className={
                            activeFilter === "ALL"
                                ? "active"
                                : ""
                        }
                        onClick={() =>
                            setActiveFilter("ALL")
                        }
                    >
                        All

                        <span>
                            {notifications.length}
                        </span>
                    </button>

                    <button
                        type="button"
                        className={
                            activeFilter === "UNREAD"
                                ? "active"
                                : ""
                        }
                        onClick={() =>
                            setActiveFilter("UNREAD")
                        }
                    >
                        Unread

                        {unreadNotifications.length > 0 && (
                            <span>
                                {unreadNotifications.length}
                            </span>
                        )}
                    </button>

                </div>

                {unreadNotifications.length > 0 && (
                    <button
                        type="button"
                        className="tenant-mark-all-button"
                        onClick={handleMarkAllAsRead}
                    >
                        <CheckCheck size={16} />
                        Mark all as read
                    </button>
                )}

            </div>

            {/* Error */}
            {error && (
                <div className="tenant-notification-error">

                    <AlertCircle size={18} />

                    <div>
                        <strong>
                            Unable to load notifications
                        </strong>

                        <span>{error}</span>
                    </div>

                    <button
                        type="button"
                        onClick={() => loadNotifications()}
                    >
                        Retry
                    </button>

                </div>
            )}

            {/* Loading */}
            {loading ? (

                <div className="tenant-notification-list">

                    {[1, 2, 3, 4].map((item) => (
                        <div
                            className="tenant-notification-skeleton"
                            key={item}
                        >

                            <div className="skeleton-icon" />

                            <div className="skeleton-content">

                                <div className="skeleton-title" />

                                <div className="skeleton-message" />

                                <div className="skeleton-date" />

                            </div>

                        </div>
                    ))}

                </div>

            ) : filteredNotifications.length === 0 ? (

                /* Empty */
                <div className="tenant-notification-empty">

                    <div className="tenant-empty-icon">
                        <Bell size={28} />
                    </div>

                    <h2>
                        {activeFilter === "UNREAD"
                            ? "No unread notifications"
                            : "No notifications yet"}
                    </h2>

                    <p>
                        {activeFilter === "UNREAD"
                            ? "You're all caught up."
                            : "Important updates about your RentFlow account will appear here."}
                    </p>

                </div>

            ) : (

                /* Notification List */
                <div className="tenant-notification-list">

                    {filteredNotifications.map(
                        (notification) => {

                            const unread =
                                isUnread(notification);

                            return (
                                <div
                                    className={`tenant-notification-card ${
                                        unread
                                            ? "unread"
                                            : "read"
                                    }`}
                                    key={notification.id}
                                >

                                    {getNotificationIcon(
                                        notification.type
                                    )}

                                    <div className="tenant-notification-content">

                                        <div className="tenant-notification-top">

                                            <div>

                                                <span className="tenant-notification-category">
                                                    {getNotificationType(
                                                        notification.type
                                                    )}
                                                </span>

                                                <h3>
                                                    {notification.title ||
                                                        "Notification"}
                                                </h3>

                                            </div>

                                            {unread && (
                                                <span className="tenant-unread-dot" />
                                            )}

                                        </div>

                                        <p>
                                            {notification.message}
                                        </p>

                                        <div className="tenant-notification-bottom">

                                            <span className="tenant-notification-date">
                                                {formatDate(
                                                    notification.createdAt
                                                )}
                                            </span>

                                            {unread && (
                                                <button
                                                    type="button"
                                                    className="tenant-read-button"
                                                    onClick={() =>
                                                        handleMarkAsRead(
                                                            notification.id
                                                        )
                                                    }
                                                >
                                                    <Check size={15} />
                                                    Mark as read
                                                </button>
                                            )}

                                            {!unread && (
                                                <span className="tenant-read-status">
                                                    <CheckCheck
                                                        size={14}
                                                    />
                                                    Read
                                                </span>
                                            )}

                                        </div>

                                    </div>

                                </div>
                            );
                        }
                    )}

                </div>
            )}

        </div>
    );
};

export default TenantNotifications;