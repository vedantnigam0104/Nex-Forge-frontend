Overview
Nex Forge is a full-stack AI-powered application designed
to support developers throughout their day-to-day workflow. It provides
a conversational interface where users can ask programming questions,
understand unfamiliar concepts, debug code, review implementation
approaches, and work with uploaded PDF documents.
Instead of being limited to a generic chatbot experience, the
application offers configurable assistant modes and response
preferences. Users can tailor responses according to their programming
language, experience level, and preferred explanation style.
The project brings together a modern React frontend, a Spring Boot
backend, persistent data services, authentication, and an Ollama-powered
local LLM workflow.
Key Features
AI-powered developer assistance
Ask programming questions and discuss technical concepts.
Get help understanding code and debugging errors.
Switch between purpose-built assistant modes:
General Developer --- programming, architecture, databases,
APIs, and best practices.
Java Tutor --- Java, Spring Boot, JPA, DSA, and interview
preparation.
Code Reviewer --- review code for bugs, performance
concerns, and security issues.
Debugging Assistant --- investigate errors and stack traces.
Personalized responses
Select a preferred programming language.
Set an experience level: Beginner, Intermediate, or Advanced.
Choose a response style: Concise, Detailed, Step-by-step, or
Code-first.
Configure a default assistant mode for new conversations.
Conversation management
Maintain separate conversations.
Revisit saved conversations.
Continue conversations with their available history.
Control conversation memory and clear chat context.
Keep conversation context isolated rather than mixing unrelated
chats.
PDF document support
Upload PDF documents to the application.
Associate uploaded documents with a conversation.
Use document context for questions through the application's
retrieval workflow.
Inspect extracted document text and chunks through the document
interface.
Authentication and user experience
Firebase-based Google sign-in integration.
Authentication-aware application routes.
Responsive chat interface with Markdown rendering.
Dark-themed interface, settings, and personalization controls.
Keyboard shortcuts, command palette, notifications, and
network/backend status indicators.
Technology Stack
Layer                               Technologies
Frontend                            React 18, TypeScript, Vite
Styling                             Tailwind CSS, PostCSS
UI and animation                    Lucide React, Framer Motion
Client-side state                   Zustand
Routing                             React Router
Authentication                      Firebase Authentication
Backend                             Java, Spring Boot
Database                            PostgreSQL
AI inference                        Ollama with a locally hosted
language model
Document workflow                   PDF text extraction and
retrieval-augmented generation
(RAG)
Deployment Render (backend deployment)
Architecture
The application follows a client-server architecture. The frontend
communicates with the backend through REST API endpoints. The backend is
responsible for application logic, authentication integration, data
access, and AI/document workflows.
flowchart TD
    U[User] --> FE[React + TypeScript Frontend]
    FE --> AUTH[Firebase Authentication]
    FE --> API[Spring Boot REST API]
    API --> DB[(PostgreSQL)]
    API --> AI[Ollama LLM]
    API --> DOC[PDF Processing / Retrieval]
    DOC --> API
    API --> FE
    FE --> U
User

React + TypeScript Frontend

Firebase Authentication

Spring Boot REST API

PostgreSQL

Ollama LLM

PDF Processing / Retrieval

​
Request lifecycle
A user signs in and opens a conversation.
The frontend sends the message along with conversation context and
selected assistant preferences.
The Spring Boot backend processes the request.
When applicable, document context is retrieved for the conversation.
The backend communicates with the configured Ollama model to
generate a response.
The response is returned to the frontend and rendered in the chat
interface.
Note: The diagram describes the high-level application flow. Exact
model, embedding, vector-storage, and persistence implementations
should be documented alongside the backend configuration if they
differ from this overview.
Project Structure
The repository contains the frontend and backend application code. The
frontend source is organized by responsibility:
Vedant-AI-Assistant/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   ├── chat/
│   │   │   ├── layout/
│   │   │   ├── settings/
│   │   │   └── ui/
│   │   ├── config/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── store/
│   │   └── types/
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
│
└── backend/
    └── Spring Boot application
​
The frontend separates UI components, pages, API services, shared types,
hooks, and Zustand stores to keep responsibilities organized.
Getting Started
Prerequisites
Install the following before running the application:
Node.js (LTS recommended) and npm
Java version compatible with the backend build configuration
PostgreSQL
Ollama, if running model inference locally
Firebase project configured for the authentication methods used by
the application
1. Clone the repository
git clone <https://github.com/vedantnigam0104/Vedant-AI-Assistant.git>
cd Vedant-AI-Assistant
​
2. Configure the frontend
cd frontend
npm install
​
Create a .env file using the example:
cp .env.example .env
​
Configure the frontend environment variables:
# Backend target used by the Vite development proxy
VITE_PROXY_TARGET=http://localhost:8081

