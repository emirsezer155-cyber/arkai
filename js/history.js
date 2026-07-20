window.arkAI = window.arkAI || {};

(function() {
  window.arkAI.history = {
    createChat: async function(userId, title) {
      const db = window.arkAI.firebaseConfig.db;
      try {
        const chatRef = await db.collection('users').doc(userId).collection('chats').add({
          title: title || 'Yeni Sohbet',
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        return { success: true, chatId: chatRef.id };
      } catch (error) {
        console.error('Sohbet oluşturma hatası:', error);
        return { success: false, error: 'Sohbet oluşturulamadı' };
      }
    },
    deleteChat: async function(userId, chatId) {
      const db = window.arkAI.firebaseConfig.db;
      try {
        const messagesSnapshot = await db.collection('users').doc(userId).collection('chats').doc(chatId).collection('messages').get();
        const batch = db.batch();
        messagesSnapshot.forEach(doc => {
          batch.delete(doc.ref);
        });
        const chatRef = db.collection('users').doc(userId).collection('chats').doc(chatId);
        batch.delete(chatRef);
        await batch.commit();
        return { success: true };
      } catch (error) {
        console.error('Sohbet silme hatası:', error);
        return { success: false, error: 'Sohbet silinemedi' };
      }
    },
    getChats: async function(userId) {
      const db = window.arkAI.firebaseConfig.db;
      try {
        const snapshot = await db.collection('users').doc(userId).collection('chats').orderBy('updatedAt', 'desc').get();
        const chats = [];
        snapshot.forEach(doc => {
          chats.push({ id: doc.id, ...doc.data() });
        });
        return { success: true, chats: chats };
      } catch (error) {
        console.error('Sohbetleri getirme hatası:', error);
        return { success: false, chats: [] };
      }
    },
    addMessage: async function(userId, chatId, message) {
      const db = window.arkAI.firebaseConfig.db;
      try {
        const messageData = {
          role: message.role,
          content: message.content,
          type: message.type || 'text',
          timestamp: firebase.firestore.FieldValue.serverTimestamp()
        };
        if (message.imageUrl) messageData.imageUrl = message.imageUrl;

        await db.collection('users').doc(userId).collection('chats').doc(chatId).collection('messages').add(messageData);
        await db.collection('users').doc(userId).collection('chats').doc(chatId).update({
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        return { success: true };
      } catch (error) {
        console.error('Mesaj ekleme hatası:', error);
        return { success: false, error: 'Mesaj kaydedilemedi' };
      }
    },
    getMessages: async function(userId, chatId) {
      const db = window.arkAI.firebaseConfig.db;
      try {
        const snapshot = await db.collection('users').doc(userId).collection('chats').doc(chatId).collection('messages').orderBy('timestamp', 'asc').get();
        const messages = [];
        snapshot.forEach(doc => {
          messages.push({ id: doc.id, ...doc.data() });
        });
        return { success: true, messages: messages };
      } catch (error) {
        console.error('Mesajları getirme hatası:', error);
        return { success: false, messages: [] };
      }
    },
    updateChatTitle: async function(userId, chatId, title) {
      const db = window.arkAI.firebaseConfig.db;
      try {
        await db.collection('users').doc(userId).collection('chats').doc(chatId).update({
          title: title,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        return { success: true };
      } catch (error) {
        console.error('Başlık güncelleme hatası:', error);
        return { success: false, error: 'Başlık güncellenemedi' };
      }
    }
  };
})();
