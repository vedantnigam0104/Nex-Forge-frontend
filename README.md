# 🤖 NEX FORGE

<p align="center">
  **An AI-powered developer assistant designed to simplify coding, debugging, learning, and technical problem-solving.**
</p>

<p align="center">
  Built with React, TypeScript, Java, Spring Boot, PostgreSQL, Firebase, and Ollama.
</p>

---

## 📌 Overview

**NEX FORGE** is a full-stack AI-powered application that helps developers improve their productivity through intelligent conversations, code assistance, debugging support, and document-based interactions.

The application provides a personalized AI experience where users can ask programming questions, understand complex concepts, debug errors, review code, and interact with uploaded PDF documents.

Unlike a generic chatbot, the platform supports configurable assistant modes, programming languages, experience levels, response styles, and conversation memory to deliver more relevant and contextual responses.

The project combines a modern React frontend, a Spring Boot backend, PostgreSQL for data persistence, Firebase Authentication, and Ollama for AI-powered inference.

## ✨ Key Features

### 🧠 AI-Powered Developer Assistance
- Ask programming-related questions and get contextual explanations.
- Debug code and understand runtime or compilation errors.
- Explore data structures, algorithms, and software engineering concepts.
- Get assistance with Java, Spring Boot, databases, APIs, and more.
- Interact with specialized AI assistant modes.

### 🎯 Personalized AI Experience
- Select preferred programming language.
- Configure experience levels:
  - Beginner
  - Intermediate
  - Advanced
- Customize response styles:
  - Concise
  - Detailed
  - Step-by-step
  - Code-first
- Configure assistant preferences for personalized responses.

### 💬 Conversation Management
- Create and manage multiple conversations.
- Maintain conversation history.
- Continue previous discussions.
- Control conversation memory.
- Keep separate conversation contexts.

### 📄 PDF Document Support
- Upload PDF documents.
- Associate documents with conversations.
- Extract and process document content.
- Retrieve relevant document chunks for context-aware interactions.

### 🔐 Authentication
- Google Sign-In using Firebase Authentication.
- Backend authentication integration.
- Authentication-aware application routes.
- Secure handling of authentication credentials.

### 🎨 Modern User Interface
- Responsive and modern chat interface.
- Dark-themed user experience.
- Markdown-based AI response rendering.
- Interactive settings and personalization.
- Command palette and keyboard shortcuts.
- Notifications and backend connectivity indicators.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS, PostCSS |
| State Management | Zustand |
| Routing | React Router |
| UI Components | Lucide React |
| Animations | Framer Motion |
| Backend | Java, Spring Boot |
| Database | PostgreSQL |
| Authentication | Firebase Authentication |
| AI Integration | Ollama |
| Document Processing | PDF Extraction and Retrieval |
| Deployment | Render |

---

## 🏗️ System Architecture

The application follows a client-server architecture where the React frontend communicates with the Spring Boot backend through REST APIs.

The backend handles authentication integration, business logic, database operations, AI interactions, and document-related workflows.

```mermaid
flowchart TD
    A[User] --> B[React + TypeScript Frontend]

    B --> C[Firebase Authentication]
    B --> D[Spring Boot REST API]

    D --> E[(PostgreSQL Database)]
    D --> F[Ollama LLM]
    D --> G[PDF Processing / Retrieval]

    G --> D
    F --> D
    E --> D

    D --> B
    B --> A
```

### Application Workflow

1. Users authenticate through the application.
2. Users create a conversation and configure their assistant preferences.
3. The frontend sends messages and relevant conversation context to the backend.
4. The backend processes the request and retrieves relevant document context when applicable.
5. The configured Ollama model generates an AI response.
6. The backend returns the response to the frontend.
7. The frontend displays the response and maintains the conversation experience.

---

## 📂 Project Structure

```text
Vedant-AI-Assistant/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   ├── chat/
│   │   │   ├── layout/
│   │   │   ├── settings/
│   │   │   └── ui/
│   │   │
│   │   ├── config/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── store/
│   │   └── types/
│   │
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
│
└── backend/
    └── Spring Boot Application
```

---

## 🚀 Getti<img width="1920" height="1080" alt="Screenshot (271)" src="https://github.com/user-attachments/assets/083f9a24-66e3-437b-9fa3-83b27cd57731" />
<img width="1920" height="1080" alt="Screenshot (270)" src="https://github.com/user-attachments/assets/9ee888b4-8606-4f73-81e4-c38896f93b80" />
<img width="1920" height="1080" alt="Screenshot (269)" src="https://github.com/user-attachments/assets/4d9e668d-c117-45dd-9c95-10b3fbab1fd2" />
<img width="1920" height="1080" alt="Screenshot (268)" src="https://github.com/user-attachments/assets/214f469b-9128-4712-bea9-60413b97a1b8" />
<img width="1920" height="1080" alt="Screenshot (267)" src="https://github.com/user-attachments/assets/11b9709c-56c4-4d05-9fd4-05daef141c04" />
ng Started

