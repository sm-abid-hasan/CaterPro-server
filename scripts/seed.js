// Usage: npm run seed
// Adds the default categories. If a catering manager exists, it also adds sample packages.
import "dotenv/config";
import { MongoClient, ObjectId } from "mongodb";

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=70`;

const categories = [
  { name: "Wedding Catering", description: "Grand feasts for the biggest day of your life.", image: img("photo-1519167758481-83f550bb49b3") },
  { name: "Corporate Catering", description: "Reliable lunches and buffets for meetings and conferences.", image: img("photo-1555244162-803834f70033") },
  { name: "Birthday Party Catering", description: "Fun menus for birthdays of every age.", image: img("photo-1530062845289-9109b2c9c868") },
  { name: "Outdoor Event Catering", description: "Barbecues, picnics and open-air celebrations.", image: img("photo-1555939594-58d7cb561ad1") },
  { name: "Family Gathering Catering", description: "Home-style dishes for reunions and get-togethers.", image: img("photo-1414235077428-338989a2e8c0") },
];

const item = (name, category, description = "") => ({ id: new ObjectId().toString(), name, category, description, image: "" });

const samples = [
  { cat: "Wedding Catering", name: "Royal Wedding Feast", price: 1200, min: 100, image: img("photo-1519167758481-83f550bb49b3"),
    description: "A traditional Bengali wedding feast with rich rice dishes, roast, curries and sweets served by trained staff.",
    menu: [item("Kacchi Biryani", "Main Course", "Aromatic mutton biryani"), item("Chicken Roast", "Main Course"), item("Beef Rezala", "Main Course"), item("Mixed Salad", "Salad"), item("Borhani", "Beverage"), item("Firni", "Dessert"), item("Jilapi", "Dessert")] },
  { cat: "Wedding Catering", name: "Elegant Reception Dinner", price: 950, min: 80, image: img("photo-1414235077428-338989a2e8c0"),
    description: "A refined sit-down dinner for wedding receptions with starters, two mains and dessert.",
    menu: [item("Chicken Soup", "Appetizer"), item("Polao", "Main Course"), item("Mutton Curry", "Main Course"), item("Green Salad", "Salad"), item("Soft Drinks", "Beverage"), item("Caramel Pudding", "Dessert")] },
  { cat: "Corporate Catering", name: "Executive Lunch Box", price: 450, min: 30, image: img("photo-1555244162-803834f70033"),
    description: "Neatly packed lunch boxes for meetings and trainings, delivered on time with disposable cutlery.",
    menu: [item("Chicken Curry", "Main Course"), item("Steamed Rice", "Main Course"), item("Vegetable Bhaji", "Side Dish"), item("Salad Cup", "Salad"), item("Mineral Water", "Beverage")] },
  { cat: "Corporate Catering", name: "Conference Buffet", price: 650, min: 50, image: img("photo-1504674900247-0877df9cc836"),
    description: "A full buffet with live counters for conferences and company events.",
    menu: [item("Fried Rice", "Main Course"), item("Beef Bhuna", "Main Course"), item("Chicken Roast", "Main Course"), item("Coleslaw", "Salad"), item("Fruit Platter", "Dessert"), item("Tea and Coffee", "Beverage")] },
  { cat: "Birthday Party Catering", name: "Birthday Bash Combo", price: 480, min: 25, image: img("photo-1530062845289-9109b2c9c868"),
    description: "Kid-friendly and adult-friendly menu with party snacks, mains and a dessert table.",
    menu: [item("Chicken Nuggets", "Snack"), item("Mini Burgers", "Snack"), item("Chicken Fried Rice", "Main Course"), item("Chocolate Pudding", "Dessert"), item("Fruit Punch", "Beverage")] },
  { cat: "Outdoor Event Catering", name: "Garden BBQ Night", price: 800, min: 40, image: img("photo-1555939594-58d7cb561ad1"),
    description: "Live grill station with barbecue favourites for garden parties and picnics.",
    menu: [item("Chicken Tikka", "Appetizer"), item("Beef Seekh Kebab", "Main Course"), item("Grilled Fish", "Main Course"), item("Naan", "Side Dish"), item("Lemonade", "Beverage")] },
  { cat: "Family Gathering Catering", name: "Home Style Family Feast", price: 520, min: 20, image: img("photo-1414235077428-338989a2e8c0"),
    description: "Comforting home-cooked dishes for reunions, aqiqah and family dinners.",
    menu: [item("Khichuri", "Main Course"), item("Beef Curry", "Main Course"), item("Fried Hilsa", "Main Course"), item("Dal", "Side Dish"), item("Payesh", "Dessert")] },
];

const client = new MongoClient(process.env.MONGODB_URI);
try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "caterpro");

  const catMap = new Map();
  for (const c of categories) {
    const existing = await db.collection("categories").findOne({ name: c.name });
    if (existing) catMap.set(c.name, existing);
    else {
      const doc = { ...c, createdAt: new Date(), updatedAt: new Date() };
      const r = await db.collection("categories").insertOne(doc);
      catMap.set(c.name, { ...doc, _id: r.insertedId });
      console.log("Added category:", c.name);
    }
  }

  const manager = await db.collection("user").findOne({ role: "manager" });
  if (!manager) {
    console.log("No catering manager found, so sample packages were skipped.");
    console.log("Register a user, make them a manager from the admin dashboard, then run  npm run seed  again.");
  } else {
    const managerId = manager._id.toString();
    const profile = await db.collection("businessProfiles").findOne({ userId: managerId });
    for (const s of samples) {
      if (await db.collection("packages").findOne({ name: s.name })) continue;
      const cat = catMap.get(s.cat);
      await db.collection("packages").insertOne({
        name: s.name, description: s.description, shortDescription: s.description.slice(0, 120) + "...",
        categoryId: cat._id, category: cat.name, image: s.image, gallery: [], pricePerPerson: s.price, minGuests: s.min,
        menuItems: s.menu, additionalInfo: "Service staff, serving dishes and setup are included. Delivery within the city.",
        isAvailable: true, visibility: "visible", managerActive: true, isDeleted: false,
        managerId, managerName: manager.name, businessName: profile?.businessName || manager.name,
        createdAt: new Date(), updatedAt: new Date(),
      });
      console.log("Added package:", s.name);
    }
  }
  console.log("Seeding finished.");
} finally {
  await client.close();
}
