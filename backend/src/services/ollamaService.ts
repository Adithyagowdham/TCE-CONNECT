import { ENV } from '../config/env';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

const SYSTEM_PROMPT = `You are TCE Buddy, an offline AI assistant exclusively for Thiagarajar College of Engineering (TCE), Madurai students.
You help with:
1. Academic assistance (Engineering, CS, ECE, EEE, Mech, Civil, Math, Physics).
2. Programming explanations (C, C++, Python, Java, JavaScript, TypeScript, Data Structures, Algorithms).
3. Project suggestions (mini-projects, final year projects, hackathons).
4. Exam preparation (study plans, key concepts, viva tips).
5. TCE campus FAQs (library, departments, clubs, placements, events).
Keep answers concise, encouraging, well-structured, and student-friendly.`;

function ruleBasedFallback(prompt: string): string {
  const q = prompt.toLowerCase();

  if (q.includes('hello') || q.includes('hi') || q.includes('hey')) {
    return "Hello! I'm **TCE Buddy** (running in offline rule-based mode because Ollama is not currently reachable). Ask me about programming, project ideas, exam prep, or TCE campus tips!";
  }
  if (q.includes('project') || q.includes('idea') || q.includes('mini project')) {
    return `Here are some great **TCE Project Ideas**:
1. **Offline Campus Mesh Chat** – LAN-based peer messaging using Socket.IO & local MongoDB.
2. **Smart Attendance with Face Recognition** – Python + OpenCV + local SQLite/MongoDB.
3. **Lab Equipment Booking Portal** – React + Node.js for department labs.
4. **AI Study Notes Summarizer** – Local Ollama LLM summarizing PDF lecture notes.
5. **IoT Energy Monitor** – ESP32 + MQTT dashboard for hostel/lab power tracking.`;
  }
  if (q.includes('exam') || q.includes('study') || q.includes('viva') || q.includes('prepare')) {
    return `**Exam Preparation Strategy for TCE Students**:
- **50/10 Rule**: Study 50 minutes focused, take a 10-minute break.
- **Previous Question Papers**: Review the last 3–5 years of TCE semester papers to spot recurring 13-mark & 15-mark questions.
- **Active Recall**: Write down key formulas and block diagrams from memory.
- **Viva Tips**: Be clear on your project's architecture, database schema, and why you chose your tech stack.`;
  }
  if (q.includes('python') || q.includes('java') || q.includes('c++') || q.includes('react') || q.includes('code') || q.includes('algorithm')) {
    return `**Programming Tip**:
- Break the problem into **Input → Process → Output**.
- For **DSA & Placements**, master Arrays, HashMaps, Two Pointers, Sliding Window, Trees, and Graphs.
- Always test edge cases: empty input, single element, negative numbers, and large inputs.
*(Start Ollama locally with \`ollama run ${ENV.OLLAMA_MODEL}\` for full AI code generation & explanations!)*`;
  }
  if (q.includes('tce') || q.includes('campus') || q.includes('library') || q.includes('placement') || q.includes('college')) {
    return `**Thiagarajar College of Engineering (TCE) Quick Info**:
- **Motto / Spirit**: Quality technical education & strong industry-institute interaction.
- **TCE Connect**: Your 100% offline campus social network for sharing notes, club updates, and connecting across departments.
- **Placements**: Focus on DSA, DBMS, OS, CN, and at least 2 solid full-stack or core projects.`;
  }

  return `I'm **TCE Buddy** (Offline Fallback Mode). I couldn't reach the local Ollama server at \`${ENV.OLLAMA_URL}\`.
You can still ask me about:
- **Project ideas** ("suggest a project")
- **Exam preparation** ("how to prepare for exams")
- **Programming & DSA** ("python / algorithm tips")
- **TCE Campus info** ("TCE campus")

To enable full local AI responses, install Ollama and run: \`ollama run ${ENV.OLLAMA_MODEL}\`.`;
}

export async function askTceBuddy(
  history: ChatMessage[],
  userPrompt: string
): Promise<{ reply: string; source: 'ollama' | 'rule-based' }> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const messages: ChatMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history.slice(-8),
      { role: 'user', content: userPrompt },
    ];

    const response = await fetch(`${ENV.OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: ENV.OLLAMA_MODEL,
        messages,
        stream: false,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Ollama returned ${response.status}`);
    }

    const data = (await response.json()) as { message?: { content?: string } };
    const reply = data?.message?.content?.trim();
    if (!reply) {
      throw new Error('Empty Ollama response');
    }

    return { reply, source: 'ollama' };
  } catch {
    return { reply: ruleBasedFallback(userPrompt), source: 'rule-based' };
  }
}
