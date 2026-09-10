import { useEffect, useRef, useState } from "react";
import { Bell, Check, Loader2, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
    getUnreadCount,
    getUnreadNotifications,
    markAsRead,
} from "../../services/notificationService";
import "./Header.css";

const Header = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(null);

    const notificationRef = useRef(null);

    /*
     * Extract API data safely.
     *
     * Supports responses such as:
     * {
     *   success: true,
     *   data: [...]
     * }
     *
     * or:
     * {
     *   data: [...]
     * }
     *
     * or direct arrays.
     */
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

    const extractCount = (response) => {
        if (typeof response === "number") {
            return response;
        }

        if (typeof response?.data === "number") {
            return response.data;
        }

        if (typeof response?.result === "number") {
            return response.result;
        }

        return 0;
    };

    /*
     * Load unread notification count.
     */
    const loadUnreadCount = async () => {
        try {
            const response = await getUnreadCount();
            setUnreadCount(extractCount(response));
        } catch (error) {
            console.error(
                "Failed to load unread notification count:",
                error
            );
        }
    };

    /*
     * Load unread notifications for dropdown.
     */
    const loadUnreadNotifications = async () => {
        try {
            setLoading(true);

            const response = await getUnreadNotifications();

            const data = extractData(response);

            setNotifications(data.slice(0, 5));
        } catch (error) {
            console.error(
                "Failed to load unread notifications:",
                error
            );

            setNotifications([]);
        } finally {
            setLoading(false);
        }
    };

    /*
     * Initial unread count.
     */
    useEffect(() => {
        if (user) {
            loadUnreadCount();
        }
    }, [user]);

    /*
     * Refresh count periodically.
     *
     * This allows the header to detect notifications generated
     * by lease/payment/maintenance operations without requiring
     * the user to refresh the browser.
     */
    useEffect(() => {
        if (!user) {
            return;
        }

        const interval = setInterval(() => {
            loadUnreadCount();
        }, 30000);

        return () => clearInterval(interval);
    }, [user]);

    /*
     * Load notifications when dropdown opens.
     */
    useEffect(() => {
        if (isOpen) {
            loadUnreadNotifications();
        }
    }, [isOpen]);

    /*
     * Close dropdown when clicking outside.
     */
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener(
            "mousedown",
            handleClickOutside
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );
        };
    }, []);

    /*
     * Mark one notification as read.
     */
    const handleMarkAsRead = async (notification) => {
        if (!notification?.id) {
            return;
        }

        try {
            setActionLoading(notification.id);

            await markAsRead(notification.id);

            setNotifications((previous) =>
                previous.filter(
                    (item) => item.id !== notification.id
                )
            );

            setUnreadCount((previous) =>
                Math.max(previous - 1, 0)
            );
        } catch (error) {
            console.error(
                "Failed to mark notification as read:",
                error
            );
        } finally {
            setActionLoading(null);
        }
    };

    /*
     * Navigate to full notification page.
     */
    const handleViewAll = () => {
    setIsOpen(false);

    if (user?.role === "TENANT") {
        navigate("/tenant/notifications");
    } else {
        navigate("/notifications");
    }
};

    /*
     * Notification title fallback.
     */
    const getNotificationTitle = (notification) => {
        return (
            notification?.title ||
            notification?.type?.replaceAll("_", " ") ||
            "Notification"
        );
    };

    /*
     * Notification message fallback.
     */
    const getNotificationMessage = (notification) => {
        return (
            notification?.message ||
            "You have a new notification."
        );
    };

    /*
     * Format notification date.
     */
    const formatDate = (date) => {
        if (!date) {
            return "";
        }

        try {
            return new Date(date).toLocaleString("en-IN", {
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
            });
        } catch {
            return "";
        }
    };

    return (
        <header className="app-header">

            <div className="header-left">
                <h2>RentFlow</h2>
            </div>

            <div className="header-right">

                {/* Notification */}
                <div
                    className="notification-wrapper"
                    ref={notificationRef}
                >

                    <button
                        type="button"
                        className={`notification-button ${
                            isOpen ? "active" : ""
                        }`}
                        onClick={() =>
                            setIsOpen((previous) => !previous)
                        }
                        aria-label="Notifications"
                        aria-expanded={isOpen}
                    >

                        <Bell size={19} />

                        {unreadCount > 0 && (
                            <span className="notification-badge">
                                {unreadCount > 99
                                    ? "99+"
                                    : unreadCount}
                            </span>
                        )}

                    </button>

                    {isOpen && (
                        <div className="notification-dropdown">

                            <div className="notification-dropdown-header">

                                <div>
                                    <h3>Notifications</h3>

                                    <span>
                                        {unreadCount > 0
                                            ? `${unreadCount} unread`
                                            : "You're all caught up"}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    className="notification-refresh"
                                    onClick={
                                        loadUnreadNotifications
                                    }
                                    disabled={loading}
                                    aria-label="Refresh notifications"
                                >
                                    {loading ? (
                                        <Loader2
                                            size={16}
                                            className="spin"
                                        />
                                    ) : (
                                        <RefreshCw size={16} />
                                    )}
                                </button>

                            </div>

                            <div className="notification-list">

                                {loading ? (
                                    <div className="notification-loading">

                                        <Loader2
                                            size={22}
                                            className="spin"
                                        />

                                        <span>
                                            Loading notifications...
                                        </span>

                                    </div>
                                ) : notifications.length === 0 ? (
                                    <div className="notification-empty">

                                        <div className="notification-empty-icon">
                                            <Bell size={20} />
                                        </div>

                                        <strong>
                                            No unread notifications
                                        </strong>

                                        <span>
                                            You're all caught up.
                                        </span>

                                    </div>
                                ) : (
                                    notifications.map(
                                        (notification) => (
                                            <div
                                                className="notification-item"
                                                key={notification.id}
                                            >

                                                <div className="notification-item-content">

                                                    <div className="notification-item-title">
                                                        {getNotificationTitle(
                                                            notification
                                                        )}
                                                    </div>

                                                    <div className="notification-item-message">
                                                        {getNotificationMessage(
                                                            notification
                                                        )}
                                                    </div>

                                                    <div className="notification-item-date">
                                                        {formatDate(
                                                            notification.createdAt
                                                        )}
                                                    </div>

                                                </div>

                                                <button
                                                    type="button"
                                                    className="notification-read-button"
                                                    onClick={() =>
                                                        handleMarkAsRead(
                                                            notification
                                                        )
                                                    }
                                                    disabled={
                                                        actionLoading ===
                                                        notification.id
                                                    }
                                                    title="Mark as read"
                                                    aria-label="Mark notification as read"
                                                >

                                                    {actionLoading ===
                                                    notification.id ? (
                                                        <Loader2
                                                            size={15}
                                                            className="spin"
                                                        />
                                                    ) : (
                                                        <Check
                                                            size={15}
                                                        />
                                                    )}

                                                </button>

                                            </div>
                                        )
                                    )
                                )}

                            </div>

                            <div className="notification-dropdown-footer">

                                <button
                                    type="button"
                                    onClick={handleViewAll}
                                >
                                    View all notifications
                                </button>

                            </div>

                        </div>
                    )}

                </div>

                {/* User */}
                <div className="header-user">

                    <div className="user-avatar">
                        {user?.email
                            ?.charAt(0)
                            .toUpperCase()}
                    </div>

                    <div className="user-info">

                        <span className="user-email">
                            {user?.email}
                        </span>

                        <span className="user-role">
                            {user?.role}
                        </span>

                    </div>

                </div>

            </div>

        </header>
    );
};

export default Header;