// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
export const firebaseConfig = {
  apiKey: "AIzaSyCdi9ol7443EIseGoOqmBcRGJfq4HTUKfw",
  authDomain: "arh-wallet-project.firebaseapp.com",
  projectId: "arh-wallet-project",
  storageBucket: "arh-wallet-project.firebasestorage.app",
  messagingSenderId: "616664115645",
  appId: "1:616664115645:web:1f62e17dfde5e50e848ad4",
  measurementId: "G-87Q1112PFV"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
