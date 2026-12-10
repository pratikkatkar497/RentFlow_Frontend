
import api from "./api";

export const getOwnerDashboard = async (config = {}) => {
    const response = await api.get("/dashboard/owner", config);

    return response.data;
};

export const getTenantDashboard = async (config = {}) => {
    const response = await api.get("/dashboard/tenant", config);

    return response.data;
};
