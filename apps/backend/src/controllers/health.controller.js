import { ApiResponse } from "../utils/api-response.js";

export async function getHealth(_req, res) {
  return ApiResponse.success(res, {
    message: "Backend API is running",
    data: { timestamp: new Date().toISOString() },
  });
}
