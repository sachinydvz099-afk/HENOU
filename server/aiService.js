const Anthropic = require('@anthropic-ai/sdk');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

class AIService {
  constructor() {
    // Initialize Claude (Anthropic)
    this.anthropic = process.env.ANTHROPIC_API_KEY 
      ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
      : null;

    // Initialize Gemini (Google)
    this.gemini = process.env.GEMINI_API_KEY
      ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
      : null;
  }

  async askClaude(prompt, code = '') {
    if (!this.anthropic) {
      throw new Error('Claude API key not configured');
    }

    try {
      const message = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        messages: [{
          role: 'user',
          content: `${prompt}

Code context:
\`\`\`
${code}
\`\`\``
        }]
      });

      return {
        success: true,
        response: message.content[0].text,
        model: 'claude-sonnet-4'
      };
    } catch (error) {
      console.error('Claude API error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async askGemini(prompt, code = '') {
    if (!this.gemini) {
      throw new Error('Gemini API key not configured');
    }

    try {
      const model = this.gemini.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
      
      const result = await model.generateContent(
        `${prompt}

Code context:
\`\`\`
${code}
\`\`\``
      );
      
      const response = await result.response;
      const text = response.text();

      return {
        success: true,
        response: text,
        model: 'gemini-2.0-flash'
      };
    } catch (error) {
      console.error('Gemini API error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async generateCode(prompt, language, aiModel = 'claude') {
    const fullPrompt = `Generate ${language} code for the following request. Only return the code without explanations:\n\n${prompt}`;
    
    if (aiModel === 'claude') {
      return await this.askClaude(fullPrompt);
    } else if (aiModel === 'gemini') {
      return await this.askGemini(fullPrompt);
    }
  }

  async explainCode(code, language, aiModel = 'claude') {
    const fullPrompt = `Explain the following ${language} code in detail:`;
    
    if (aiModel === 'claude') {
      return await this.askClaude(fullPrompt, code);
    } else if (aiModel === 'gemini') {
      return await this.askGemini(fullPrompt, code);
    }
  }

  async fixCode(code, language, error, aiModel = 'claude') {
    const fullPrompt = `Fix the following ${language} code that has this error: ${error}`;
    
    if (aiModel === 'claude') {
      return await this.askClaude(fullPrompt, code);
    } else if (aiModel === 'gemini') {
      return await this.askGemini(fullPrompt, code);
    }
  }

  async improveCode(code, language, aiModel = 'claude') {
    const fullPrompt = `Improve and optimize the following ${language} code. Provide the improved version:`;
    
    if (aiModel === 'claude') {
      return await this.askClaude(fullPrompt, code);
    } else if (aiModel === 'gemini') {
      return await this.askGemini(fullPrompt, code);
    }
  }
}

module.exports = new AIService();
