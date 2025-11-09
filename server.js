// This line loads variables from your .env file into the Node.js process.
require('dotenv').config(); 

// Import the necessary libraries
const express = require('express'); // For creating our web server
const cors = require('cors');     // For allowing your frontend to talk to this backend
const { GoogleGenerativeAI } = require('@google/generative-ai'); // Google Gemini SDK

// Create an Express application
const app = express();
const port = process.env.PORT || 3000; // The backend server will run on port 3000

// --- Setup Middleware (stuff Express uses for every request) ---

// Configure CORS to allow requests ONLY from your frontend's address
const corsOptions = {
    origin: process.env.CORS_ORIGIN || 'http://127.0.0.1:5500', // Reads from .env, or defaults
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE', // Allowed HTTP methods
    credentials: true, // Allows sending cookies/auth headers (not strictly needed here but good practice)
    optionsSuccessStatus: 204 // For pre-flight requests
};
app.use(cors(corsOptions)); // Apply the CORS middleware

// This makes Express understand JSON data sent in request bodies
app.use(express.json());

// --- Gemini API Setup ---

// Get your API key securely from the environment variables (loaded from .env)
const geminiApiKey = process.env.GEMINI_API_KEY;

// IMPORTANT: Check if the API key was actually loaded
if (!geminiApiKey) {
    console.error('Error: GEMINI_API_KEY is not set in the .env file!');
    console.error('Please make sure you created a .env file in the backend folder and added GEMINI_API_KEY=YOUR_KEY_HERE');
    process.exit(1); // Stop the server if the key is missing (for security)
}

// Initialize the Google Generative AI client with your API key
const genAI = new GoogleGenerativeAI(geminiApiKey);
const model = genAI.getGenerativeModel({ model: "gemini-pro" }); // Using the 'gemini-pro' model for text chat

// --- Chat History (for simple memory during this local backend session) ---
// This array will store the conversation turns. It resets if you restart server.
const chatHistory = [];

// --- Define an API Endpoint for Gemini Chat ---
// When your frontend sends a POST request to /ask-gemini, this code runs
app.post('/ask-gemini', async (req, res) => {
    const userMessage = req.body.message; // Get the 'message' from the frontend's request

    // Basic validation
    if (!userMessage) {
        return res.status(400).json({ error: 'Message is required in the request body.' });
    }

    console.log(`[Backend] Received message for Gemini: "${userMessage}"`); // Log on backend terminal

    try {
        // Add the user's message to the chat history
        chatHistory.push({ role: "user", parts: [{ text: userMessage }] });

        // Start a chat session with the current history
        const chat = model.startChat({
            history: chatHistory, // Send the full history for context
            generationConfig: {
                maxOutputTokens: 500, // Limit how long Gemini's response can be
                temperature: 0.7,     // Controls creativity (0.0 = factual, 1.0 = creative)
            },
        });

        // Send the user's latest message to Gemini and await its response
        const result = await chat.sendMessage(userMessage);
        const responseText = result.response.text(); // Extract the text from Gemini's response

        // Add Gemini's response to the chat history
        chatHistory.push({ role: "model", parts: [{ text: responseText }] });

        // Send Gemini's response back to the frontend
        res.json({ reply: responseText });

    } catch (error) {
        // Log any errors that occur during the API call
        console.error('[Backend] Error calling Gemini API:', error.response ? error.response.data : error.message);
        // Send an error response back to the frontend
        res.status(500).json({
            error: 'Failed to get response from AI.',
            details: error.response?.data || error.message || 'Unknown error'
        });
    }
});

// --- Start the Express server ---
app.listen(port, () => {
    console.log(`Backend server is running on http://localhost:${port}`);
    console.log(`It's allowing requests from: ${corsOptions.origin}`);
});