import { auth } from "@/context/firebase";
import axiosInstance from "./axiosInstance";

export async function sessionRequest(path: string, data: object = {}, method: "get" | "post" = "post") {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in again.");
  const headers = { Authorization: `Bearer ${await user.getIdToken()}` };
  return method === "get" ? axiosInstance.get(path, { headers }) :
    axiosInstance.post(path, data, { headers });
}
