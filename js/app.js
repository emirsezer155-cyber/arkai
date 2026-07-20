window.arkAI = window.arkAI || {};

(function() {
  let currentUser = null;
  let currentChatId = null;
  let chatMessages = [];

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerText = message;
    toast.style.position = 'fixed';
    toast.style.bottom = '20px';
    toast.style.right = '20px';
    toast.style.padding = '10px 20px';
    toast.style.background = type === 'error' ? '#f44336' : '#4caf50';
    toast.style.color = '#fff';
    toast.style.borderRadius = '4px';
    toast.style.zIndex = '9999';
    toast.style.transition = 'opacity 0.3s ease';
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => {
        if (document.body.contains(toast)) document.body.removeChild(toast);
      }, 300);
    }, 3000);
  }

  function scrollToBottom() {
    const container = document.getElementById('messages');
    if (container) container.scrollTop = container.scrollHeight;
  }

  function renderMessage(msg) {
    const container = document.getElementById('messages');
    if (!container) return;
    
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${msg.role === 'user' ? 'message-user' : 'message-assistant'}`;
    
    if (msg.type === 'image' && msg.imageUrl) {
      msgDiv.innerHTML = `<div class="message-content"><p>${msg.content}</p><img src="${msg.imageUrl}" alt="AI Görsel" style="max-width:100%; cursor:pointer; border-radius: 8px; margin-top: 10px;" onclick="window.arkAI.app.openImageModal('${msg.imageUrl}')" /></div>`;
    } else {
      let htmlContent = '';
      if (window.marked && typeof window.marked.parse === 'function') {
        htmlContent = window.marked.parse(msg.content);
      } else {
        htmlContent = msg.content;
      }
      msgDiv.innerHTML = `<div class="message-content">${htmlContent}</div>`;
    }
    container.appendChild(msgDiv);
    
    if (window.hljs) {
      msgDiv.querySelectorAll('pre code').forEach((block) => {
        window.hljs.highlightElement(block);
        const btn = document.createElement('button');
        btn.innerText = 'Kopyala';
        btn.className = 'copy-btn';
        btn.onclick = () => {
          navigator.clipboard.writeText(block.innerText);
          showToast('Kopyalandı!', 'success');
        };
        block.parentElement.style.position = 'relative';
        btn.style.position = 'absolute';
        btn.style.top = '5px';
        btn.style.right = '5px';
        btn.style.background = 'rgba(255,255,255,0.2)';
        btn.style.border = 'none';
        btn.style.color = '#fff';
        btn.style.padding = '4px 8px';
        btn.style.borderRadius = '4px';
        btn.style.cursor = 'pointer';
        block.parentElement.appendChild(btn);
      });
    }
    scrollToBottom();
  }

  window.arkAI.app = {
    init: function() {
      // 1. Auth Screen Logic
      let currentTab = 'login';
      const authTabs = document.querySelectorAll('.tab-btn');
      const authSubmitBtn = document.getElementById('auth-submit-btn');
      const authForm = document.getElementById('auth-form');
      
      authTabs.forEach(btn => {
        btn.addEventListener('click', (e) => {
          authTabs.forEach(t => t.classList.remove('active'));
          e.target.classList.add('active');
          currentTab = e.target.getAttribute('data-tab');
          if (authSubmitBtn) {
            authSubmitBtn.innerText = currentTab === 'login' ? 'Giriş Yap' : 'Kayıt Ol';
          }
        });
      });

      if (authForm) {
        authForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const email = document.getElementById('email').value;
          const password = document.getElementById('password').value;
          const msgArea = document.getElementById('auth-message');
          msgArea.innerText = 'Lütfen bekleyin...';
          msgArea.className = 'message-area';

          let res;
          if (currentTab === 'login') {
            res = await window.arkAI.auth.login(email, password);
          } else {
            res = await window.arkAI.auth.register(email, password);
          }

          if (res.success) {
            msgArea.innerText = 'Başarılı!';
            msgArea.classList.add('success');
          } else {
            msgArea.innerText = res.error;
            msgArea.classList.add('error');
          }
        });
      }

      // 2. Auth Listener & Firebase Data Loading
      if (window.arkAI.auth) {
        window.arkAI.auth.onAuthChange(async (user) => {
          currentUser = user;
          const authScreen = document.getElementById('auth-screen');
          const appScreen = document.getElementById('app-screen');
          
          if (user) {
            if (authScreen) authScreen.classList.remove('active');
            if (appScreen) appScreen.classList.add('active');
            
            // Firebase'den API Key'i çek ve localStorage'a yaz
            await window.arkAI.settings.loadSettings(user.uid);
            
            document.getElementById('user-email-display').innerText = user.email;
            document.getElementById('user-avatar').innerText = user.email.substring(0, 2).toUpperCase();
            this.loadSidebarChats();

            // Eğer API Key yüklü değilse modalı aç
            const currentKey = window.arkAI.settings.getApiKey();
            if (!currentKey) {
                setTimeout(() => {
                    document.getElementById('settings-modal').classList.remove('hidden');
                }, 500);
            }

          } else {
            if (authScreen) authScreen.classList.add('active');
            if (appScreen) appScreen.classList.remove('active');
            // Çıkış yapınca anahtarı temizle
            localStorage.removeItem('arkai_api_key');
          }
        });
      }

      // 3. Ayarlar / Save işlemleri
      const saveBtn = document.getElementById('save-settings-btn');
      if (saveBtn) {
        saveBtn.addEventListener('click', async () => {
          const keyInput = document.getElementById('settings-api-key');
          const key = keyInput.value.trim();
          if (key && currentUser) {
            await window.arkAI.settings.saveSettings(currentUser.uid, { apiKey: key });
            document.getElementById('settings-modal').classList.add('hidden');
            showToast("Ayarların kaydedildi!", "success");
          } else {
            showToast("Hata: Lütfen anahtar girin.", "error");
          }
        });
      }

      // Logout
      const logoutBtn = document.getElementById('logout-btn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
          localStorage.removeItem('arkai_api_key');
          window.arkAI.auth.logout();
        });
      }

      // Sidebar & Chat logic
      const sendBtn = document.getElementById('send-btn');
      const chatInput = document.getElementById('chat-input');
      if (sendBtn && chatInput) {
        sendBtn.addEventListener('click', () => this.handleSendMessage());
        chatInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            this.handleSendMessage();
          }
        });
      }
      
      const newChatBtn = document.getElementById('new-chat-btn');
      if (newChatBtn) {
        newChatBtn.addEventListener('click', () => {
          currentChatId = null;
          chatMessages = [];
          document.getElementById('messages').innerHTML = '';
          document.getElementById('current-chat-title').innerText = 'Yeni Sohbet';
          const sidebar = document.getElementById('sidebar');
          if (sidebar && sidebar.classList.contains('active')) {
            sidebar.classList.remove('active');
          }
        });
      }
      
      const settingsBtn = document.getElementById('settings-btn');
      if(settingsBtn) {
          settingsBtn.addEventListener('click', () => {
              document.getElementById('settings-modal').classList.remove('hidden');
          });
      }
      
      const closeBtn = document.getElementById('close-settings-btn');
      if(closeBtn) {
          closeBtn.addEventListener('click', () => {
              document.getElementById('settings-modal').classList.add('hidden');
          });
      }
    },
    
    loadSidebarChats: async function() {
      if (!currentUser) return;
      const res = await window.arkAI.history.getChats(currentUser.uid);
      const list = document.getElementById('chat-list');
      if (!list) return;
      list.innerHTML = '';
      if (res.success) {
        res.chats.forEach(chat => {
          const li = document.createElement('li');
          li.innerText = chat.title;
          li.onclick = () => this.switchChat(chat.id);
          li.style.cursor = 'pointer';
          li.style.padding = '10px';
          li.style.borderBottom = '1px solid rgba(255,255,255,0.1)';
          list.appendChild(li);
        });
      }
    },

    switchChat: async function(chatId) {
      currentChatId = chatId;
      const container = document.getElementById('messages');
      if (container) container.innerHTML = '';
      
      const res = await window.arkAI.history.getMessages(currentUser.uid, chatId);
      if (res.success) {
        chatMessages = res.messages;
        chatMessages.forEach(msg => renderMessage(msg));
      }
      
      const resChats = await window.arkAI.history.getChats(currentUser.uid);
      if (resChats.success) {
        const chat = resChats.chats.find(c => c.id === chatId);
        if (chat) document.getElementById('current-chat-title').innerText = chat.title;
      }

      const sidebar = document.getElementById('sidebar');
      if (sidebar && sidebar.classList.contains('active')) {
        sidebar.classList.remove('active');
      }
    },

    handleSendMessage: async function() {
      const input = document.getElementById('chat-input');
      if (!input || !input.value.trim() || !currentUser) return;

      const userText = input.value.trim();
      input.value = '';
      input.style.height = 'auto';

      if (!currentChatId) {
        const res = await window.arkAI.history.createChat(currentUser.uid, userText.substring(0, 20) + '...');
        if (res.success) {
          currentChatId = res.chatId;
          this.loadSidebarChats();
        } else {
          showToast('Sohbet oluşturulamadı', 'error');
          return;
        }
      }

      const userMsg = { role: 'user', content: userText, type: 'text' };
      renderMessage(userMsg);
      chatMessages.push(userMsg);
      await window.arkAI.history.addMessage(currentUser.uid, currentChatId, userMsg);

      const container = document.getElementById('messages');
      const loadingDiv = document.createElement('div');
      loadingDiv.id = 'loading-indicator';
      loadingDiv.innerText = 'arkAI düşünüyor...';
      loadingDiv.style.fontStyle = 'italic';
      loadingDiv.style.color = '#888';
      loadingDiv.style.padding = '10px';
      if (container) container.appendChild(loadingDiv);
      scrollToBottom();

      try {
        let aiMsgDiv = null;
        let finalContent = '';
        const apiKey = window.arkAI.settings.getApiKey();
        const model = window.arkAI.settings.getModel();
        const systemPrompt = window.arkAI.settings.getSystemPrompt();

        const response = await window.arkAI.chat.sendMessage(
          chatMessages,
          apiKey,
          model,
          systemPrompt,
          (chunk) => {
            if (loadingDiv.parentNode) loadingDiv.parentNode.removeChild(loadingDiv);
            if (!aiMsgDiv) {
              aiMsgDiv = document.createElement('div');
              aiMsgDiv.className = 'message message-assistant';
              aiMsgDiv.innerHTML = `<div class="message-content"></div>`;
              if (container) container.appendChild(aiMsgDiv);
            }
            finalContent += chunk;
            let parsed = finalContent;
            if (window.marked) parsed = window.marked.parse(finalContent);
            aiMsgDiv.querySelector('.message-content').innerHTML = parsed;
            
            if (window.hljs) {
              aiMsgDiv.querySelectorAll('pre code').forEach((block) => {
                window.hljs.highlightElement(block);
              });
            }
            scrollToBottom();
          }
        );

        if (loadingDiv.parentNode) loadingDiv.parentNode.removeChild(loadingDiv);

        if (response && response.type !== 'text') {
          renderMessage({ role: 'assistant', ...response });
          finalContent = response.content;
        } else if (!aiMsgDiv) {
          renderMessage({ role: 'assistant', ...response });
          finalContent = response.content;
        }

        const aiMsgData = {
          role: 'assistant',
          content: finalContent,
          type: response ? response.type || 'text' : 'text',
          imageUrl: response ? response.imageUrl || null : null
        };
        chatMessages.push(aiMsgData);
        await window.arkAI.history.addMessage(currentUser.uid, currentChatId, aiMsgData);

      } catch (error) {
        if (loadingDiv.parentNode) loadingDiv.parentNode.removeChild(loadingDiv);
        showToast(error.message, 'error');
      }
    },
    
    openImageModal: function(url) {
      const modal = document.createElement('div');
      modal.style.position = 'fixed';
      modal.style.top = '0'; modal.style.left = '0'; modal.style.width = '100%'; modal.style.height = '100%';
      modal.style.backgroundColor = 'rgba(0,0,0,0.8)';
      modal.style.display = 'flex';
      modal.style.alignItems = 'center';
      modal.style.justifyContent = 'center';
      modal.style.zIndex = '10000';
      modal.onclick = () => document.body.removeChild(modal);
      
      const img = document.createElement('img');
      img.src = url;
      img.style.maxWidth = '90%';
      img.style.maxHeight = '90%';
      img.style.borderRadius = '8px';
      modal.appendChild(img);
      document.body.appendChild(modal);
    }
  };

  window.addEventListener('DOMContentLoaded', () => {
    window.arkAI.app.init();
  });
})();