import api from "./api";

/*
 * RentFlow API response format:
 * { success: true, message: "...", data: ... }
 */
const unwrapResponse = (response) => {
  return response?.data?.data ?? response?.data ?? response;
};

/** Get the current organization's properties. */
export const getProperties = async (params = {}) => {
  const response = await api.get("/properties", {
    params: {
      page: params.page ?? 0,
      size: params.size ?? 10,
      sort: params.sort ?? "id,desc",
    },
  });

  return unwrapResponse(response);
};

/** Search/filter properties for the current organization. */
export const filterProperties = async (params = {}) => {
  const response = await api.get("/properties/filter", {
    params: {
      page: params.page ?? 0,
      size: params.size ?? 10,
      sort: params.sort ?? "id,desc",
      search: params.search || undefined,
      city: params.city || undefined,
      state: params.state || undefined,
      propertyType: params.propertyType || undefined,
      status: params.status || undefined,
    },
  });

  return unwrapResponse(response);
};

/** Get a property by ID. */
export const getPropertyById = async (id) => {
  if (!id || id === "undefined") {
    throw new Error("Property ID is required.");
  }

  const response = await api.get(`/properties/${id}`);
  return unwrapResponse(response);
};

/**
 * Check for an existing physical property before creating a new record.
 * The backend matches the normalized address, not the property name.
 */
export const checkPropertyDuplicate = async (propertyData) => {
  const response = await api.post(
    "/properties/duplicate-check",
    propertyData,
  );

  return unwrapResponse(response);
};

/** Create a property after duplicate discovery returns no matches. */
export const createProperty = async (propertyData) => {
  const response = await api.post("/properties", propertyData);
  return unwrapResponse(response);
};

/** Request access to a property registered by another organization. */
export const requestPropertyAccess = async (propertyId, message) => {
  if (!propertyId) {
    throw new Error("Property ID is required to request access.");
  }

  const response = await api.post(
    `/property-access-requests/properties/${propertyId}`,
    null,
    {
      params: message ? { message } : {},
    },
  );

  return unwrapResponse(response);
};

/** Update a property. */
export const updateProperty = async (id, propertyData) => {
  if (!id || id === "undefined") {
    throw new Error("Property ID is required.");
  }

  const response = await api.put(`/properties/${id}`, propertyData);
  return unwrapResponse(response);
};

/** Delete a property. */
export const deleteProperty = async (id) => {
  if (!id || id === "undefined") {
    throw new Error("Property ID is required.");
  }

  const response = await api.delete(`/properties/${id}`);
  return unwrapResponse(response);
};

/** Get the current tenant's property. */
export const getMyProperty = async (config = {}) => {
  const response = await api.get("/tenants/me/property", config);
  return unwrapResponse(response);
};