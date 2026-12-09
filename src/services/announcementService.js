import api from "./api";

export const getAnnouncementHistory = async () => {
  const response = await api.get("/admin/announcements");
  return response.data;
};

export const sendAnnouncement = async (announcementData) => {
  const response = await api.post(
    "/admin/announcements",
    announcementData
  );

  return response.data;
};