
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Bell,
    CheckCheck,
    Clock3,
    CreditCard,
    FileText,
    Home,
    Loader2,
    RefreshCw,
    Wrench,
    AlertCircle,
    CalendarDays,
} from "lucide-react";

import {
    getMyNotifications,
    getUnreadNotifications,
    markAsRead,
    markAllAsRead,
} from "../../services/notificationService";

import "./Notifications.css";

const getNotificationIcon = (type) => {
    switch (type) {
        case "PAYMENT_DUE":
        case "PAYMENT_OVERDUE":
        case "PAYMENT_RECEIVED":
            return <CreditCard size={20} />;

        case "MAINTENANCE_CREATED":
        case "MAINTENANCE_STARTED":
        case "MAINTENANCE_RESOLVED":
        case "MAINTENANCE_CLOSED":
            return <Wrench size={20} />;

        case "LEASE_CREATED":
        case "LEASE_ACTIVATED":
        case "LEASE_TERMINATED":
        case "LEASE_EXPIRING":
            return <FileText size={20} />;

        default:
            return <Bell size={20} />;
    }
};

const getNotificationTypeClass = (type) => {
    if (!type) {
        return "default";
    }

    if (type.startsWith("PAYMENT")) {
        return "payment";
    }

    if (type.startsWith("MAINTENANCE")) {
        return "maintenance";
    }

    if (type.startsWith("LEASE")) {
        return "lease";
    }

    return "default";
};

