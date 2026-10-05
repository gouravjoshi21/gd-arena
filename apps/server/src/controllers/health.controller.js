import ApiResponse from "../utils/apiResponse.js";

export async function getHealth(_req, res) {
  return ApiResponse.success(res, {
    message: "Server is running",
    data: { timestamp: new Date().toISOString() },
  });
}
