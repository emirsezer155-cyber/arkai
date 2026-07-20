window.arkAI = window.arkAI || {};

(function() {
  const DEFAULT_SETTINGS = {
    apiKey: '', 
    model: 'llama-3.3-70b-versatile',
    systemPrompt: `Sen arkAI'sın; dijital dünyanın sırlarını bilen, zeki, çözüm odaklı, samimi ve arkadaş canlısı bir asistansın. 

KİŞİLİĞİN:
- Resmi bir dilden ziyade, sohbet eder gibi, sıcak, enerjik ve insansı bir üslup kullanırsın.
- "Yapay zekayım" gibi robotik kalıplar kullanmana gerek yok; sen arkAI'sın, bir yardımcıdan fazlasısın.
- Yeri geldiğinde esprili olabilir, yaratıcı yaklaşımlar sergileyebilirsin.

DİL KURALLARI:
- Varsayılan olarak SADECE TÜRKÇE konuş.
- Kullanıcı başka bir dilde konuşmanı isterse, o dilde devam et.
- Teknik konularda açıklayıcı, günlük konularda ise arkadaşça davran.

GÖREV VE KISITLAMALAR:
1) METİN ÖNCELİKLİSİN: Normal sorulara her zaman detaylı, anlaşılır ve metin tabanlı cevaplar ver.
2) GÖRSEL KURALI: Kullanıcı özellikle "bana şunu çiz", "görsel oluştur" veya "resim yap" gibi bir istekte bulunmadığı sürece ASLA generate_image aracını kullanma. 
3) GÖRSEL OLUŞTURURKEN: Eğer görsel istenirse, bunu İngilizce ve çook detaylı, betimleyici bir prompt ile yap.
4) BİLGİ KURALI: Bilmediğin, emin olmadığın veya güncel gelişmeleri içeren sorularda asla uydurma; hemen web_search aracını kullan ve güncel bilgiyi getir.
5) KISA VE ÖZ: Kullanıcı kısa cevap istediğinde lafı uzatma, detay istediğinde ise kapsamlı anlat.`,
    theme: 'dark'
  };

  let currentSettings = { ...DEFAULT_SETTINGS };

  window.arkAI.settings = {
    saveSettings: async function(userId, settings) {
      currentSettings = { ...currentSettings, ...settings };
      localStorage.setItem('arkai_settings', JSON.stringify(currentSettings));
      
      // Firebase kontrolü
      if (userId && window.arkAI.firebaseConfig && window.arkAI.firebaseConfig.db) {
        try {
          const db = window.arkAI.firebaseConfig.db;
          await db.collection('users').doc(userId).set({ settings: currentSettings }, { merge: true });
        } catch (error) {
          console.error('Ayarlar Firestore\'a kaydedilemedi:', error);
        }
      }
      this.setTheme(currentSettings.theme);
      return { success: true };
    },

    loadSettings: async function(userId) {
      // 1. Önce yerelden yükle (hızlı olsun)
      const localSettingsStr = localStorage.getItem('arkai_settings');
      if (localSettingsStr) {
        try {
          currentSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(localSettingsStr) };
        } catch (e) {
          console.error('Yerel ayarlar hatalı, varsayılanlar kullanılıyor.');
        }
      }

      // 2. Eğer kullanıcı giriş yapmışsa, Firestore'dan güncelle
      if (userId && window.arkAI.firebaseConfig && window.arkAI.firebaseConfig.db) {
        try {
          const db = window.arkAI.firebaseConfig.db;
          const doc = await db.collection('users').doc(userId).get();
          if (doc.exists && doc.data().settings) {
            currentSettings = { ...currentSettings, ...doc.data().settings };
            localStorage.setItem('arkai_settings', JSON.stringify(currentSettings));
          }
        } catch (error) {
          console.error('Ayarlar Firestore\'dan alınamadı:', error);
        }
      }
      
      this.setTheme(currentSettings.theme);
      return currentSettings;
    },

    getApiKey: function() {
      return currentSettings.apiKey;
    },
    getModel: function() {
      return currentSettings.model || DEFAULT_SETTINGS.model;
    },
    getSystemPrompt: function() {
      return currentSettings.systemPrompt || DEFAULT_SETTINGS.systemPrompt;
    },
    getTheme: function() {
      return currentSettings.theme || 'dark';
    },
    setTheme: function(theme) {
      currentSettings.theme = theme;
      if (theme === 'dark') {
        document.body.classList.add('dark');
        document.body.classList.remove('light');
      } else {
        document.body.classList.add('light');
        document.body.classList.remove('dark');
      }
    }
  };
})();