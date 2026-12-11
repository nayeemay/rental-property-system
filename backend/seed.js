require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Property = require("./models/Property");

const sampleProperties = [
  {
    title: "Sunlit 2 BHK Apartment near 100 Feet Road",
    city: "Bengaluru",
    address: "12th Main Road, Indiranagar, Bengaluru",
    rentAmount: 28000,
    depositAmount: 85000,
    bedrooms: 2,
    propertyType: "Apartment",
    imageUrl:
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80",
    amenities: ["Lift", "Power Backup", "Covered Parking", "High-Speed Wi-Fi"],
    description:
      "Bright corner apartment steps away from cafes, metro connectivity, and quiet tree-lined streets in Indiranagar.",
    status: "Available",
  },
  {
    title: "Modern Studio Loft in Koramangala 4th Block",
    city: "Bengaluru",
    address: "4th Block, Koramangala, Bengaluru",
    rentAmount: 19500,
    depositAmount: 50000,
    bedrooms: 1,
    propertyType: "Studio",
    imageUrl:
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80",
    amenities: ["AC", "Smart TV", "Washing Machine", "24x7 Security"],
    description:
      "Move-in-ready studio ideal for young professionals working near Koramangala's tech hubs and dining spots.",
    status: "Available",
  },
  {
    title: "Spacious 3 BHK Family Flat near ITPL",
    city: "Bengaluru",
    address: "ITPL Main Road, Whitefield, Bengaluru",
    rentAmount: 36000,
    depositAmount: 120000,
    bedrooms: 3,
    propertyType: "Apartment",
    imageUrl:
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80",
    amenities: ["Clubhouse", "Swimming Pool", "Gym", "24x7 Security", "Parking"],
    description:
      "Gated community residence with wide balconies, landscaped gardens, and quick access to Whitefield tech parks.",
    status: "Available",
  },
  {
    title: "Cozy 2 BHK Home in HSR Sector 2",
    city: "Bengaluru",
    address: "27th Main, Sector 2, HSR Layout, Bengaluru",
    rentAmount: 24000,
    depositAmount: 70000,
    bedrooms: 2,
    propertyType: "Apartment",
    imageUrl:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80",
    amenities: ["Balcony", "Power Backup", "Water Purifier", "Parking"],
    description:
      "Calm residential layout close to parks, grocery stores, and smooth commutes toward Sarjapur Road and Bellandur.",
    status: "Available",
  },
  {
    title: "Garden Villa Suite in JP Nagar Phase 6",
    city: "Bengaluru",
    address: "15th Cross, JP Nagar Phase 6, Bengaluru",
    rentAmount: 32000,
    depositAmount: 100000,
    bedrooms: 2,
    propertyType: "Villa",
    imageUrl:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80",
    amenities: ["Private Patio", "Covered Parking", "Solar Backup", "Pet Friendly"],
    description:
      "Villa residence with warm wood finishes, private seating space, and easy access to the Green Line metro.",
    status: "Available",
  },
  {
    title: "Skyline 2 BHK near Manyata Tech Park",
    city: "Bengaluru",
    address: "Outer Ring Road, Hebbal, Bengaluru",
    rentAmount: 26500,
    depositAmount: 80000,
    bedrooms: 2,
    propertyType: "Apartment",
    imageUrl:
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1000&q=80",
    amenities: ["Gym", "Lift", "Intercom", "24x7 Security", "Parking"],
    description:
      "Well-ventilated apartment offering quick airport road and Hebbal flyover access with modern fixtures.",
    status: "Available",
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    let owner = await User.findOne({ role: "owner" });

    if (!owner) {
      const hashedPassword = await bcrypt.hash("123456", 10);
      owner = await User.create({
        name: "Rohan Kulkarni",
        email: "owner@rentease.com",
        password: hashedPassword,
        role: "owner",
        phone: "9845011223",
      });
    }

    await Property.deleteMany({});
    const docs = sampleProperties.map((item) => ({
      ...item,
      ownerId: owner._id,
    }));

    await Property.insertMany(docs);
    console.log(`Seeded ${docs.length} Bengaluru properties successfully!`);
    process.exit(0);
  } catch (err) {
    console.error("Seed error:", err.message);
    process.exit(1);
  }
}

seed();