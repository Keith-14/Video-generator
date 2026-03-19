# AI Video Generator

A robust, full-stack web application that transforms text prompts into cinematic video descriptions and generates videos using a scalable background processing architecture.

[SCREENSHOT - APP OVERVIEW]

## ✨ Features
- 🎬 **Text-to-Video Generation**: User submits a simple text prompt describing a video idea.
- 🤖 **AI Prompt Enhancement**: Leverages Google Gemini API to seamlessly enhance prompts into detailed, cinematic descriptions.
- 🎥 **Mock Video Generation**: Simulates the video generation phase by efficiently downloading a sample video into memory.
- ☁️ **Cloud Storage**: Automatically uploads generated videos reliably to AWS S3.
- 💾 **Persistent Database**: Stores original prompts, enhanced prompts, S3 URLs, and statuses in a PostgreSQL database (Neon).
- 🔄 **Real-time Status Polling**: Auto-polls every 3 seconds to keep the frontend updated with processing statuses.
- ⏳ **Step-by-step Loading**: Dynamic loading states and progress bars reflecting real-time generation steps.
- 🛡️ **Predictable Retries**: Resilient architecture utilizing exponential backoff for unpredictable operations like S3 uploads and Gemini AI calls.
- ⚡ **Background Processing Queue**: Asynchronous video generation queue thoughtfully engineered with BullMQ and Redis.
- 🐳 **Docker Integration**: Complete Docker setup containing the full stack perfectly ready to deploy.

[SCREENSHOT - VIDEO GENERATION FLOW]

## 🛠️ Tech Stack
| Category | Technology |
|----------|------------|
| **Frontend** | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| **Backend** | Next.js API Routes |
| **AI** | Google Gemini API (Prompt Enhancement) |
| **Storage** | AWS S3 |
| **Database** | PostgreSQL (Neon) |
| **Queue** | BullMQ + Redis (Bonus) |

## 📐 Architecture / Flow Diagram
Here is a step-by-step breakdown of the system architecture:
1. **Request Initiation**: The user submits a video generation query via the Next.js frontend.
2. **Task Enqueueing**: The `POST /api/generate-video` endpoint receives the request, inserts a `pending` status record into PostgreSQL, and immediately delegates the processing to a BullMQ task queue backed by Redis.
3. **AI Enhancement**: A background worker picks up the job, invokes the Google Gemini API to elevate the simple text prompt into a rich, cinematic description, and shifts the DB status to `processing`.
4. **Mock Processing**: The application generates the video representation (mocked via downloading a remote video sample directly to an in-memory stream).
5. **Secure Cloud Upload**: Employing exponential backoff for fault tolerance, the worker securely uploads the generated video artifact to an AWS S3 bucket.
6. **Task Completion**: Upon successful upload, the DB record is updated to `completed` alongside the final S3 URL.
7. **Frontend Sync**: Concurrently, the Next.js frontend continuously polls the `GET /api/videos/:id/status` API every 3s to gracefully progress the UI loading state until the final video is presented.

[SCREENSHOT - DATABASE]

## 🚀 Getting Started

### Prerequisites
- Node.js (18.x or later recommended)
- npm, yarn, or pnpm
- Valid PostgreSQL Database instance (e.g., Neon)
- AWS Account (for S3 bucket and IAM keys)
- Google Cloud API Key (for Gemini)
- Local Redis Server (if running without Docker)

### Installation
1. Clone the repository and navigate into the project directory:
   ```bash
   git clone <repository-url>
   cd ai-video-app
   ```
2. Install necessary dependencies:
   ```bash
   npm install
   ```
3. Set up the required environment variables (see below).
4. Run Prisma/Drizzle standard migrations depending on your ORM to bootstrap the `videos` table.

### Environment Variables
Create a `.env` (or `.env.local`) file in the root directory and configure all 6 strict environment variables needed:

| Variable | Description | Where to Get It |
|----------|-------------|-----------------|
| `DATABASE_URL` | Connection string for PostgreSQL | Create a DB project on [Neon](https://neon.tech/) and copy the URI. |
| `GEMINI_API_KEY` | API key for Gemini models | Generate from [Google AI Studio](https://aistudio.google.com/). |
| `AWS_ACCESS_KEY_ID` | IAM access key for AWS S3 | Create an IAM User with AmazonS3FullAccess in the AWS Console. |
| `AWS_SECRET_ACCESS_KEY` | IAM secret key for AWS S3 | Exported when setting up your AWS IAM User. |
| `AWS_REGION` | AWS region where the bucket resides | Look for your bucket's region name (e.g., `us-east-1`) in AWS. |
| `AWS_S3_BUCKET_NAME` | Desired AWS S3 Bucket Name | Create a standard bucket via the AWS S3 Management Console. |

### Running Locally
To spin up the local development Next.js server, run:
```bash
npm run dev
```
Open your browser and navigate to [http://localhost:3000](http://localhost:3000).

## 📖 API Documentation

### 1. `POST /api/generate-video`
Initiates a new background video generation task.
**Request:**
```json
{
  "prompt": "A futuristic city with flying cars at sunset"
}
```
**Response (202 Accepted):**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "status": "pending",
  "message": "Video generation successfully queued."
}
```

### 2. `GET /api/videos`
Fetches a list of all currently tracked video requests.
**Response (200 OK):**
```json
{
  "videos": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "originalPrompt": "A futuristic city with flying cars at sunset",
      "enhancedPrompt": "Cinematic 8k establishing shot of a neon futuristic city...",
      "s3Url": "https://your-bucket.s3.amazonaws.com/123e4567.mp4",
      "status": "completed",
      "createdAt": "2023-11-20T10:00:00.000Z"
    }
  ]
}
```

### 3. `GET /api/videos/:id`
Retrieves comprehensive details for a specific video instance by its ID.
**Response (200 OK):**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "originalPrompt": "A futuristic city with flying cars at sunset",
  "enhancedPrompt": "Cinematic 8k establishing shot of a neon futuristic city...",
  "s3Url": "https://your-bucket.s3.amazonaws.com/123e4567.mp4",
  "status": "completed",
  "createdAt": "2023-11-20T10:00:00.000Z"
}
```

### 4. `GET /api/videos/:id/status`
Returns a lightweight progress and status snapshot used heavily by frontend polling.
**Response (200 OK):**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "status": "processing",
  "progress": 45
}
```

[SCREENSHOT - API RESPONSE]

## 🐳 Docker Setup
To containerize the infrastructure (both Next.js & Redis) cleanly, utilize Docker.
1. Populate your `.env` appropriately.
2. Build the images and spin up the containers quietly:
   ```bash
   docker-compose up -d --build
   ```
3. The platform is now fully orchestrated and available at `http://localhost:3000`.

## 🌟 Bonus Features
- **BullMQ + Redis Task Queue**: Decoupled blocking generation limits from API request/response paths. This guarantees the frontend is inherently snappy and server timeouts are avoided entirely, all while tracking heavy AI and File I/O payloads behind the scenes.
- **Robust Outbound Retries**: The S3 uploading suite and Gemini API invocation are rigorously wrapped under a smart exponential backoff framework. This efficiently combats external 503 network hiccups or rate limits by spacing out retries reliably.

## 🚧 Known Limitations / Future Improvements
- **True AI Video Generation Hook**: The actual video generation is mocked to avoid prohibitively expensive external limits. This leaves an easy plug-and-play surface for real APIs (like Runway or Sora) in the future.
- **Replacing Polling with WebSockets**: To minimize backend request overhead, polling every 3 seconds could elegantly be swapped with instantaneous Server-Sent Events (SSE) or WebSockets.
- **User Authentication Layers**: The platform will vastly benefit from auth-gating utilizing standards like NextAuth.js or Clerk to save user-specific galleries.

## 📄 License
This project is securely provided under the MIT License - open for use, contribution, and modifications.