const formatNotificationType = (type) => {
    if (!type) {
        return "Notification";
    }

    return type
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const formatDateTime = (dateValue) => {
    if (!dateValue) {
        return "";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const extractData = (response) => {
    if (!response) {
        return [];
    }

    if (Array.isArray(response)) {
        return response;
    }

    if (Array.isArray(response.data)) {
        return response.data;
    }

    if (Array.isArray(response.result)) {
        return response.result;
    }

    return [];
};

const extractErrorMessage = (error) => {
    return (
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        "Unable to load notifications. Please try again."
    );
};

const LoadingState = () => {
    return (
        <div className="notifications-loading">
            {[1, 2, 3, 4].map((item) => (
                <div className="notification-skeleton" key={item}>
                    <div className="skeleton skeleton-icon"></div>

                    <div className="skeleton-content">
                        <div className="skeleton skeleton-title"></div>
                        <div className="skeleton skeleton-message"></div>
                        <div className="skeleton skeleton-date"></div>
                    </div>
                </div>
            ))}
        </div>
    );
};

const EmptyState = ({ unreadOnly }) => {
    return (
        <div className="notifications-empty">
            <div className="empty-icon">
                <Bell size={30} />
            </div>

            <h3>
                {unreadOnly
                    ? "You're all caught up"
                    : "No notifications yet"}
            </h3>

            <p>
                {unreadOnly
                    ? "You don't have any unread notifications."
                    : "Important updates about your leases, payments and maintenance will appear here."}
            </p>
        </div>
    );
};

const ErrorState = ({ message, onRetry }) => {
    return (
        <div className="notifications-error">
            <div className="error-icon">
                <AlertCircle size={28} />
            </div>

            <div>
                <h3>Something went wrong</h3>
                <p>{message}</p>
            </div>

            <button
                type="button"
                className="notification-retry-btn"
                onClick={onRetry}
            >
                <RefreshCw size={16} />
                Retry
            </button>
        </div>
    );
};

const NotificationItem = ({ notification, onRead }) => {
    const isUnread =
        notification.status === "UNREAD" ||
        notification.status === "unread";

    const typeClass = getNotificationTypeClass(notification.type);

    return (
        <article
            className={`notification-item ${
                isUnread ? "notification-unread" : ""
            }`}
        >
            <div className={`notification-icon ${typeClass}`}>
                {getNotificationIcon(notification.type)}
            </div>

            <div className="notification-content">
                <div className="notification-top">
                    <div>
                        <span className={`notification-type ${typeClass}`}>
                            {formatNotificationType(notification.type)}
                        </span>

                        <h3>{notification.title}</h3>
                    </div>

                    {isUnread && (
                        <span
                            className="unread-indicator"
                            aria-label="Unread notification"
                        >
                            New
                        </span>
                    )}
                </div>

                <p className="notification-message">
                    {notification.message}
                </p>

                <div className="notification-footer">
                    <span className="notification-date">
                        <Clock3 size={14} />
                        {formatDateTime(notification.createdAt)}
                    </span>

                    {isUnread && (
                        <button
                            type="button"
                            className="mark-read-btn"
                            onClick={() => onRead(notification.id)}
                        >
                            <CheckCheck size={15} />
                            Mark as read
                        </button>
                    )}
                </div>
            </div>
        </article>
    );
};

const Notifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [activeFilter, setActiveFilter] = useState("ALL");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [markingId, setMarkingId] = useState(null);
    const [markingAll, setMarkingAll] = useState(false);

    const loadNotifications = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response =
                activeFilter === "UNREAD"
                    ? await getUnreadNotifications()
                    : await getMyNotifications();

            setNotifications(extractData(response));
        } catch (err) {
            setError(extractErrorMessage(err));
            setNotifications([]);
        } finally {
            setLoading(false);
        }
    }, [activeFilter]);

    useEffect(() => {
        loadNotifications();
    }, [loadNotifications]);

    const unreadCount = useMemo(() => {
        return notifications.filter(
            (notification) =>
                notification.status === "UNREAD" ||
                notification.status === "unread"
        ).length;
    }, [notifications]);

    const handleMarkAsRead = async (notificationId) => {
        try {
            setMarkingId(notificationId);

            await markAsRead(notificationId);

            setNotifications((current) =>
                current.map((notification) =>
                    notification.id === notificationId
                        ? {
                              ...notification,
                              status: "READ",
                          }
                        : notification
                )
            );
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    "Unable to mark notification as read."
            );
        } finally {
            setMarkingId(null);
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            setMarkingAll(true);
            setError("");

            await markAllAsRead();

            if (activeFilter === "UNREAD") {
                setNotifications([]);
            } else {
                setNotifications((current) =>
                    current.map((notification) => ({
                        ...notification,
                        status: "READ",
                    }))
                );
            }
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    "Unable to mark all notifications as read."
            );
        } finally {
            setMarkingAll(false);
        }
    };

    const handleFilterChange = (filter) => {
        if (filter === activeFilter) {
            return;
        }

        setActiveFilter(filter);
    };

    return (
        <div className="notifications-page">
            <div className="notifications-container">
                <header className="notifications-header">
                    <div>
                        <div className="notifications-title-row">
                            <div className="notifications-title-icon">
                                <Bell size={22} />
                            </div>

                            <div>
                                <h1>Notifications</h1>
                                <p>
                                    Stay updated with important activity in
                                    your RentFlow account.
                                </p>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="refresh-notifications-btn"
                        onClick={loadNotifications}
                        disabled={loading}
                    >
                        {loading ? (
                            <Loader2
                                size={17}
                                className="notification-spinner"
                            />
                        ) : (
                            <RefreshCw size={17} />
                        )}
                        Refresh
                    </button>
                </header>

                <section className="notification-summary">
                    <div className="summary-card">
                        <div className="summary-card-icon">
                            <Bell size={19} />
                        </div>

                        <div>
                            <span>Total notifications</span>
                            <strong>
                                {loading ? "—" : notifications.length}
                            </strong>
                        </div>
                    </div>

                    <div className="summary-card unread-summary">
                        <div className="summary-card-icon">
                            <CalendarDays size={19} />
                        </div>

                        <div>
                            <span>Unread</span>
                            <strong>
                                {loading ? "—" : unreadCount}
                            </strong>
                        </div>
                    </div>
                </section>

                <section className="notifications-toolbar">
                    <div className="notification-tabs">
                        <button
                            type="button"
                            className={
                                activeFilter === "ALL"
                                    ? "notification-tab active"
                                    : "notification-tab"
                            }
                            onClick={() => handleFilterChange("ALL")}
                        >
                            All
                        </button>

                        <button
                            type="button"
                            className={
                                activeFilter === "UNREAD"
                                    ? "notification-tab active"
                                    : "notification-tab"
                            }
                            onClick={() => handleFilterChange("UNREAD")}
                        >
                            Unread
                            {!loading && unreadCount > 0 && (
                                <span className="tab-count">
                                    {unreadCount}
                                </span>
                            )}
                        </button>
                    </div>

                    <button
                        type="button"
                        className="mark-all-btn"
                        onClick={handleMarkAllAsRead}
                        disabled={
                            markingAll ||
                            loading ||
                            notifications.length === 0 ||
                            unreadCount === 0
                        }
                    >
                        {markingAll ? (
                            <Loader2
                                size={16}
                                className="notification-spinner"
                            />
                        ) : (
                            <CheckCheck size={16} />
                        )}
                        Mark all as read
                    </button>
                </section>

                {error && (
                    <ErrorState
                        message={error}
                        onRetry={loadNotifications}
                    />
                )}

                {!error && loading && <LoadingState />}

                {!error &&
                    !loading &&
                    notifications.length === 0 && (
                        <EmptyState
                            unreadOnly={activeFilter === "UNREAD"}
                        />
                    )}

                {!error && !loading && notifications.length > 0 && (
                    <section className="notifications-list">
                        {notifications.map((notification) => (
                            <div
                                key={notification.id}
                                className={
                                    markingId === notification.id
                                        ? "notification-processing"
                                        : ""
                                }
                            >
                                <NotificationItem
                                    notification={notification}
                                    onRead={handleMarkAsRead}
                                />
                            </div>
                        ))}
                    </section>
                )}
            </div>
        </div>
    );
};

export default Notifications;

