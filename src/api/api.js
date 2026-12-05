import axios from "axios";
import { Platform } from "react-native";
import { getUserSession } from "../storage/storage";
import { supabase } from "./supabase";

// 1. Candidate URLs for local server
const CANDIDATE_LOCAL_URLS = [
  process.env.EXPO_PUBLIC_API_URL,
  process.env.EXPO_PUBLIC_LOCAL_API_URL,
  "http://192.168.1.10:5000/api",
  "http://localhost:5000/api",
  Platform.OS === "android" ? "http://10.0.2.2:5000/api" : null,
].filter(Boolean);

// Remove duplicates
const UNIQUE_LOCAL_URLS = [...new Set(CANDIDATE_LOCAL_URLS)];

export const ONLINE_API_URL =
  process.env.EXPO_PUBLIC_ONLINE_API_URL ||
  "https://app-backend-1s3q.onrender.com/api";

// In production APK builds (!__DEV__), use Render backend directly instead of probing local LAN IPs
const IS_DEV = typeof __DEV__ !== "undefined" ? __DEV__ : false;

// Initial default baseURL
let activeBaseURL = !IS_DEV && ONLINE_API_URL
  ? ONLINE_API_URL
  : UNIQUE_LOCAL_URLS[0] || ONLINE_API_URL || "http://192.168.1.10:5000/api";
let hasResolvedServer = false;

export const API = axios.create({
  baseURL: activeBaseURL,
  timeout: 20000,
});

/**
 * In development (__DEV__), checks local ports/IPs first, then online Render URL.
 * In production APK (!__DEV__), binds directly to the deployed Render backend.
 */
export const checkServerConnectivity = async () => {
  if (hasResolvedServer) return activeBaseURL;

  if (!IS_DEV && ONLINE_API_URL) {
    activeBaseURL = ONLINE_API_URL;
    API.defaults.baseURL = ONLINE_API_URL;
    hasResolvedServer = true;
    // Warm up Render free tier in background
    axios.get(`${ONLINE_API_URL}/recipes/test`, { timeout: 15000 }).catch(() => {});
    return activeBaseURL;
  }

  // 1. Try local candidate URLs (dev only)
  for (const url of UNIQUE_LOCAL_URLS) {
    try {
      const testUrl = `${url}/recipes/test`;
      await axios.get(testUrl, { timeout: 1200 });

      activeBaseURL = url;
      API.defaults.baseURL = url;
      hasResolvedServer = true;
      console.log(`[API] ✅ Connected to local backend server at: ${url}`);
      return activeBaseURL;
    } catch (e) {
      // Continue trying next local candidate
    }
  }

  // 2. If all local candidates fail, and a valid online URL is provided:
  if (ONLINE_API_URL && !ONLINE_API_URL.includes("your-deployed-service")) {
    try {
      const testOnlineUrl = `${ONLINE_API_URL}/recipes/test`;
      await axios.get(testOnlineUrl, { timeout: 12000 });

      activeBaseURL = ONLINE_API_URL;
      API.defaults.baseURL = ONLINE_API_URL;
      hasResolvedServer = true;
      console.log(`[API] ✅ Connected to online server at: ${ONLINE_API_URL}`);
      return activeBaseURL;
    } catch (err) {
      console.warn(`[API] ⚠️ Online server unreachable (${ONLINE_API_URL}). Keeping fallback.`);
    }
  }

  // Default to first local URL if nothing else answered
  hasResolvedServer = true;
  console.log(`[API] Using default local URL: ${activeBaseURL}`);
  return activeBaseURL;
};

// Initiate server check
checkServerConnectivity();

// Request interceptor: Attach token & enforce activeBaseURL
API.interceptors.request.use(async (config) => {
  if (!config.baseURL || UNIQUE_LOCAL_URLS.includes(config.baseURL)) {
    config.baseURL = activeBaseURL;
  }

  try {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      config.headers.Authorization = "Bearer " + token;
    } else {
      const stored = await getUserSession();
      if (stored?.token) {
        config.headers.Authorization = "Bearer " + stored.token;
      }
    }
  } catch (e) {
    const stored = await getUserSession();
    if (stored?.token) {
      config.headers.Authorization = "Bearer " + stored.token;
    }
  }

  return config;
});

// Response interceptor: auto-unwrap data and handle network retries
API.interceptors.response.use(
  (response) => {
    if (response.data && response.data.success === true && response.data.data !== undefined) {
      return { ...response, data: response.data.data };
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // If local request failed with network error and an online URL is available
    const isNetworkError = !error.response || error.code === "ECONNABORTED" || error.message?.includes("Network");
    if (
      isNetworkError &&
      ONLINE_API_URL &&
      !ONLINE_API_URL.includes("your-deployed-service") &&
      originalRequest &&
      !originalRequest._retried
    ) {
      console.warn("[API] Local connection timed out. Retrying with online server...");
      originalRequest._retried = true;
      activeBaseURL = ONLINE_API_URL;
      API.defaults.baseURL = ONLINE_API_URL;
      originalRequest.baseURL = ONLINE_API_URL;
      return API(originalRequest);
    }

    return Promise.reject(error);
  }
);
