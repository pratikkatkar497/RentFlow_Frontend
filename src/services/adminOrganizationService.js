
import api from "./api";

/**
 * Get all active organizations
 */
export const getOrganizations = async () => {
    const response = await api.get("/admin/organizations");

    return response.data;
};

/**
 * Get organization by ID
 */
export const getOrganizationById = async (id) => {
    const response = await api.get(
        `/admin/organizations/${id}`
    );

    return response.data;
};

/**
 * Create a new organization
 */
export const createOrganization = async (organizationData) => {
    const response = await api.post(
        "/admin/organizations",
        organizationData
    );

    return response.data;
};

/**
 * Update an organization
 */
export const updateOrganization = async (
    id,
    organizationData
) => {
    const response = await api.put(
        `/admin/organizations/${id}`,
        organizationData
    );

    return response.data;
};

/**
 * Deactivate an organization
 */
export const deactivateOrganization = async (id) => {
    const response = await api.patch(
        `/admin/organizations/${id}/deactivate`
    );

    return response.data;
};

export const activateOrganization = async (id) => {
    const response = await api.patch(
        `/admin/organizations/${id}/activate`
    );

    return response.data;
};
