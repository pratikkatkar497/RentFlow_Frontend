
import api from "./api";

/**
 * Fetch the most recent audit log records.
 * The backend is expected to return an ApiResponse containing
 * a success flag and an array of audit logs in data.
 */
export const getRecentAuditLogs = async () => {
    const response = await api.get("/admin/audit-logs");
    return response.data;
};

export default {
    getRecentAuditLogs,
};
