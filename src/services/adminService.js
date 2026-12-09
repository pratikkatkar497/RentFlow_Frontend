
import api from "./api";

// Admin Dashboard
export const getAdminDashboard = async () => {
    const response = await api.get("/admin/dashboard");
    return response.data;
};

// Platform Overview Revenue and Growth Analytics
export const getPlatformOverviewAnalytics = async ({
    months,
    year,
    startDate,
    endDate,
} = {}) => {
    const response = await api.get("/admin/dashboard/analytics", {
        params: {
            ...(months !== undefined && months !== null
                ? { months }
                : {}),
            ...(year !== undefined && year !== null
                ? { year }
                : {}),
            ...(startDate ? { startDate } : {}),
            ...(endDate ? { endDate } : {}),
        },
    });

    return response.data;
};

// Subscription Plan Analytics
export const getSubscriptionPlanAnalytics = async () => {
    const response = await api.get("/admin/subscriptions/plan-analytics");
    return response.data;
};

// Subscription Purchase History
export const getSubscriptionPurchaseHistory = async ({
    page = 0,
    size = 10,
    status,
    search,
    organizationId,
} = {}) => {
    const response = await api.get("/admin/subscription-purchases", {
        params: {
            page,
            size,
            ...(status ? { status } : {}),
            ...(search ? { search } : {}),
            ...(organizationId !== undefined && organizationId !== null
                ? { organizationId }
                : {}),
        },
    });

    return response.data;
};
