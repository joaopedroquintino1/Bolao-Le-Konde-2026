import { initializeApp } from 'firebase/app'
import { getAuth }       from 'firebase/auth'
import { getFirestore }  from 'firebase/firestore'

const firebaseConfig = {
  apiKey:            "AIzaSyDkOo20WJ5c4xORktGv0cTXd_TDbFc37og",
  authDomain:        "bolao-copa-2026-b1851.firebaseapp.com",
  projectId:         "bolao-copa-2026-b1851",
  storageBucket:     "bolao-copa-2026-b1851.firebasestorage.app",
  messagingSenderId: "917727457610",
  appId:             "1:917727457610:web:eab03703d7e1a8e88051b3"
}

const app  = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db   = getFirestore(app)