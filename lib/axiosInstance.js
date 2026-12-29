import axios from "axios";

const axiosInstance = axios.create({
  baseURL: "/api/backend",
  headers: {
    "Content-Type": "application/json",
  },
});
export default axiosInstance;
