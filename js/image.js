window.arkAI = window.arkAI || {};

(function() {
  window.arkAI.image = {
    generateImage: async function(prompt) {
      // Pollinations AI url
      const seed = Math.floor(Math.random() * 1000000);
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&nologo=true&seed=${seed}`;
      return url; 
    }
  };
})();
