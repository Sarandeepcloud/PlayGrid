import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import appletConfig from '../../firebase-applet-config.json';

function cleanEnv(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const cleaned = value.trim().replace(/^["']+|["',]+$/g, '').trim();
  return cleaned || undefined;
}

const envApiKey = cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY);
const envAuthDomain = cleanEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN);
const envProjectId = cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID);
const envStorageBucket = cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET);
const envMessagingSenderId = cleanEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID);
const envAppId = cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID);
const envMeasurementId = cleanEnv(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID);
const envDatabaseId = cleanEnv(import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID);

// Only switch away from provisioned appletConfig if a complete matching custom config is provided
const hasCompleteCustomProject = Boolean(
  envApiKey && envAuthDomain && envProjectId && envAppId
);

if (envProjectId && envProjectId !== appletConfig.projectId && !hasCompleteCustomProject) {
  console.warn(
    `Partial VITE_FIREBASE_* configuration detected for "${envProjectId}". Using provisioned project "${appletConfig.projectId}" until API_KEY, AUTH_DOMAIN, PROJECT_ID, and APP_ID are all set.`
  );
}

const useCustomProject = hasCompleteCustomProject;

const firebaseConfig = {
  apiKey: useCustomProject ? envApiKey! : appletConfig.apiKey,
  authDomain: useCustomProject ? envAuthDomain! : appletConfig.authDomain,
  projectId: useCustomProject ? envProjectId! : appletConfig.projectId,
  storageBucket: useCustomProject
    ? envStorageBucket || `${envProjectId}.firebasestorage.app`
    : appletConfig.storageBucket,
  messagingSenderId: useCustomProject
    ? envMessagingSenderId || appletConfig.messagingSenderId
    : appletConfig.messagingSenderId,
  appId: useCustomProject ? envAppId! : appletConfig.appId,
  measurementId: useCustomProject ? envMeasurementId : appletConfig.measurementId || undefined,
};

const databaseId = useCustomProject
  ? envDatabaseId || '(default)'
  : envDatabaseId || appletConfig.firestoreDatabaseId;

export const app: FirebaseApp = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  { experimentalForceLongPolling: true },
  databaseId
);
export const auth = getAuth(app);
export const storage = getStorage(app);

export let analytics: Analytics | null = null;
if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
  isSupported()
    .then((supported) => {
      if (supported) {
        try {
          analytics = getAnalytics(app);
        } catch {
          // Analytics optional
        }
      }
    })
    .catch(() => {
      // Analytics optional if blocked by browser privacy settings
    });
}

// Unrestricted GoogleAuthProvider: open to any @gmail.com or custom domain (no 'hd' filter)
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Startup connectivity check against Firestore server with one transient retry.
 */
export async function testConnection(retried = false): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      if (!retried) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        return testConnection(true);
      }
      console.error('Please check your Firebase configuration: Firestore client is offline.');
    }
  }
}

testConnection();

/**
 * Centralized mapper translating Firebase Auth, Firestore, and Storage codes
 * into clear, user-friendly UI messages.
 */
export function mapFirebaseError(error: unknown): string {
  if (!error) return 'An unexpected error occurred. Please try again.';

  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error);

  // Check if error was thrown by handleFirestoreError as JSON
  if (rawMessage.startsWith('{') && rawMessage.includes('"operationType"')) {
    try {
      const parsed = JSON.parse(rawMessage) as FirestoreErrorInfo;
      if (parsed.error.toLowerCase().includes('permission') || parsed.error.includes('PERMISSION_DENIED')) {
        return 'You do not have permission to perform this action. Please make sure you are signed in with an active account.';
      }
      if (parsed.error.toLowerCase().includes('offline') || parsed.error.toLowerCase().includes('unavailable')) {
        return 'Network connection looks offline. Please check your internet and try again.';
      }
      return parsed.error;
    } catch {
      // Fallback below
    }
  }

  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please double-check your credentials and try again.';
    case 'auth/user-not-found':
      return 'No PlayGrid account was found with that email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters with letters and numbers.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing. Please try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups for this site and retry.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in was interrupted by another request. Please try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with the same email using another sign-in method. Sign in with your original method first.';
    case 'auth/requires-recent-login':
      return 'For security, please confirm your credentials again before completing this sensitive action.';
    case 'auth/too-many-requests':
      return 'Too many attempts detected. Please wait a minute before trying again.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not yet enabled in Firebase Console. You can sign in instantly with Google, or enable Email/Password in Firebase Authentication settings.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to authentication servers. Check your connection.';
    case 'permission-denied':
    case 'firestore/permission-denied':
      return 'Permission denied for this operation. Ensure you are signed in and authorized.';
    case 'unavailable':
    case 'firestore/unavailable':
      return 'Database is temporarily unreachable. Please check your connection and try again.';
    case 'storage/unauthorized':
      return 'Upload permission denied. Make sure you are signed in and uploading an image under 2 MB.';
    case 'storage/canceled':
      return 'File upload was cancelled.';
    case 'storage/quota-exceeded':
      return 'Storage quota has been reached. Please contact support.';
    default:
      if (rawMessage.includes('Quota exceeded')) {
        return 'Daily database read/write quota reached. Quota resets tomorrow.';
      }
      if (rawMessage.toLowerCase().includes('offline')) {
        return 'You appear to be offline. Reconnect to sync your PlayGrid data.';
      }
      return rawMessage || 'Something went wrong. Please try again.';
  }
}
