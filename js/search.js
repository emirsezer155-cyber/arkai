window.arkAI = window.arkAI || {};

(function() {
  window.arkAI.search = {
    webSearch: async function(query) {
      try {
        // DuckDuckGo API (CORS dostu çözüm)
        const apiUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json`;
        const response = await fetch(apiUrl);
        if (!response.ok) throw new Error('Arama hatası');
        const data = await response.json();
        
        const results = [];
        if (data.AbstractText) {
          results.push({
            title: data.Heading || query,
            snippet: data.AbstractText,
            url: data.AbstractURL
          });
        }
        
        if (data.RelatedTopics && data.RelatedTopics.length > 0) {
          for (let i = 0; i < Math.min(5, data.RelatedTopics.length); i++) {
            const topic = data.RelatedTopics[i];
            if (topic.Text) {
              results.push({
                title: topic.Text.split(' - ')[0] || query,
                snippet: topic.Text,
                url: topic.FirstURL
              });
            }
          }
        }

        return results.slice(0, 5);
      } catch (error) {
        console.error('Arama hatası:', error);
        return [];
      }
    }
  };
})();
