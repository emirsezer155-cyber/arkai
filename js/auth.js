window.arkAI = window.arkAI || {};

(function() {
  function getErrorMessage(code) {
    switch (code) {
      case 'auth/email-already-in-use': return 'Bu e-posta adresi zaten kullanılıyor';
      case 'auth/invalid-email': return 'Geçersiz e-posta adresi';
      case 'auth/weak-password': return 'Şifre en az 6 karakter olmalı';
      case 'auth/user-not-found': return 'Bu e-posta ile kayıtlı kullanıcı bulunamadı';
      case 'auth/wrong-password': return 'Yanlış şifre';
      default: return 'Bir hata oluştu, tekrar deneyin';
    }
  }

  window.arkAI.auth = {
    register: async function(email, password) {
      const auth = window.arkAI.firebaseConfig.auth;
      try {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        return { success: true, user: userCredential.user };
      } catch (error) {
        return { success: false, error: getErrorMessage(error.code) };
      }
    },
    login: async function(email, password) {
      const auth = window.arkAI.firebaseConfig.auth;
      try {
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        return { success: true, user: userCredential.user };
      } catch (error) {
        return { success: false, error: getErrorMessage(error.code) };
      }
    },
    logout: async function() {
      const auth = window.arkAI.firebaseConfig.auth;
      try {
        await auth.signOut();
        return { success: true };
      } catch (error) {
        return { success: false, error: 'Çıkış yapılırken bir hata oluştu' };
      }
    },
    resetPassword: async function(email) {
      const auth = window.arkAI.firebaseConfig.auth;
      try {
        await auth.sendPasswordResetEmail(email);
        return { success: true };
      } catch (error) {
        return { success: false, error: getErrorMessage(error.code) };
      }
    },
    onAuthChange: function(callback) {
      const auth = window.arkAI.firebaseConfig.auth;
      if (auth) return auth.onAuthStateChanged(callback);
    },
    getCurrentUser: function() {
      const auth = window.arkAI.firebaseConfig.auth;
      return auth ? auth.currentUser : null;
    }
  };
})();
