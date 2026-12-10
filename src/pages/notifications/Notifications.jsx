
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Bell,
    CheckCheck,
    Clock3,
    CreditCard,
    FileText,
    Loader2,
    RefreshCw,
    Wrench,
    AlertCircle,
    CalendarDays,
    CheckCircle2,
    Inbox,
} from "lucide-react";

import {
    getMyNotifications,
    getUnreadNotifications,
    markAsRead,
    markAllAsRead,
} from "../../services/notificationService";

import "./Notifications.css";

const getNotificationIcon = (type) => {
    if (type?.startsWith("PAYMENT")) {
        return <CreditCard size={20} />;
    }

    if (type?.startsWith("MAINTENANCE")) {
        return <Wrench size={20} />;
    }

    if (type?.startsWith("LEASE")) {
        return <FileText size={20} />;
    }

    return <Bell size={20} />;
};

const getNotificationTypeClass = (type) => {
    if (type?.startsWith("PAYMENT")) return "payment";
    if (type?.startsWith("MAINTENANCE")) return "maintenance";
    if (type?.startsWith("LEASE")) return "lease";
    return "default";
};

const formatNotificationType = (type) => {
    if (!type) return "Notification";

    return type
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const formatDateTime = (value) => {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const extractNotifications = (response) => {
    if (Array.isArray(response)) return response;

    const candidates = [
        response?.data,
        response?.result,
        response?.content,
        response?.data?.content,
        response?.data?.data,
        response?.result?.content,
    ];

    return candidates.find(Array.isArray) || [];
};

const isUnreadNotification = (notification) =>
    String(notification?.status || "").toUpperCase() === "UNREAD";

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Unable to load notifications. Please try again.";

const LoadingState = () => (
    <div className="notifications-loading" aria-label="Loading notifications">
        {[1, 2, 3, 4].map((item) => (
            <div className="notification-skeleton" key={item}>
                <div className="skeleton skeleton-icon" />
                <div className="skeleton-content">
                    <div className="skeleton skeleton-title" />
                    <div className="skeleton skeleton-message" />
                    <div className="skeleton skeleton-date" />
                </div>
            </div>
        ))}
    </div>
);

const EmptyState = ({ unreadOnly }) => (
    <section className="notifications-empty">
        <div className="empty-icon">
            {unreadOnly ? (
                <CheckCircle2 size={30} />
            ) : (
                <Inbox size={30} />
            )}
        </div>

        <h3>
            {unreadOnly
                ? "You're all caught up"
                : "No notifications yet"}
        </h3>

        <p>
            {unreadOnly
                ? "You don't have any unread notifications. New updates will appear here."
                : "Updates about your properties, leases, payments and maintenance will appear here."}
        </p>
    </section>
);

const ErrorState = ({ message, onRetry }) => (
    <section className="notifications-error" role="alert">
        <div className="error-icon">
            <AlertCircle size={23} />
        </div>

        <div className="notifications-error-copy">
            <h3>Unable to load notifications</h3>
            <p>{message}</p>
        </div>

        <button
            type="button"
            className="notification-retry-btn"
            onClick={onRetry}
        >
            <RefreshCw size={15} />
            Retry
        </button>
    </section>
);

const NotificationItem = ({
    notification,
    onRead,
    isProcessing,
}) => {
    const isUnread = isUnreadNotification(notification);
    const typeClass = getNotificationTypeClass(notification.type);

    return (
        <article
            className={`notification-item ${
                isUnread ? "notification-unread" : ""
            } ${isProcessing ? "notification-processing" : ""}`}
        >
            <div className={`notification-icon ${typeClass}`}>
                {getNotificationIcon(notification.type)}
            </div>

            <div className="notification-content">
                <div className="notification-top">
                    <div className="notification-heading">
                        <span className={`notification-type ${typeClass}`}>
                            {formatNotificationType(notification.type)}
                        </span>

                        <h3>{notification.title || "Notification"}</h3>
                    </div>

                    {isUnread && (
                        <span className="unread-indicator">
                            <span />
                            New
                        </span>
                    )}
                </div>

                <p className="notification-message">
                    {notification.message || "No additional details available."}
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
                            disabled={isProcessing}
                        >
                            {isProcessing ? (
                                <Loader2
                                    size={15}
                                    className="notification-spinner"
                                />
                            ) : (
                                <CheckCheck size={15} />
                            )}
                            {isProcessing ? "Updating…" : "Mark as read"}
                        </button>
                    )}

                    {!isUnread && (
                        <span className="read-label">
                            <CheckCircle2 size={14} />
                            Read
                        </span>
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
    const [processingIds, setProcessingIds] = useState(() => new Set());
    const [markingAll, setMarkingAll] = useState(false);

    const requestIdRef = useRef(0);
    const processingIdsRef = useRef(new Set());
    const markingAllRef = useRef(false);

    const loadNotifications = useCallback(async () => {
        const requestId = ++requestIdRef.current;

        try {
            setLoading(true);
            setError("");

            const response =
                activeFilter === "UNREAD"
                    ? await getUnreadNotifications()
                    : await getMyNotifications();

            const result = extractNotifications(response);

            if (requestId === requestIdRef.current) {
                setNotifications(result);
            }
        } catch (err) {
            if (requestId === requestIdRef.current) {
                setError(getErrorMessage(err));
                setNotifications([]);
            }
        } finally {
            if (requestId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, [activeFilter]);

    useEffect(() => {
        loadNotifications();

        return () => {
            requestIdRef.current += 1;
        };
    }, [loadNotifications]);

    const unreadCount = useMemo(
        () => notifications.filter(isUnreadNotification).length,
        [notifications]
    );

    const totalCount = notifications.length;

    const handleMarkAsRead = async (notificationId) => {
        if (
            notificationId == null ||
            processingIdsRef.current.has(notificationId) ||
            markingAllRef.current
        ) {
            return;
        }

        processingIdsRef.current.add(notificationId);
        setProcessingIds(new Set(processingIdsRef.current));
        setError("");

        try {
            await markAsRead(notificationId);

            setNotifications((current) =>
                activeFilter === "UNREAD"
                    ? current.filter(
                          (notification) => notification.id !== notificationId
                      )
                    : current.map((notification) =>
                          notification.id === notificationId
                              ? { ...notification, status: "READ" }
                              : notification
                      )
            );
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    "Unable to mark notification as read. Please try again."
            );
        } finally {
            processingIdsRef.current.delete(notificationId);
            setProcessingIds(new Set(processingIdsRef.current));
        }
    };

    const handleMarkAllAsRead = async () => {
        if (
            markingAllRef.current ||
            loading ||
            unreadCount === 0
        ) {
            return;
        }

        markingAllRef.current = true;
        setMarkingAll(true);
        setError("");

        try {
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
            markingAllRef.current = false;
            setMarkingAll(false);
        }
    };

    const handleFilterChange = (filter) => {
        if (filter !== activeFilter) {
            setActiveFilter(filter);
        }
    };

    return (
        <main className="notifications-page">
            <div className="notifications-container">
                <header className="notifications-header">
                    <div className="notifications-title-row">
                        <div className="notifications-title-icon">
                            <Bell size={22} />
                        </div>

                        <div className="notifications-heading-copy">
                            <span className="notifications-eyebrow">
                                YOUR ACTIVITY
                            </span>
                            <h1>Notifications</h1>
                            <p>
                                Stay informed about important activity across
                                your RentFlow account.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="refresh-notifications-btn"
                        onClick={loadNotifications}
                        disabled={loading}
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? "notification-spinner" : ""}
                        />
                        Refresh
                    </button>
                </header>

                <section className="notification-summary">
                    <div className="summary-card">
                        <div className="summary-card-icon">
                            <Bell size={19} />
                        </div>
                        <div className="summary-card-copy">
                            <span>Notifications</span>
                            <strong>{loading ? "—" : totalCount}</strong>
                            <small>In this view</small>
                        </div>
                    </div>

                    <div className="summary-card unread-summary">
                        <div className="summary-card-icon">
                            <CalendarDays size={19} />
                        </div>
                        <div className="summary-card-copy">
                            <span>Unread notifications</span>
                            <strong>{loading ? "—" : unreadCount}</strong>
                            <small>Need your attention</small>
                        </div>
                    </div>
                </section>

                <section className="notifications-toolbar">
                    <div className="notification-toolbar-copy">
                        <h2>Recent activity</h2>
                        <p>Updates related to your rental operations</p>
                    </div>

                    <div className="notification-toolbar-actions">
                        <div
                            className="notification-tabs"
                            role="tablist"
                            aria-label="Notification filter"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeFilter === "ALL"}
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
                                role="tab"
                                aria-selected={activeFilter === "UNREAD"}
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
                                unreadCount === 0
                            }
                        >
                            {markingAll ? (
                                <Loader2
                                    size={15}
                                    className="notification-spinner"
                                />
                            ) : (
                                <CheckCheck size={15} />
                            )}
                            Mark all as read
                        </button>
                    </div>
                </section>

                {error && (
                    <ErrorState
                        message={error}
                        onRetry={loadNotifications}
                    />
                )}

                {!error && loading && <LoadingState />}

                {!error && !loading && notifications.length === 0 && (
                    <EmptyState unreadOnly={activeFilter === "UNREAD"} />
                )}

                {!error && !loading && notifications.length > 0 && (
                    <section className="notifications-list">
                        <div className="notifications-list-heading">
                            <span>
                                {activeFilter === "UNREAD"
                                    ? "Unread notifications"
                                    : "All notifications"}
                            </span>
                            <span>
                                {totalCount} {totalCount === 1 ? "item" : "items"}
                            </span>
                        </div>

                        {notifications.map((notification) => (
                            <NotificationItem
                                key={notification.id}
                                notification={notification}
                                onRead={handleMarkAsRead}
                                isProcessing={processingIds.has(notification.id)}
                            />
                        ))}
                    </section>
                )}
            </div>
        </main>
    );
};

export default Notifications;
