import api from "./api";

/**
 * Fetch the currently authenticated user's profile.
 */
export const getMyProfile = async () => {
    const response = await api.get("/profile");

    return response.data;
};

/**
 * Update the currently authenticated user's profile.
 *
 * Editable fields:
 * - firstName
 * - lastName
 * - phone
 */
export const updateMyProfile = async (profileData) => {
    const response = await api.put(
        "/profile",
        profileData
    );

    return response.data;
};

/**
 * Change the currently authenticated user's password.
 *
 * This uses the existing authentication endpoint.
 */
export const changePassword = async (passwordData) => {
    const response = await api.put(
        "/auth/change-password",
        passwordData
    );

    return response.data;
};