import ApiError from "../utils/ApiError.js";
import { isUrl, str } from "../utils/helpers.js";

export function validateCategory(body) {
  const errors = [];
  const name = str(body.name, 60);
  const description = str(body.description, 300);
  const image = str(body.image, 1000);

  if (name.length < 2) errors.push("Category name must be at least 2 characters.");
  if (description.length < 5) errors.push("Description must be at least 5 characters.");
  if (image && !isUrl(image)) errors.push("Category image must be a valid URL.");

  if (errors.length) throw new ApiError(400, errors[0], errors);
  return { name, description, image };
}
