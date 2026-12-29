# Deployment Guide — Docker & Render

## 1. Local Docker Run
```bash
docker build -t mern-campus-sms .
docker run -p 5000:5000 -e MONGO_URI="YOUR_MONGODB_URI" mern-campus-sms
```

## 2. MongoDB Atlas Setup (Free M0 Cluster)
1. Go to https://www.mongodb.com/atlas and create a free **M0** cluster.
2. Under **Database Access**, create a database user with read/write privileges.
3. Under **Network Access**, add `0.0.0.0/0` so Render can connect.
4. Click **Connect → Drivers** and copy your connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/studentDB?retryWrites=true&w=majority
   ```

## 3. Deploy on Render
1. Sign in at https://render.com using GitHub.
2. Select **New → Blueprint** and choose your repository (`-CSE-23---FSD-Project-link-using-mern`).
3. Render automatically reads `render.yaml` and builds the multi-stage `Dockerfile`.
4. Provide environment variables:
   - `MONGO_URI` — your MongoDB Atlas URI
   - `AUTH_SECRET` — optional random string for signing auth tokens
5. Click **Apply**. Once deployed, verify:
   - `https://<your-app>.onrender.com/api/health` returns `"db": "connected"`
   - Open `https://<your-app>.onrender.com` to use the portal

## 4. Seed Demo Data (Optional)
Run from your local machine against your Atlas URI to populate realistic students, courses, faculty, attendance, grades, fees, and announcements:
```bash
MONGO_URI="YOUR_ATLAS_URI" npm --prefix backend run seed
```
Demo Admin Login: `admin@campus.edu` / `Admin@123`
