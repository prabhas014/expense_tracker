require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { GoogleGenAI } = require('@google/genai');

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Set up multer for file uploads in memory
const upload = multer({ storage: multer.memoryStorage() });

// Initialize Gemini SDK
const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY });

const schema = {
    type: "OBJECT",
    properties: {
        title: {
            type: "STRING",
            description: "The name of the item or service purchased"
        },
        amount: {
            type: "NUMBER",
            description: "The numerical value of the expense"
        },
        category: {
            type: "STRING",
            description: "The category of the expense",
            enum: ["Food", "Entertainment", "Utilities", "Gaming/Tech", "Other"]
        }
    },
    required: ["title", "amount", "category"]
};

const systemInstruction = `
    You are an intelligent financial assistant. Extract expense details from user input or receipts.
    Clean and capitalize names properly (e.g. 'mcdonalds' -> 'McDonald\\'s').
    Strip out conversational noise or Markdown wrappers.
    Return ONLY valid JSON matching the exact schema provided. Do not return any other text.
`;

app.post('/api/parse', upload.single('image'), async (req, res) => {
    try {
        const queryText = req.body.text || "Extract the total amount, title, and category from this receipt.";
        let requestContents = [];

        if (req.file) {
            // Include image part
            requestContents.push({
                inlineData: {
                    data: req.file.buffer.toString('base64'),
                    mimeType: req.file.mimetype,
                }
            });
        }

        if (queryText) {
            requestContents.push(queryText);
        }

        if (requestContents.length === 0) {
            return res.status(400).json({ error: "No text or image provided" });
        }

        const modelsToTry = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
        let response = null;
        let lastError = null;

        for (const modelName of modelsToTry) {
            try {
                console.log(`Trying model: ${modelName}`);
                response = await ai.models.generateContent({
                    model: modelName,
                    contents: requestContents,
                    config: {
                        responseMimeType: "application/json",
                        responseSchema: schema,
                        systemInstruction: systemInstruction,
                        temperature: 0.1
                    }
                });
                break; // Success
            } catch (modelErr) {
                lastError = modelErr;
                const is503 = modelErr.message && (modelErr.message.includes('503') || modelErr.message.includes('UNAVAILABLE') || modelErr.message.includes('high demand'));
                if (is503) {
                    console.warn(`Model ${modelName} overloaded, trying next...`);
                    continue;
                }
                throw modelErr; // Re-throw non-503 error
            }
        }

        if (!response) throw lastError;

        if (response && response.text) {
            // Try parsing to validate it before sending to frontend
            const rawText = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
            const parsed = JSON.parse(rawText);
            res.json(parsed);
        } else {
            res.status(500).json({ error: "Failed to generate content" });
        }

    } catch (error) {
        console.error("AI Parsing Error:", error);
        res.status(500).json({ error: error.message || "Failed to process the request" });
    }
});

app.listen(port, () => {
    console.log(`Backend server listening at http://localhost:${port}`);
});
