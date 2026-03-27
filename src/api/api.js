import axios from "axios";
import { getUserSession } from "../storage/storage";

export const API = axios.create({
  baseURL: "https://app-backend-1s3q.onrender.com/api",
});

// Auto add token to all requests
API.interceptors.request.use(async (config) => {
  const data = await getUserSession();
  if (data?.token) {
    config.headers.Authorization = "Bearer " + data.token;
  }
  return config;
});

// Auto unwrap standard success responses
API.interceptors.response.use(
  (response) => {
    // If backend returns { success: true, data: ... }, unwrap it
    if (response.data && response.data.success === true && response.data.data !== undefined) {
      return { ...response, data: response.data.data };
    }
    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);
