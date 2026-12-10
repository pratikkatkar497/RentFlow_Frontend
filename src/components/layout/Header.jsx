
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import {
    Bell,
    Check,
    Loader2,
    Menu,
    RefreshCw,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
    getUnreadCount,
    getUnreadNotifications,
    markAsRead,
} from "../../services/notificationService";
import "./Header.css";

/* =================================
   API Response Helpers
================================= */

const extractData = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.result)) return response.result;

    return [];
};

const extractCount = (response) => {
    if (typeof response === "number") return response;
    if (typeof response?.data === "number") return response.data;
    if (typeof response?.result === "number") return response.result;

    return 0;
};

/* =================================
   Notification Helpers
================================= */

const getNotificationTitle = (notification) =>
    notification?.title ||
    notification?.type?.replaceAll("_", " ") ||
    "Notification";

const getNotificationMessage = (notification) =>
    notification?.message || "You have a new notification.";

const formatDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    });
};

/* =================================
   Header Component
================================= */

const Header = ({ onMenuClick = () => {} }) => {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(null);

    const notificationRef = useRef(null);

    /* =================================
       Load Unread Count
    ================================= */

    const loadUnreadCount = useCallback(async () => {
        try {
            const response = await getUnreadCount();
            setUnreadCount(extractCount(response));
        } catch (error) {
            console.error(
                "Failed to load unread notification count:",
                error
            );
        }
    }, []);

    /* =================================
       Load Unread Notifications
    ================================= */

    const loadUnreadNotifications = useCallback(async () => {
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
    }, []);

    /* =================================
       Initial Unread Count
    ================================= */

    useEffect(() => {
        if (!user) {
            setUnreadCount(0);
            setNotifications([]);
            return;
        }

        loadUnreadCount();
    }, [user, loadUnreadCount]);

    /* =================================
       Automatic Count Refresh
       Every 30 Seconds
    ================================= */

    useEffect(() => {
        if (!user) return undefined;

        const intervalId = setInterval(() => {
            loadUnreadCount();
        }, 30000);

        return () => clearInterval(intervalId);
    }, [user, loadUnreadCount]);

    /* =================================
       Load Dropdown Notifications
    ================================= */

    useEffect(() => {
        if (isOpen) {
            loadUnreadNotifications();
        }
    }, [isOpen, loadUnreadNotifications]);

    /* =================================
       Close Dropdown Outside Click
    ================================= */

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );
        };
    }, []);

    /* =================================
       Close Dropdown With Escape
    ================================= */

    useEffect(() => {
        if (!isOpen) return undefined;

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        };

        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("keydown", handleEscape);
        };
    }, [isOpen]);

    /* =================================
       Mark Notification As Read
    ================================= */

    const handleMarkAsRead = async (notification) => {
        if (!notification?.id || actionLoading !== null) {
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

    /* =================================
       View All Notifications
    ================================= */

    const handleViewAll = () => {
        setIsOpen(false);

        navigate(
            user?.role === "TENANT"
                ? "/tenant/notifications"
                : "/notifications"
        );
    };

    /* =================================
       Render
    ================================= */

    return (
        <header className="app-header">

            {/* Left Section */}
            <div className="header-left">

                <button
                    type="button"
                    className="mobile-menu-button"
                    onClick={onMenuClick}
                    aria-label="Toggle navigation menu"
                    title="Toggle navigation"
                >
                    <Menu size={21} />
                </button>

                <h2>RentFlow</h2>

            </div>

            {/* Right Section */}
            <div className="header-right">

                {/* Notifications */}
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
                        aria-label={`Notifications${
                            unreadCount > 0
                                ? `, ${unreadCount} unread`
                                : ""
                        }`}
                        aria-expanded={isOpen}
                        aria-haspopup="true"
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

                            {/* Dropdown Header */}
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
                                    onClick={loadUnreadNotifications}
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

                            {/* Notification List */}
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
                                    notifications.map((notification) => (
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
                                                    actionLoading !== null
                                                }
                                                title="Mark as read"
                                                aria-label="Mark notification as read"
                                            >

                                                {actionLoading === notification.id ? (
                                                    <Loader2
                                                        size={15}
                                                        className="spin"
                                                    />
                                                ) : (
                                                    <Check size={15} />
                                                )}

                                            </button>

                                        </div>
                                    ))
                                )}

                            </div>

                            {/* Dropdown Footer */}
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

                {/* User Information */}
                <div className="header-user">

                    <div className="user-avatar">
                        {user?.email?.charAt(0).toUpperCase() || "U"}
                    </div>

                    <div className="user-info">

                        <span className="user-email">
                            {user?.email || "User"}
                        </span>

                        <span className="user-role">
                            {user?.role || "USER"}
                        </span>

                    </div>

                </div>

            </div>

        </header>
    );
};

export default Header;
