import { GoogleGenAI } from '@google/genai';
import fs from 'fs';

async function main() {
    try {
        const ai = new GoogleGenAI({ apiKey: 'AIzaSyBgozX1iZlGt1ER2gGOCxlKexGfxnBoQA8' });
        
        const base64Data = fs.readFileSync('C:\\Users\\prabh\\.gemini\\antigravity\\brain\\f1dda978-a43b-4f9f-a618-d5053ffa805f\\receipt_test_1779092481107.png').toString('base64');
        
        const imagePart = {
            inlineData: { data: base64Data, mimeType: 'image/png' },
        };
        const textPart = "Extract the total amount, title, and category from this receipt.";

        console.log("Sending request...");
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [imagePart, textPart],
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: "OBJECT",
                    properties: {
                        title: { type: "STRING" },
                        amount: { type: "NUMBER" },
                        category: { type: "STRING" }
                    }
                }
            }
        });
        
        console.log("Success:", response.text);
    } catch (e) {
        console.error("Failed:", e);
    }
}

main();
