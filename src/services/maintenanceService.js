
import api from "./api";

// =========================================================
// Create Maintenance Request
// =========================================================

export const createMaintenance = async (maintenanceData) => {
    const response = await api.post(
        "/maintenance",
        maintenanceData
    );

    return response.data;
};

// =========================================================
// Get All Maintenance Requests
// OWNER / TENANT
// =========================================================

export const getAllMaintenance = async () => {
    const response = await api.get("/maintenance");

    return response.data;
};

// =========================================================
// Get Maintenance By ID
// OWNER / TENANT
// =========================================================

export const getMaintenanceById = async (id) => {
    const response = await api.get(
        `/maintenance/${id}`
    );

    return response.data;
};

// =========================================================
// Get Maintenance By Property
// OWNER
// =========================================================

export const getMaintenanceByProperty = async (propertyId) => {
    const response = await api.get(
        `/maintenance/property/${propertyId}`
    );

    return response.data;
};

// =========================================================
// Get Maintenance By Tenant
// OWNER / TENANT
// =========================================================

export const getMaintenanceByTenant = async (tenantId) => {
    const response = await api.get(
        `/maintenance/tenant/${tenantId}`
    );

    return response.data;
};

// =========================================================
// Update Maintenance
// OWNER
// =========================================================

export const updateMaintenance = async (
    id,
    maintenanceData
) => {
    const response = await api.put(
        `/maintenance/${id}`,
        maintenanceData
    );

    return response.data;
};

// =========================================================
// Start Maintenance
// OPEN → IN_PROGRESS
// OWNER
// =========================================================

export const startMaintenance = async (id) => {
    const response = await api.patch(
        `/maintenance/${id}/start`
    );

    return response.data;
};

// =========================================================
// Resolve Maintenance
// IN_PROGRESS → RESOLVED
// OWNER
// =========================================================

export const resolveMaintenance = async (id) => {
    const response = await api.patch(
        `/maintenance/${id}/resolve`
    );

    return response.data;
};

// =========================================================
// Close Maintenance
// RESOLVED → CLOSED
// OWNER
// =========================================================

export const closeMaintenance = async (id) => {
    const response = await api.patch(
        `/maintenance/${id}/close`
    );

    return response.data;
};

