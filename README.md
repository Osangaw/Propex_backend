# Propex.ng — Backend API

RESTful API powering **Propex.ng**, built with Node.js, Express, and MongoDB.

## Features
- **Authentication & Authorization:** JWT authentication, password hashing with `bcryptjs`, ownership verification, and password reset flow.
- **Property CRUD:** Create, read, update, and delete property listings with schema validation.
- **Media Management:** Multi-image uploads handled with Multer and Cloudinary.
- **Bookmarks:** User-specific saved property endpoints.

## Tech Stack
- **Runtime & Framework:** Node.js, Express.js
- **Database:** MongoDB, Mongoose
- **Media Storage:** Cloudinary, Multer
- **Deployment:** Render

## Environment Variables
Create a `.env` file in the root directory with:
```env
PORT=9000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLIENT_URL=http://localhost:3000
