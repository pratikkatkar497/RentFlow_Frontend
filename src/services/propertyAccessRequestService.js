
import api from "./api";

const unwrapResponse = (response) =>
  response?.data?.data ?? response?.data ?? response;

// Super Admin: all incoming requests, including history.
export const getIncomingPropertyAccessRequests = async () => {
  const response = await api.get("/property-access-requests/incoming");
  return unwrapResponse(response);
};

// Super Admin: approve request.
export const approvePropertyAccessRequest = async (requestId, note) => {
  const params = note?.trim() ? { note: note.trim() } : {};

  const response = await api.post(
    `/property-access-requests/${requestId}/approve`,
    null,
    { params }
  );

  return unwrapResponse(response);
};

// Super Admin: reject request.
export const rejectPropertyAccessRequest = async (requestId, note) => {
  const params = note?.trim() ? { note: note.trim() } : {};

  const response = await api.post(
    `/property-access-requests/${requestId}/reject`,
    null,
    { params }
  );

  return unwrapResponse(response);
};
