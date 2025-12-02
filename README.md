# PocketLedger

A full-stack MERN application designed to track shared expenses and simplify debts between groups.

## Key Features

**Smart Debt Simplification:** Implemented a greedy algorithm to resolve debts. Instead of multiple small transactions (example, A pays B, B pays C), the system calculates the net balance and settles debts directly (A pays C), minimizing the total transaction volume.

**In-Memory Database:** Built with mongodb-memory-server. The application spins up an ephemeral MongoDB instance in RAM upon startup. This ensures the project runs instantly on any machine without requiring the reviewer to install MongoDB or configure Atlas cloud credentials.

**Optimistic UI:** The interface updates instantly for a snappy user experience, syncing with the backend in the background.

**Type Safety:** Fully typed frontend using TypeScript to prevent runtime errors.

## Tech Stack

**Frontend:** React (Vite), TypeScript, Tailwind CSS, Lucide Icons.

**Backend:** Node.js, Express.js.

**Database:** MongoDB (Mongoose) + In-Memory Server.

## Installation & Setup

This project is set up as a monorepo containing both client and server. You will need Node.js installed on your machine.

### Step 1: Start the Backend Server

The server runs on Port 5000. It handles the API and the in-memory database.

Open a terminal in the root folder.

**Navigate to the server directory and install dependencies:**

cd server, and then
npm install


**Start the server:**

npm run dev


Note: You should see like Local MongoDB started successfully in the console.

### Step 2: Start the Frontend Client

The client runs on Port 5173.

Open a new terminal window.

**Navigate to the client directory and install dependencies:**

cd client, and then
npm install


**Start the React app:**

npm run dev


Open the link shown in the terminal (example http://localhost:5173) in your browser.

## How to Test the App

**Login:** Enter any username (example "Akhilesh"). No password is required.

Create a Group: Click the + New button and give your group a name (example "Goa Trip").

**Add Expenses:**

Click into the group.

Click the + floating action button.

Add a description and amount (for example "Dinner", 5000).

Select who paid.

View Logic: The "Settlements" section will automatically calculate who owes whom based on the expense data.

Built for assignment submission.
