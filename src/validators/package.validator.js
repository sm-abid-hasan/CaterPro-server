import { col } from "../config/db.js";
import ApiError from "../utils/ApiError.js";
import { isUrl, str, toObjectId } from "../utils/helpers.js";
import { ObjectId } from "mongodb";

export const MENU_CATEGORIES = [
  "Appetizer",
  "Main Course",
  "Side Dish",
  "Salad",
  "Dessert",
  "Beverage",
  "Snack",
];

export async function validatePackageInput(body) {
  const errors = [];

  const name = str(body.name, 100);
  const description = str(body.description, 3000);
  const additionalInfo = str(body.additionalInfo, 2000);
  const image = str(body.image, 1000);
  const pricePerPerson = Number(body.pricePerPerson);
  const minGuests = Number(body.minGuests);
  const isAvailable = body.isAvailable !== false;

  if (name.length < 3) errors.push("Package name must be at least 3 characters.");
  if (description.length < 20) errors.push("Description must be at least 20 characters.");
  if (!isUrl(image)) errors.push("A valid package image URL is required.");
  if (!Number.isFinite(pricePerPerson) || pricePerPerson < 1 || pricePerPerson > 1000000) {
    errors.push("Price per person must be a number greater than 0.");
  }
  if (!Number.isInteger(minGuests) || minGuests < 1 || minGuests > 10000) {
    errors.push("Minimum guests must be a whole number of at least 1.");
  }

  // Short description: use the one provided or build it from the description.
  const shortDescription =
    str(body.shortDescription, 160) || description.slice(0, 140).trim() + (description.length > 140 ? "..." : "");

  // Extra gallery images (optional, max 3)
  const gallery = (Array.isArray(body.gallery) ? body.gallery : [])
    .map((url) => str(url, 1000))
    .filter(Boolean)
    .slice(0, 3);
  if (gallery.some((url) => !isUrl(url))) errors.push("Gallery images must be valid URLs.");

  // Category must exist
  let category = null;
  if (typeof body.categoryId !== "string" || !ObjectId.isValid(body.categoryId)) {
    errors.push("Please choose a catering category.");
  } else {
    category = await col("categories").findOne({ _id: toObjectId(body.categoryId) });
    if (!category) errors.push("The selected category does not exist.");
  }

  // Menu items
  const rawItems = Array.isArray(body.menuItems) ? body.menuItems : [];
  if (rawItems.length < 1) errors.push("Add at least one menu item.");
  if (rawItems.length > 60) errors.push("A package can have at most 60 menu items.");

  const menuItems = rawItems.map((item, index) => {
    const itemName = str(item?.name, 80);
    const itemCategory = str(item?.category, 40);
    const itemImage = str(item?.image, 1000);
    if (itemName.length < 2) errors.push(`Menu item ${index + 1}: name is required.`);
    if (!MENU_CATEGORIES.includes(itemCategory)) errors.push(`Menu item ${index + 1}: choose a valid food category.`);
    if (itemImage && !isUrl(itemImage)) errors.push(`Menu item ${index + 1}: image must be a valid URL.`);
    return {
      id: str(item?.id, 40) || new ObjectId().toString(),
      name: itemName,
      description: str(item?.description, 200),
      category: itemCategory,
      image: itemImage,
    };
  });

  if (errors.length) throw new ApiError(400, errors[0], errors);

  return {
    name,
    description,
    shortDescription,
    categoryId: category._id,
    category: category.name,
    image,
    gallery,
    pricePerPerson,
    minGuests,
    menuItems,
    additionalInfo,
    isAvailable,
  };
}
