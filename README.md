# Django Real-Time Chat App

A full-stack real-time messaging application built with **Django** and **React**.

It features instant WebSocket messaging, private chat rooms, contact search, last-message sidebar previews, sender avatars, and a clean light gray/slate UI with a seamless scrolling doodle wallpaper.

## Preview

![Django Real-Time Chat App Screenshot](screenshot.png)

Save your application screenshot as `screenshot.png` in the root `django_chat_app-main/` directory.

## Features

-   **Real-Time Messaging:** Instant bi-directional message delivery powered by WebSockets (Django Channels and Uvicorn).
-   **Dynamic User Selection and Search:** Search registered contacts by username or phone number and open private rooms automatically.
-   **Last-Message Previews and Timestamps:** Sidebar rows display the latest message (with `"You: ..."` prefixes) and formatted timestamps
    alongside each contact.
-   **Sender Avatars and Message Timestamps:** Displays initial avatars on incoming and outgoing messages, with per-message timestamps.
-   **Subtle Doodle Chat Wallpaper:** Light neutral gray/slate bubbles over a low-opacity repeating doodle background (`Doodles.jpg`) that scrolls seamlessly with the conversation.
-   **Secure Authentication:** JWT-based login and registration using unique 10-digit phone numbers and passwords.
-   **Persistent History:** Chat rooms and messages are stored in SQLite and loaded whenever a conversation is opened.

## Tech Stack

### Backend

-   **Framework:** Django 6.0 and Django REST Framework (DRF)
-   **Real-Time:** Django Channels (ASGI)
-   **Server:** Uvicorn
-   **Authentication:** SimpleJWT (JSON Web Tokens)
-   **Database:** SQLite (configurable to PostgreSQL or MySQL)

### Frontend

-   **Framework:** React 19 (Vite)
-   **Styling:** Custom CSS with CSS variables (light gray/slate theme and doodle background)
-   **Communication:** Native WebSockets API and Fetch API

## Project Structure

``` text
django_chat_app-main/
├── screenshot.png
├── README.md
├── chatapp/                    # Django backend
│   ├── backend/                # Project settings, ASGI, URLs
│   ├── chat/                   # Models, consumers, views
│   └── manage.py
└── chatapp_fe/
    └── chat_fe/                # React + Vite frontend
        ├── public/
        │   └── Doodles.jpg     # Seamless chat wallpaper asset
        └── src/
            ├── components/     # Chat.jsx, Login.jsx, Signup.jsx
            ├── App.jsx
            └── App.css
```

## Prerequisites

-   Python 3.12+
-   Node.js 18+
-   npm

## Setup Instructions

### 1. Backend Setup (Django)

Open a terminal and navigate to the Django backend directory:

``` bash
cd chatapp
```

Install the Python dependencies:

``` bash
python -m pip install uvicorn Django djangorestframework channels channels_redis djangorestframework-simplejwt django-cors-headers
```

Run database migrations:

``` bash
python manage.py migrate
```

Start the ASGI server with Uvicorn (required for WebSocket support):

``` bash
python -m uvicorn backend.asgi:application --host 0.0.0.0 --port 8000 --reload
```

The backend will be available at `http://localhost:8000/`.

### 2. Frontend Setup (React)

Open a second terminal and navigate to the frontend directory:

``` bash
cd chatapp_fe/chat_fe
```

Install the frontend dependencies:

``` bash
npm install
```

Start the Vite development server:

``` bash
npm run dev
```

Open the local URL printed by Vite in your browser.

The configured URL in this project is `http://localhost:3000/`.

## How to Use

1.  **Sign Up:** Create an account using a unique 10-digit phone number, username, and password.
2.  **Login:** Sign in with your phone number and password.
3.  **Start Chatting:**
    -   Filter users in the sidebar using the **Search users or phone...** input.
    -   Click any user to open or create a private chat room.
    -   Type a message at the bottom and press **Enter** or click the send button.
4.  **Offline Messages:** Messages sent while the recipient is offline are saved in the database and appear when they log in.
5.  **Logout:** Click **Logout** in the sidebar header to clear your session.

## Security

-   Passwords are stored using Django's PBKDF2 password hashing.
-   REST API endpoints are protected with JWT Bearer tokens.
-   WebSocket connections authenticate users via token-based query parameters.

## License

This project is available under the MIT License.

See the `LICENSE` file in the repository.
