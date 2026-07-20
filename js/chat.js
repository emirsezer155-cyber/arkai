window.arkAI = window.arkAI || {};

(function() {
  const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
  const DEFAULT_MODEL = 'llama-3.3-70b-versatile';
  const DEFAULT_SYSTEM_PROMPT = 'Sen arkAI, Türkçe konuşan akıllı bir yapay zeka asistanısın. Kullanıcılara yardımcı, samimi ve profesyonel bir şekilde yanıt verirsin. Kod yazarken açıklamalı ve temiz kod yazarsın. Yanıtlarını Markdown formatında verirsin.';

  const tools = [
    {
      type: 'function',
      function: {
        name: 'generate_image',
        description: 'ONLY call this tool if the user explicitly asks to generate, draw, or create a picture/image. DO NOT call this tool for general questions or conversations.',
        parameters: {
          type: 'object',
          properties: {
            prompt: {
              type: 'string',
              description: 'Detailed English prompt describing the image to generate.'
            }
          },
          required: ['prompt']
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'web_search',
        description: 'Search the web for real-time information, news, or facts that you do not know.',
        parameters: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'The search query to look up on the web.'
            }
          },
          required: ['query']
        }
      }
    }
  ];

  window.arkAI.chat = {
    sendMessage: async function(messages, apiKey, model, systemPrompt, onStream) {
      try {
        if (!apiKey) {
          throw new Error('API Anahtarı bulunamadı. Lütfen ayarlardan API anahtarınızı girin.');
        }

        const apiModel = model || DEFAULT_MODEL;
        const apiSystemPrompt = systemPrompt || DEFAULT_SYSTEM_PROMPT;

        const apiMessages = [
          { role: 'system', content: apiSystemPrompt },
          ...messages.map(m => {
            if (m.type === 'image') {
              return { role: m.role, content: `[Kullanıcıya bir görsel oluşturuldu ve gösterildi: ${m.imageUrl}]` };
            }
            return { role: m.role, content: m.content };
          })
        ];

        let requestBody = {
          model: apiModel,
          messages: apiMessages,
          tools: tools,
          tool_choice: 'auto',
          temperature: 0.7,
          stream: false // İlk çağrı tool kontrolü için
        };

        const response = await fetch(GROQ_API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error?.message || 'Groq API hatası');
        }

        const data = await response.json();
        const message = data.choices[0].message;

        if (message.tool_calls && message.tool_calls.length > 0) {
          const toolCall = message.tool_calls[0];
          const functionName = toolCall.function.name;
          const args = JSON.parse(toolCall.function.arguments);

          if (functionName === 'generate_image') {
            const imageUrl = await window.arkAI.image.generateImage(args.prompt);
            return {
              type: 'image',
              content: 'Görseliniz oluşturuldu:',
              imageUrl: imageUrl
            };
          } else if (functionName === 'web_search') {
            const searchResults = await window.arkAI.search.webSearch(args.query);
            
            apiMessages.push(message);
            apiMessages.push({
              role: 'tool',
              tool_call_id: toolCall.id,
              content: JSON.stringify(searchResults)
            });

            if (onStream) {
              return await streamResponse(apiMessages, apiKey, apiModel, onStream);
            } else {
              const secondResponse = await fetch(GROQ_API_URL, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                  model: apiModel,
                  messages: apiMessages,
                  temperature: 0.7
                })
              });
              const secondData = await secondResponse.json();
              return {
                type: 'search',
                content: secondData.choices[0].message.content,
                sources: searchResults
              };
            }
          }
        }

        if (onStream) {
           return await streamResponse(apiMessages, apiKey, apiModel, onStream);
        }

        return {
          type: 'text',
          content: message.content
        };

      } catch (error) {
        console.error('Hata:', error);
        throw error;
      }
    }
  };

  async function streamResponse(messages, apiKey, model, onStream) {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
        temperature: 0.7,
        stream: true
      })
    });

    if (!response.ok) {
      throw new Error('Groq API hatası');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let fullContent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter(line => line.trim() !== '');
      
      for (const line of lines) {
        if (line.replace(/^data: /, '') === '[DONE]') {
          break;
        }
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.substring(6));
            const delta = data.choices[0].delta?.content;
            if (delta) {
              fullContent += delta;
              onStream(delta);
            }
          } catch (e) {
            console.error("SSE parse hatası:", e);
          }
        }
      }
    }

    return { type: 'text', content: fullContent };
  }
})();
