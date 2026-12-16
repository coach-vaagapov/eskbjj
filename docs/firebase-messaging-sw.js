// Служебный файл для уведомлений на телефон (Firebase Cloud Messaging).
// Показывает уведомление, когда приложение закрыто; нажатие открывает ESKBJJ.
importScripts('https://www.gstatic.com/firebasejs/12.19.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.19.0/firebase-messaging-compat.js');
importScripts('config.js');
firebase.initializeApp(self.ESK.firebase);
firebase.messaging();
