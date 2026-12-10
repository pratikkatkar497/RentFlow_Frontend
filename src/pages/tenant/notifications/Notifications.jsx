
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    Bell,
    CalendarDays,
    Check,
    CheckCheck,
    ChevronLeft,
    ChevronRight,
    CreditCard,
    FileText,
    Loader2,
    RefreshCw,
    Wrench,
} from "lucide-react";

import {
    getMyNotifications,
    markAsRead,
    markAllAsRead,
} from "../../../services/notificationService";

import "./Notifications.css";

const PAGE_SIZE = 8;

const extractNotifications = (response) => {
    if (!response) return [];

    if (response.success === false) {
        throw new Error(response.message || "Unable to load notifications.");
    }

    let data = response.data ?? response;

    if (data?.success === false) {
        throw new Error(data.message || "Unable to load notifications.");
    }

    if (data?.data !== undefined) {
        data = data.data;
    }

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.result)) return data.result;

    return [];
};

const isUnread = (notification) =>
    String(notification?.status || "").toUpperCase() === "UNREAD";

const formatDate = (value) => {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
};

const formatLatestDate = (value) => {
    if (!value) return "None";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "None";
    }

    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(date);
};

const getNotificationCategory = (type) => {
    const normalizedType = String(type || "").toUpperCase();

    if (normalizedType.startsWith("LEASE_")) return "Lease";
    if (normalizedType.startsWith("PAYMENT_")) return "Payment";
    if (normalizedType.startsWith("MAINTENANCE_")) return "Maintenance";

    return "Notification";
};

const getNotificationIcon = (type) => {
    switch (getNotificationCategory(type)) {
        case "Lease":
            return <FileText size={19} />;
        case "Payment":
            return <CreditCard size={19} />;
        case "Maintenance":
            return <Wrench size={19} />;
        default:
            return <Bell size={19} />;
    }
};

const TenantNotifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [activeFilter, setActiveFilter] = useState("ALL");
    const [currentPage, setCurrentPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [actionError, setActionError] = useState("");
    const [pendingIds, setPendingIds] = useState(() => new Set());
    const [markingAll, setMarkingAll] = useState(false);

    const mountedRef = useRef(false);
    const requestIdRef = useRef(0);
    const pendingIdsRef = useRef(new Set());
    const markingAllRef = useRef(false);

    const loadNotifications = useCallback(async (showLoader = true) => {
        const requestId = ++requestIdRef.current;

        if (showLoader) {
            setLoading(true);
        } else {
            setRefreshing(true);
        }

        setError("");
        setActionError("");

        try {
            const response = await getMyNotifications();
            const data = extractNotifications(response);

            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            setNotifications(data);
            setCurrentPage(1);
        } catch (err) {
            if (!mountedRef.current || requestId !== requestIdRef.current) {
                return;
            }

            setError(
                err?.response?.data?.message ||
                    err?.message ||
                    "Unable to load notifications. Please try again."
            );
        } finally {
            if (mountedRef.current && requestId === requestIdRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        loadNotifications();

        return () => {
            mountedRef.current = false;
            requestIdRef.current += 1;
        };
    }, [loadNotifications]);

    const unreadNotifications = useMemo(
        () => notifications.filter(isUnread),
        [notifications]
    );

    const filteredNotifications = useMemo(
        () =>
            activeFilter === "UNREAD"
                ? unreadNotifications
                : notifications,
        [activeFilter, notifications, unreadNotifications]
    );

    const totalPages = Math.max(
        1,
        Math.ceil(filteredNotifications.length / PAGE_SIZE)
    );

    const startIndex = (currentPage - 1) * PAGE_SIZE;

    const paginatedNotifications = useMemo(
        () => filteredNotifications.slice(startIndex, startIndex + PAGE_SIZE),
        [filteredNotifications, startIndex]
    );

    const firstItem = filteredNotifications.length ? startIndex + 1 : 0;
    const lastItem = Math.min(
        startIndex + PAGE_SIZE,
        filteredNotifications.length
    );

    const pageNumbers = useMemo(() => {
        const pages = [];
        const maxVisible = 5;

        let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
        let end = Math.min(totalPages, start + maxVisible - 1);

        if (end - start + 1 < maxVisible) {
            start = Math.max(1, end - maxVisible + 1);
        }

        for (let page = start; page <= end; page += 1) {
            pages.push(page);
        }

        return pages;
    }, [currentPage, totalPages]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const latestNotification = useMemo(() => {
        if (!notifications.length) return null;

        return notifications.reduce((latest, current) => {
            const latestTime = new Date(latest?.createdAt || 0).getTime();
            const currentTime = new Date(current?.createdAt || 0).getTime();

            if (!Number.isFinite(currentTime)) return latest;
            if (!Number.isFinite(latestTime) || currentTime > latestTime) {
                return current;
            }

            return latest;
        }, notifications[0]);
    }, [notifications]);

    const updatePendingIds = (notificationId, pending) => {
        const next = new Set(pendingIdsRef.current);

        if (pending) {
            next.add(notificationId);
        } else {
            next.delete(notificationId);
        }

        pendingIdsRef.current = next;

        if (mountedRef.current) {
            setPendingIds(next);
        }
    };

    const handleFilterChange = (filter) => {
        setActiveFilter(filter);
        setCurrentPage(1);
    };

    const handleMarkAsRead = async (notificationId) => {
        if (
            notificationId === null ||
            notificationId === undefined ||
            pendingIdsRef.current.has(notificationId) ||
            markingAllRef.current
        ) {
            return;
        }

        updatePendingIds(notificationId, true);
        setActionError("");

        try {
            await markAsRead(notificationId);

            if (!mountedRef.current) return;

            setNotifications((previous) =>
                previous.map((notification) =>
                    notification.id === notificationId
                        ? { ...notification, status: "READ" }
                        : notification
                )
            );
        } catch (err) {
            if (!mountedRef.current) return;

            setActionError(
                err?.response?.data?.message ||
                    err?.message ||
                    "Could not mark this notification as read. Please try again."
            );
        } finally {
            updatePendingIds(notificationId, false);
        }
    };

    const handleMarkAllAsRead = async () => {
        if (!unreadNotifications.length || markingAllRef.current) return;

        markingAllRef.current = true;
        setMarkingAll(true);
        setActionError("");

        try {
            await markAllAsRead();

            if (!mountedRef.current) return;

            setNotifications((previous) =>
                previous.map((notification) => ({
                    ...notification,
                    status: "READ",
                }))
            );
        } catch (err) {
            if (!mountedRef.current) return;

            setActionError(
                err?.response?.data?.message ||
                    err?.message ||
                    "Could not mark all notifications as read. Please try again."
            );
        } finally {
            markingAllRef.current = false;

            if (mountedRef.current) {
                setMarkingAll(false);
            }
        }
    };

    const goToPage = (page) => {
        const nextPage = Math.min(Math.max(page, 1), totalPages);
        setCurrentPage(nextPage);
    };

    return (
        <main className="tenant-notifications-page">
            <header className="tenant-notifications-header">
                <div className="tenant-notifications-title-row">
                    <div className="tenant-notifications-title-icon">
                        <Bell size={21} />
                    </div>

                    <div>
                        <h1>Notifications</h1>
                        <p>
                            Stay updated with your lease, payments and
                            maintenance requests.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    className="tenant-refresh-button"
                    onClick={() => loadNotifications(false)}
                    disabled={refreshing || loading}
                >
                    {refreshing ? (
                        <Loader2 size={16} className="tenant-spin" />
                    ) : (
                        <RefreshCw size={16} />
                    )}
                    <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
                </button>
            </header>

            <section className="tenant-notification-summary">
                <article className="tenant-summary-card">
                    <div className="tenant-summary-icon total">
                        <Bell size={19} />
                    </div>
                    <div>
                        <span>Total notifications</span>
                        <strong>{notifications.length}</strong>
                    </div>
                </article>

                <article className="tenant-summary-card">
                    <div className="tenant-summary-icon unread">
                        <AlertCircle size={19} />
                    </div>
                    <div>
                        <span>Unread notifications</span>
                        <strong>{unreadNotifications.length}</strong>
                    </div>
                </article>

                <article className="tenant-summary-card">
                    <div className="tenant-summary-icon activity">
                        <CalendarDays size={19} />
                    </div>
                    <div>
                        <span>Latest activity</span>
                        <strong className="tenant-latest-date">
                            {formatLatestDate(latestNotification?.createdAt)}
                        </strong>
                    </div>
                </article>
            </section>

            <section className="tenant-notification-toolbar">
                <div
                    className="tenant-notification-tabs"
                    role="tablist"
                    aria-label="Notification filters"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeFilter === "ALL"}
                        className={activeFilter === "ALL" ? "active" : ""}
                        onClick={() => handleFilterChange("ALL")}
                    >
                        All
                        <span>{notifications.length}</span>
                    </button>

                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeFilter === "UNREAD"}
                        className={activeFilter === "UNREAD" ? "active" : ""}
                        onClick={() => handleFilterChange("UNREAD")}
                    >
                        Unread
                        <span>{unreadNotifications.length}</span>
                    </button>
                </div>

                {unreadNotifications.length > 0 && (
                    <button
                        type="button"
                        className="tenant-mark-all-button"
                        onClick={handleMarkAllAsRead}
                        disabled={markingAll}
                    >
                        {markingAll ? (
                            <Loader2 size={15} className="tenant-spin" />
                        ) : (
                            <CheckCheck size={16} />
                        )}
                        {markingAll ? "Updating..." : "Mark all as read"}
                    </button>
                )}
            </section>

            {error && (
                <div className="tenant-notification-error" role="alert">
                    <AlertCircle size={18} />
                    <div>
                        <strong>Unable to load notifications</strong>
                        <span>{error}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => loadNotifications()}
                        disabled={loading}
                    >
                        Retry
                    </button>
                </div>
            )}

            {actionError && (
                <div className="tenant-notification-action-error" role="alert">
                    <AlertCircle size={16} />
                    <span>{actionError}</span>
                    <button
                        type="button"
                        onClick={() => setActionError("")}
                        aria-label="Dismiss error"
                    >
                        ×
                    </button>
                </div>
            )}

            {loading ? (
                <section
                    className="tenant-notification-list"
                    aria-label="Loading notifications"
                >
                    {[1, 2, 3, 4].map((item) => (
                        <div className="tenant-notification-skeleton" key={item}>
                            <div className="skeleton-icon" />
                            <div className="skeleton-content">
                                <div className="skeleton-category" />
                                <div className="skeleton-title" />
                                <div className="skeleton-message" />
                                <div className="skeleton-date" />
                            </div>
                        </div>
                    ))}
                </section>
            ) : filteredNotifications.length === 0 ? (
                <section className="tenant-notification-empty">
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
                            ? "You're all caught up. There are no unread updates."
                            : "Important updates about your RentFlow account will appear here."}
                    </p>

                    {activeFilter === "UNREAD" && notifications.length > 0 && (
                        <button
                            type="button"
                            onClick={() => handleFilterChange("ALL")}
                        >
                            View all notifications
                        </button>
                    )}
                </section>
            ) : (
                <>
                    <section
                        className="tenant-notification-list"
                        aria-label="Notifications"
                    >
                        {paginatedNotifications.map((notification) => {
                            const unread = isUnread(notification);
                            const isPending =
                                pendingIds.has(notification.id) || markingAll;
                            const category = getNotificationCategory(
                                notification.type
                            );

                            return (
                                <article
                                    className={`tenant-notification-card ${
                                        unread ? "unread" : "read"
                                    }`}
                                    key={notification.id}
                                >
                                    <div
                                        className={`tenant-notification-icon ${category.toLowerCase()}`}
                                    >
                                        {getNotificationIcon(notification.type)}
                                    </div>

                                    <div className="tenant-notification-content">
                                        <div className="tenant-notification-top">
                                            <div className="tenant-notification-heading">
                                                <span className="tenant-notification-category">
                                                    {category}
                                                </span>
                                                <h3>
                                                    {notification.title ||
                                                        "Notification"}
                                                </h3>
                                            </div>

                                            {unread && (
                                                <span
                                                    className="tenant-unread-dot"
                                                    aria-label="Unread"
                                                />
                                            )}
                                        </div>

                                        <p>
                                            {notification.message ||
                                                "No additional details are available."}
                                        </p>

                                        <div className="tenant-notification-bottom">
                                            <span className="tenant-notification-date">
                                                <CalendarDays size={13} />
                                                {formatDate(notification.createdAt)}
                                            </span>

                                            {unread ? (
                                                <button
                                                    type="button"
                                                    className="tenant-read-button"
                                                    onClick={() =>
                                                        handleMarkAsRead(
                                                            notification.id
                                                        )
                                                    }
                                                    disabled={isPending}
                                                >
                                                    {isPending ? (
                                                        <Loader2
                                                            size={14}
                                                            className="tenant-spin"
                                                        />
                                                    ) : (
                                                        <Check size={15} />
                                                    )}
                                                    {isPending
                                                        ? "Updating..."
                                                        : "Mark as read"}
                                                </button>
                                            ) : (
                                                <span className="tenant-read-status">
                                                    <CheckCheck size={14} />
                                                    Read
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </section>

                    <footer className="tenant-notification-pagination">
                        <div className="tenant-pagination-info">
                            Showing <strong>{firstItem}</strong>–<strong>{lastItem}</strong>
                            {" "}of <strong>{filteredNotifications.length}</strong> notifications
                        </div>

                        {totalPages > 1 && (
                            <nav
                                className="tenant-pagination-controls"
                                aria-label="Notification pages"
                            >
                                <button
                                    type="button"
                                    className="tenant-pagination-arrow"
                                    onClick={() => goToPage(currentPage - 1)}
                                    disabled={currentPage === 1}
                                    aria-label="Previous page"
                                >
                                    <ChevronLeft size={16} />
                                    <span>Previous</span>
                                </button>

                                <div className="tenant-pagination-numbers">
                                    {pageNumbers.map((page) => (
                                        <button
                                            type="button"
                                            key={page}
                                            className={
                                                currentPage === page ? "active" : ""
                                            }
                                            onClick={() => goToPage(page)}
                                            aria-current={
                                                currentPage === page ? "page" : undefined
                                            }
                                            aria-label={`Page ${page}`}
                                        >
                                            {page}
                                        </button>
                                    ))}
                                </div>

                                <button
                                    type="button"
                                    className="tenant-pagination-arrow"
                                    onClick={() => goToPage(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                    aria-label="Next page"
                                >
                                    <span>Next</span>
                                    <ChevronRight size={16} />
                                </button>
                            </nav>
                        )}
                    </footer>
                </>
            )}
        </main>
    );
};

export default TenantNotifications;
