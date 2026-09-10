import api from "./api";

export const getProperties = async (params = {}) => {
  const response = await api.get("/properties", {
    params: {
      page: params.page ?? 0,
      size: params.size ?? 10,
      sort: params.sort ?? "id,desc",
    },
  });

  return response.data;
};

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
      minRent: params.minRent || undefined,
      maxRent: params.maxRent || undefined,
    },
  });

  return response.data;
};

export const getPropertyById = async (id) => {
  const response = await api.get(`/properties/${id}`);
  return response.data;
};

export const createProperty = async (propertyData) => {
  const response = await api.post("/properties", propertyData);
  return response.data;
};

export const updateProperty = async (id, propertyData) => {
  const response = await api.put(`/properties/${id}`, propertyData);
  return response.data;
};

export const deleteProperty = async (id) => {
  const response = await api.delete(`/properties/${id}`);
  return response.data;
};

/* ========================================================= TENANT PROPERTY ========================================================= */ /** * Fetch the property assigned to the * currently authenticated tenant. */ export const getMyProperty =
  async () => {
    const response = await api.get("/tenants/me/property");
    return response.data;
  };