# Optional: set this to call the backend directly.
# Leave empty to use the same-origin /api path.
VITE_API_BASE_URL=

# Firebase Web App configuration
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
​
Use your own Firebase Web App configuration. Enable Google sign-in in
Firebase Authentication and configure the authorized domains for the
frontend.
Start the frontend development server:
npm run dev
​
3. Configure the backend
Open the backend project in your IDE and configure its application
properties/environment variables.
At minimum, provide the values required by your backend configuration:
PostgreSQL JDBC URL
Database username and password
Ollama base URL and model name
Firebase Admin SDK credentials/configuration
CORS allowed frontend origins
Do not commit database passwords, Firebase service-account JSON files,
API keys, or other secrets. Use environment variables or your deployment
platform's secret-management settings.
For local PostgreSQL, a JDBC URL generally follows this format:
spring.datasource.url=jdbc:postgresql://localhost:5432/your_database
spring.datasource.username=your_database_user
spring.datasource.password=your_database_password
​
The property names for Ollama, Firebase Admin, and CORS must match the
backend's actual configuration.
Run the Spring Boot application using the project build tool or your
IDE. The frontend's development proxy is configured to forward /api
requests to the backend on port 8081 by default.
4. Run Ollama locally
Install Ollama and download a model supported by your backend
configuration.
ollama pull <your-model-name>
ollama serve
​
Make sure the backend can reach the Ollama service. The model name and
Ollama URL must match the backend configuration.
5. Build and validate the frontend
npm run typecheck
npm run lint
npm run build
​
To preview the production build locally:
npm run preview
​
Frontend Scripts
Run these commands from the frontend/ directory.
Command                             Description
npm run dev                       Starts the Vite development server
npm run build                     Creates the production frontend
build
npm run preview                   Previews the production build
npm run lint                      Runs ESLint
npm run typecheck Runs the TypeScript compiler
without emitting files
API Integration
The frontend communicates with the backend using REST endpoints. The
frontend service layer currently includes the following API operations:
Method     Endpoint                       Purpose
POST     /api/chat                    Submit a chat message
DELETE   /api/chat/{chatId}           Clear conversation memory
POST     /api/auth/register           Register a user
POST     /api/auth/login              Authenticate with email/password
POST     /api/auth/google             Authenticate using a Firebase ID token
POST     /api/auth/refresh            Refresh an authentication token
POST     /api/auth/logout             Revoke a refresh token
POST     /api/documents/upload        Upload a PDF document
GET      /api/documents/{id}/chunks   Retrieve document chunks
The frontend also includes health-check and backend connectivity
services. Refer to the backend controllers for the authoritative API
contract and request/response schemas.
Deployment
The backend has been configured for deployment on Render:
Backend URL: https://vedant-ai-assistant-backend.onrender.com
Configure the production database connection using the hosting
provider's environment variables.
Configure CORS to allow requests from the deployed frontend origin.
Provide Firebase Admin credentials securely through the deployment
environment.
Ensure the backend can reach the configured LLM service.
Important: Hosting the Spring Boot API does not automatically host
Ollama. If the model runs on a local computer, a cloud-hosted backend
cannot access it through localhost. For a live deployment, the LLM
must run on infrastructure reachable by the backend, or the backend must
use an accessible inference provider.
Engineering Highlights
This project demonstrates practical full-stack engineering across
several areas:
Separation of concerns: API calls, state management, UI
components, and page-level logic are separated into dedicated
modules.
Typed frontend development: TypeScript interfaces define chat
requests, responses, and application data.
State management: Zustand stores manage authentication,
conversations, documents, settings, and UI state.
API reliability: The frontend uses shared API utilities, request
timeouts, abort handling, and user-facing error messages.
Authentication integration: Firebase authentication is
integrated with backend authentication endpoints.
Configurable AI interactions: Assistant role, language,
experience level, response style, and memory preferences are
included in chat requests.
Document-aware workflows: PDF upload and document chunk
retrieval are integrated into the chat experience.
Security Notes
Never commit .env files or production credentials.
Keep Firebase Admin service-account credentials on the backend only.
Validate authentication tokens on the backend; frontend
authentication state alone is not authorization.
Restrict CORS to trusted frontend origins.
Validate uploaded files, file sizes, and document ownership on the
backend.
Keep database credentials and model-service configuration outside
source control.
Roadmap
Potential areas for continued development:
Add automated backend and frontend test coverage.
Improve observability with structured logs and request tracing.
Add persistent document storage and more robust document lifecycle
management.
Improve retrieval quality and evaluate responses against a curated
test dataset.
Add streaming responses for a more responsive chat experience.
Add deployment health checks and production monitoring.
Author
Vedant Nigam
GitHub: @vedantnigam0104
If you find this project interesting, consider exploring the source code
and sharing feedback through GitHub Issues.