Follow these instructions to run the application locally.

### Prerequisites

Make sure you have installed:

- Node.js and npm
- Java (compatible with the backend configuration)
- PostgreSQL
- Ollama
- A Firebase project with Authentication enabled
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/vedantnigam0104/Vedant-AI-Assistant.git

cd Vedant-AI-Assistant
```

### 2. Frontend Setup

Navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the frontend directory:

```env
# Backend Configuration
VITE_PROXY_TARGET=http://localhost:8081

# Optional API Base URL
VITE_API_BASE_URL=

# Firebase Configuration
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
```

Configure the Firebase Web App credentials and enable Google Sign-In in the Firebase Console.

Start the development server:

```bash
npm run dev
```

### 3. Backend Setup

Navigate to the backend project and configure the application properties.

Configure the following:

- PostgreSQL database connection.
- Database username and password.
- Firebase Admin SDK credentials.
- Ollama service URL and model.
- Allowed frontend origins for CORS.

Example PostgreSQL configuration:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/your_database
spring.datasource.username=your_username
spring.datasource.password=your_password
```

Start the Spring Boot application using your IDE or the configured build tool.

**Note:** Use environment variables for sensitive credentials instead of committing passwords or service-account files to GitHub.

### 4. Ollama Setup

Install Ollama and download a supported language model:

```bash
ollama pull <your-model-name>
```

Start the Ollama service:

```bash
ollama serve
```

Ensure that the backend is configured with the correct Ollama URL and model name.

### 5. Build the Frontend

Run the following commands from the frontend directory:

```bash
npm run typecheck
npm run lint
npm run build
```

---

## 🔌 API Integration

The frontend integrates with backend REST APIs for authentication, conversations, and document management.

| HTTP Method | Endpoint | Description |
|---|---|---|
| POST | `/api/chat` | Send messages to the AI assistant |
| DELETE | `/api/chat/{chatId}` | Clear conversation memory |
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | User authentication |
| POST | `/api/auth/google` | Google authentication |
| POST | `/api/auth/refresh` | Refresh authentication token |
| POST | `/api/auth/logout` | Logout user |
| POST | `/api/documents/upload` | Upload PDF documents |
| GET | `/api/documents/{id}/chunks` | Retrieve document chunks |

Refer to the backend controllers for the authoritative API contracts and request/response structures.

---

## ☁️ Deployment

The backend is configured for deployment on Render.

**Backend URL:**  
https://vedant-ai-assistant-backend.onrender.com

Deployment configuration includes:

- Hosted backend application.
- PostgreSQL database connectivity.
- Environment-based configuration.
- Firebase authentication integration.
- CORS configuration for frontend communication.

**AI Infrastructure:** Ollama must run on infrastructure reachable by the deployed backend. Hosting the backend on Render does not automatically deploy or host the local Ollama model.

---

## 💡 Engineering Highlights

This project demonstrates practical full-stack development and integration of multiple technologies.

- **Full-Stack Development:** Built a complete application using React, TypeScript, Java, and Spring Boot.
- **REST API Integration:** Connected frontend services with backend endpoints.
- **State Management:** Used Zustand to manage application state across different modules.
- **Authentication:** Integrated Firebase Authentication with backend authentication workflows.
- **AI Integration:** Connected an LLM inference service through Ollama.
- **Context Management:** Implemented configurable conversation context and memory preferences.
- **Document Handling:** Integrated PDF uploads and document chunk retrieval.
- **Modular Architecture:** Organized frontend code into reusable components, services, hooks, stores, and types.
- **Deployment:** Configured the backend for cloud deployment.

---

## 🔒 Security Considerations

- Sensitive environment variables are excluded from version control.
- Firebase Admin credentials are maintained on the backend.
- Database credentials should be configured securely.
- Backend authentication and authorization must be validated server-side.
- CORS should allow only trusted frontend origins.
- Uploaded documents should be validated and associated with authorized users.

---

## 🗺️ Future Enhancements

- [ ] Implement streaming AI responses.
- [ ] Expand automated frontend and backend testing.
- [ ] Improve document retrieval accuracy.
- [ ] Add persistent document lifecycle management.
- [ ] Introduce production monitoring and structured logging.
- [ ] Evaluate AI response quality using a curated dataset.
- [ ] Improve deployment and model-serving infrastructure.

---

## 👨‍💻 Author

**Vedant Nigam**

- GitHub: [@vedantnigam0104](https://github.com/vedantnigam0104)

---

<p align="center">
  ⭐ If you find this project interesting, consider giving the repository a star!
</p>
