import 'dotenv/config';
import fs from 'fs';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { HumanMessage } from '@langchain/core/messages';

async function main() {
    console.log("LangSmith Tracing:", process.env.LANGSMITH_TRACING);
    console.log("LangSmith Project:", process.env.LANGSMITH_PROJECT);

    // Initialize the LangChain Google GenAI model
    // LangSmith will automatically trace all calls when LANGSMITH_TRACING=true
    const model = new ChatGoogleGenerativeAI({
        model: 'gemini-2.5-flash',
        apiKey: process.env.GOOGLE_API_KEY,
        temperature: 0.1,
    });

    try {
        // Read and encode the receipt image as base64
        const imageBuffer = fs.readFileSync(
            'C:\\Users\\prabh\\.gemini\\antigravity\\brain\\f1dda978-a43b-4f9f-a618-d5053ffa805f\\receipt_test_1779092481107.png'
        );
        const base64Image = imageBuffer.toString('base64');

        console.log("Sending request to Gemini via LangChain...");

        const response = await model.invoke([
            new HumanMessage({
                content: [
                    {
                        type: 'image_url',
                        image_url: {
                            url: `data:image/png;base64,${base64Image}`,
                        },
                    },
                    {
                        type: 'text',
                        text: `Extract the expense details from this receipt and return a JSON object with these fields:
- title: name of the item or store
- amount: total amount as a number
- category: one of "Food", "Entertainment", "Utilities", "Gaming/Tech", or "Other"

Return ONLY valid JSON, no extra text.`,
                    },
                ],
            }),
        ]);

        console.log("\n✅ Success!");
        console.log("Response:", response.content);
        console.log("\n📊 Check your LangSmith dashboard at https://smith.langchain.com to see the trace.");

    } catch (e) {
        console.error("❌ Failed:", e.message);
    }
}

main();
