import axios from "axios";
import { auth } from "../context/firebase";

const axiosInstance = axios.create({
  baseURL: "/api/backend",
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(async (config) => {
  const path = (config.url || "").split("?")[0];
  const method = config.method?.toLowerCase();
  if ((method === "post" && ["/post", "/tweets/translate", "/subscription/create-order", "/subscription/verify-payment"].includes(path)) ||
      (method === "patch" && path.startsWith("/userupdate/"))) {
    if (!auth.currentUser) throw new Error("Please sign in again.");
    const token = await auth.currentUser.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
export default axiosInstance;
