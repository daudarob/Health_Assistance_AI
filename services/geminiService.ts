
import { GroundingLink } from "../types";

const API_BASE_URL = 'http://localhost:3005';

export class GeminiService {
  private history: Array<{ role: string; text: string }> = [];

  async sendMessage(message: string): Promise<{ text: string; links?: GroundingLink[] }> {
    try {
      // Add user message to history
      this.history.push({ role: 'user', text: message });

      // Try to connect to backend first
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          history: this.history.slice(0, -1) // Send history without the current message
        }),
      });

      if (response.ok) {
        const data = await response.json();
        // Add AI response to history
        this.history.push({ role: 'model', text: data.text });
        return {
          text: data.text,
          links: data.links
        };
      } else {
        // Backend returned an error, try to parse it
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      console.error("API Error:", error);
      
      // If backend is not available or has configuration issues, use mock responses
      if (error instanceof Error) {
        if (error.message.includes("Failed to fetch") || 
            error.message.includes("NetworkError") || 
            error.message.includes("API service not configured") ||
            error.message.includes("connection") ||
            error.message.includes("server")) {
          
          // Use enhanced conversational responses
          return this.getConversationalResponse(message);
        }
      }
      
      // For other errors, use conversational responses as fallback
      return this.getConversationalResponse(message);
    }
  }

  private getMockResponse(message: string): { text: string; links?: GroundingLink[] } {
    const userMessage = message.toLowerCase();
    
    // Mock symptom analysis based on user input
    let responseText = "";
    let links: GroundingLink[] = [];

    if (userMessage.includes("headache") || userMessage.includes("head pain")) {
      responseText = "I understand you're experiencing a headache. This could be related to stress, dehydration, lack of sleep, or eye strain. It's important to stay hydrated, get adequate rest, and consider taking breaks from screens if you've been working on a computer. This is not medical advice. Please consult a qualified healthcare professional.";
      links = [
        { uri: "https://maps.google.com/?q=Aga+Khan+University+Hospital+Nairobi", title: "Aga Khan University Hospital" },
        { uri: "https://maps.google.com/?q=Nairobi+Hospital", title: "Nairobi Hospital" }
      ];
    } else if (userMessage.includes("fever") || userMessage.includes("feeling feverish")) {
      responseText = "A fever can indicate an infection or inflammation in your body. Make sure to stay hydrated, get plenty of rest, and monitor your temperature. If your fever is high (above 38.5°C/101.3°F) or persists for more than 2-3 days, you should seek medical attention. This is not medical advice. Please consult a qualified healthcare professional.";
      links = [
        { uri: "https://maps.google.com/?q=Kenyatta+National+Hospital", title: "Kenyatta National Hospital" },
        { uri: "https://maps.google.com/?q+Mediheal+Hospital", title: "Mediheal Hospital" }
      ];
    } else if (userMessage.includes("cough") || userMessage.includes("coughing")) {
      responseText = "A cough can be caused by a cold, flu, or allergies. Stay hydrated, use a humidifier if the air is dry, and consider over-the-counter remedies if appropriate. If your cough persists for more than a week or is accompanied by other concerning symptoms, please consult a healthcare provider. This is not medical advice. Please consult a qualified healthcare professional.";
      links = [
        { uri: "https://maps.google.com/?q+The+Aga+Khan+University+Hospital", title: "Aga Khan University Hospital" },
        { uri: "https://maps.google.com/?q=MP+Shah+Hospital", title: "MP Shah Hospital" }
      ];
    } else if (userMessage.includes("stomach") || userMessage.includes("abdominal pain") || userMessage.includes("bloating")) {
      responseText = "Stomach discomfort can be related to indigestion, gas, stress, or dietary issues. Try eating smaller meals, avoiding spicy or fatty foods, and staying hydrated. If the pain is severe or persistent, please seek medical attention. This is not medical advice. Please consult a qualified healthcare professional.";
      links = [
        { uri: "https://maps.google.com/?q=Kenyatta+National+Hospital", title: "Kenyatta National Hospital" },
        { uri: "https://maps.google.com/?q=The+Aga+Khan+University+Hospital", title: "Aga Khan University Hospital" }
      ];
    } else if (userMessage.includes("emergency") || userMessage.includes("chest pain") || userMessage.includes("difficulty breathing")) {
      responseText = "If you're experiencing chest pain, difficulty breathing, or any other emergency symptoms, please call emergency services (911) immediately. These symptoms require urgent medical attention. This is not medical advice. Please consult a qualified healthcare professional.";
      links = [
        { uri: "https://maps.google.com/?q=Kenyatta+National+Hospital+Emergency", title: "Kenyatta National Hospital - Emergency" },
        { uri: "https://maps.google.com/?q=Aga+Khan+University+Hospital+Emergency", title: "Aga Khan University Hospital - Emergency" }
      ];
    } else {
      responseText = "Thank you for sharing your symptoms. I'm here to help you understand what might be going on. Could you please provide more details about what you're experiencing? For example, where is the discomfort located, how long have you been feeling this way, and are there any other symptoms? This is not medical advice. Please consult a qualified healthcare professional.";
      links = [
        { uri: "https://maps.google.com/?q=Kenyatta+National+Hospital", title: "Kenyatta National Hospital" },
        { uri: "https://maps.google.com/?q=Nairobi+Hospital", title: "Nairobi Hospital" },
        { uri: "https://maps.google.com/?q=Aga+Khan+University+Hospital", title: "Aga Khan University Hospital" }
      ];
    }

    // Add AI response to history
    this.history.push({ role: 'model', text: responseText });

    return {
      text: responseText,
      links: links
    };
  }

  // Enhanced method to generate follow-up questions based on symptoms
  private generateFollowUpQuestions(symptom: string, context: string): string[] {
    const questions: string[] = [];
    
    // Location-based questions
    if (symptom.includes("head") || symptom.includes("stomach") || symptom.includes("chest")) {
      questions.push("Can you tell me exactly where you're feeling this discomfort?");
    }
    
    // Duration questions
    questions.push("How long have you been experiencing this symptom?");
    
    // Severity questions
    questions.push("On a scale of 1 to 10, how would you rate the intensity of this symptom?");
    
    // Associated symptoms
    questions.push("Are there any other symptoms you're experiencing along with this?");
    
    // Triggers and patterns
    questions.push("Does anything make this symptom better or worse?");
    
    // Timing questions
    questions.push("When did you first notice this symptom? Was it sudden or gradual?");
    
    return questions.slice(0, 3); // Return up to 3 most relevant questions
  }

  // Enhanced method to provide conversational responses
  private getConversationalResponse(message: string): { text: string; links?: GroundingLink[] } {
    const userMessage = message.toLowerCase();
    let responseText = "";
    let links: GroundingLink[] = [];

    // Emergency detection
    if (this.detectEmergencySymptoms(userMessage)) {
      responseText = "I'm concerned about what you're describing. If you're experiencing chest pain, difficulty breathing, severe pain, or any other emergency symptoms, please call emergency services (911) immediately. Your safety is the most important thing right now.";
      links = [
        { uri: "https://maps.google.com/?q=Kenyatta+National+Hospital+Emergency", title: "Kenyatta National Hospital - Emergency" },
        { uri: "https://maps.google.com/?q=Aga+Khan+University+Hospital+Emergency", title: "Aga Khan University Hospital - Emergency" }
      ];
    } else {
      // Extract symptom information
      const symptom = this.extractSymptom(userMessage);
      const followUpQuestions = this.generateFollowUpQuestions(symptom, userMessage);
      
      if (symptom) {
        responseText = `I hear you're experiencing ${symptom}. I'm here to help you understand what might be going on. `;
        
        if (followUpQuestions.length > 0) {
          responseText += `To better understand your situation, could you tell me: ${followUpQuestions[0]}`;
          
          // Add additional questions if available
          if (followUpQuestions.length > 1) {
            responseText += ` Also, ${followUpQuestions[1]}`;
          }
        } else {
          responseText += "Could you tell me more about what you're experiencing? For example, when did this start and how severe is it?";
        }
        
        responseText += " This is not medical advice. Please consult a qualified healthcare professional.";
      } else {
        responseText = "Thank you for sharing that with me. I'm here to listen and help you understand your symptoms better. Could you tell me more about what you're experiencing? This is not medical advice. Please consult a qualified healthcare professional.";
      }
      
      links = [
        { uri: "https://maps.google.com/?q=Kenyatta+National+Hospital", title: "Kenyatta National Hospital" },
        { uri: "https://maps.google.com/?q=Nairobi+Hospital", title: "Nairobi Hospital" },
        { uri: "https://maps.google.com/?q=Aga+Khan+University+Hospital", title: "Aga Khan University Hospital" }
      ];
    }

    this.history.push({ role: 'model', text: responseText });
    
    return {
      text: responseText,
      links: links
    };
  }

  private detectEmergencySymptoms(message: string): boolean {
    const emergencyKeywords = [
      "chest pain", "difficulty breathing", "trouble breathing", "shortness of breath",
      "severe pain", "unbearable pain", "can't breathe", "heart attack", "stroke",
      "loss of consciousness", "fainted", "passed out", "severe bleeding", "heavy bleeding"
    ];
    
    return emergencyKeywords.some(keyword => message.includes(keyword));
  }

  private extractSymptom(message: string): string {
    const symptomPatterns = [
      { pattern: /headache|head pain/, symptom: "a headache" },
      { pattern: /fever|feeling feverish|high temperature/, symptom: "a fever" },
      { pattern: /cough|coughing/, symptom: "a cough" },
      { pattern: /stomach pain|abdominal pain|stomach ache/, symptom: "stomach pain" },
      { pattern: /nausea|feeling sick/, symptom: "nausea" },
      { pattern: /dizziness|lightheaded|spinning/, symptom: "dizziness" },
      { pattern: /fatigue|tired|exhausted/, symptom: "fatigue" },
      { pattern: /sore throat|throat pain/, symptom: "a sore throat" }
    ];

    for (const { pattern, symptom } of symptomPatterns) {
      if (pattern.test(message)) {
        return symptom;
      }
    }

    return "this symptom";
  }

  // Method to clear conversation history
  clearHistory(): void {
    this.history = [];
  }

  // Method to get current conversation history
  getHistory(): Array<{ role: string; text: string }> {
    return [...this.history];
  }
}

export const geminiService = new GeminiService();
