
import api from "./api";

/**
 * Get all notifications for the logged-in user.
 */
export const getMyNotifications = async () => {
    const response = await api.get("/notifications");
    return response.data;
};

/**
 * Get only unread notifications.
 */
export const getUnreadNotifications = async () => {
    const response = await api.get("/notifications/unread");
    return response.data;
};

/**
 * Get unread notification count.
 */
export const getUnreadCount = async () => {
    const response = await api.get("/notifications/unread/count");
    return response.data;
};

/**
 * Mark a single notification as read.
 */
export const markAsRead = async (notificationId) => {
    const response = await api.patch(
        `/notifications/${notificationId}/read`
    );

    return response.data;
};

/**
 * Mark all notifications as read.
 */
export const markAllAsRead = async () => {
    const response = await api.patch("/notifications/read-all");

    return response.data;
};

