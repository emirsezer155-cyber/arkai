window.arkAI = window.arkAI || {};

(function() {
  // Lütfen aşağıdaki bilgileri kendi Firebase proje ayarlarınızla değiştirin
  const firebaseConfig = {
    apiKey: "AIzaSyCb17clWSTi1y2edKL-LAr7i_cMI5un1ws",
    authDomain: "arkai-1d4ae.firebaseapp.com",
    projectId: "arkai-1d4ae",
    storageBucket: "arkai-1d4ae.firebasestorage.app",
    messagingSenderId: "497814111137",
    appId: "1:497814111137:web:36ff2bca047f31334341e0"
  };

  // Firebase'i başlat
  if (typeof firebase !== 'undefined' && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }

  window.arkAI.firebaseConfig = {
    auth: typeof firebase !== 'undefined' ? firebase.auth() : null,
    db: typeof firebase !== 'undefined' ? firebase.firestore() : null
  };
})();
