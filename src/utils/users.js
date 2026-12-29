import { col } from "../config/db.js";
import { userIdFilter } from "./helpers.js";

export const findUserById = (id) => col("user").findOne(userIdFilter(id));
