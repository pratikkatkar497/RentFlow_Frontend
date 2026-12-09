
import api from "./api";

export const getOwnerReport = async (startDate, endDate) => {
  const response = await api.get("/owner/reports", {
    params: {
      startDate,
      endDate,
    },
  });

  return response.data;
};
