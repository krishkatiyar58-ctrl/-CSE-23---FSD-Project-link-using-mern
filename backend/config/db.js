const mongoose = require("mongoose");

let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    return false;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
      })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        return true;
      })
      .catch((error) => {
        console.error("MongoDB connection error:", error.message);
        connectionPromise = null;
        return false;
      });
  }

  return connectionPromise;
};

module.exports = connectDB;
