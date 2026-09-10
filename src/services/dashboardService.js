import api from "./api";

export const getOwnerDashboard = async () => {
    const response = await api.get("/dashboard/owner");

    return response.data;
};

export const getTenantDashboard = async () => {
    const response = await api.get("/dashboard/tenant");

    return response.data;
};