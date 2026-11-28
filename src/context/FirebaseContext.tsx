import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  browserLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  setPersistence,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  authErrorCode: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | undefined>(undefined);

function mapFirebaseAuthError(error: unknown): { code: string; message: string } {
  const errObj = error as { code?: string; message?: string };
  const code = errObj?.code || 'auth/unknown';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/popup-blocked':
      return {
        code,
        message:
          'El navegador bloqueó la ventana emergente de Google. Permite las ventanas emergentes para este sitio o abre la app en una pestaña nueva.',
      };
    case 'auth/popup-closed-by-user':
      return {
        code,
        message:
          'La ventana de inicio de sesión se cerró antes de completar el acceso. Intenta nuevamente o abre la app en una pestaña nueva.',
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: 'Se canceló la solicitud anterior de inicio de sesión. Intenta de nuevo.',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message: `El dominio actual (${host}) no está autorizado en Firebase Authentication. Agrégalo en Firebase Console > Authentication > Settings > Authorized domains o usa el Modo Local mientras tanto.`,
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message:
          'El proveedor de inicio de sesión con Google no está habilitado en Firebase Authentication para este proyecto.',
      };
    case 'auth/web-storage-unsupported':
      return {
        code,
        message:
          'Tu navegador bloquea cookies o almacenamiento de terceros dentro de este marco. Abre la app en una pestaña nueva.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'Error de red al conectar con Google / Firebase. Verifica tu conexión a internet.',
      };
    default:
      return {
        code,
        message: `${errObj?.message || 'No se pudo completar el inicio de sesión con Google.'} (${code})`,
      };
  }
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user && !result.user.emailVerified) {
        setAuthErrorCode('auth/email-not-verified');
        setAuthError(
          'Tu cuenta de Google no tiene el correo verificado. Verifica tu correo para acceder a la base de datos.'
        );
      }
    } catch (error) {
      const errObj = error as { code?: string };
      // Retry with session/memory persistence if iframe blocks localStorage/IndexedDB
      if (
        errObj?.code === 'auth/web-storage-unsupported' ||
        errObj?.code === 'auth/internal-error'
      ) {
        try {
          await setPersistence(auth, browserSessionPersistence).catch(() =>
            setPersistence(auth, inMemoryPersistence)
          );
          await signInWithPopup(auth, googleProvider);
          setIsSigningIn(false);
          return;
        } catch (retryError) {
          console.error('Error al reintentar inicio de sesión con Google:', retryError);
          const mapped = mapFirebaseAuthError(retryError);
          setAuthErrorCode(mapped.code);
          setAuthError(mapped.message);
          setIsSigningIn(false);
          return;
        }
      }

      // Restore default persistence if needed
      void setPersistence(auth, browserLocalPersistence).catch(() => undefined);

      console.error('Error al iniciar sesión con Google:', error);
      const mapped = mapFirebaseAuthError(error);
      setAuthErrorCode(mapped.code);
      setAuthError(mapped.message);
    } finally {
      setIsSigningIn(false);
    }
  };

  const logout = async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  const clearAuthError = () => {
    setAuthError(null);
    setAuthErrorCode(null);
  };

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isSigningIn,
        authError,
        authErrorCode,
        signInWithGoogle,
        logout,
        clearAuthError,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase debe utilizarse dentro de FirebaseProvider');
  }
  return ctx;
}
