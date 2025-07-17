
import { GoogleGenAI, Type } from "@google/genai";
import type { FloorDetails } from "../types";

export const generateFloorDetails = async (floorNumber: number, theme: string): Promise<FloorDetails> => {
  try {
    if (!process.env.API_KEY) {
      console.warn("API_KEY environment variable not set. Using fallback floor details.");
      return {
        title: `Floor ${floorNumber}: The Forgotten Halls`,
        description: "The air is thick with the dust of ages. A low hum resonates through the walls, a constant reminder that you are not alone in these abandoned corridors. Move quickly, stay quiet."
      };
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate a creepy, one-sentence floor title and a short, atmospheric lore description (maximum 3 sentences) for floor ${floorNumber} of a survival horror game. The current environment theme is "${theme}". The game is called 'Maze of Echoes'.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "A short, creepy title for the game floor."
            },
            description: {
              type: Type.STRING,
              description: "A one-paragraph lore description for the floor, maximum 3 sentences."
            }
          },
          required: ["title", "description"]
        }
      }
    });

    const text = response.text.trim();
    // A simple check to see if we got something that looks like JSON
    if (text.startsWith("{") && text.endsWith("}")) {
        return JSON.parse(text);
    }
    // Fallback if the response is not valid JSON
    throw new Error("Invalid JSON response from API");

  } catch (error) {
    console.error("Error fetching floor details from Gemini API:", error);
    // Return a fallback error-themed floor
    return {
      title: `Floor ${floorNumber}: Static Corruption`,
      description: "Data stream corrupted. The walls flicker between reality and nightmare. What you see cannot be trusted. The exit is a lie. The keys are a trap."
    };
  }
};