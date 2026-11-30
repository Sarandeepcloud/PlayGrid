import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type {
  AvailabilityOption,
  SkillLevel,
  SportType,
  UserPreferences,
  UserProfile,
} from '../types';
import { FIELD_LIMITS, sanitizeText } from '../utils/validation';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../services/firebase';
import { useTheme } from './ThemeContext';

const BOOTSTRAPPED_ADMIN_EMAIL = 'sarandeepsinghb@gmail.com';

export interface RegisterEmailInput {
  fullName: string;
  email: string;
  password: string;
  affiliation?: string;
  preferredSports: SportType[];
  skillLevel: SkillLevel;
  rememberMe: boolean;
}

export interface UpdateProfileInput {
  fullName?: string;
  photoURL?: string;
  affiliation?: string;
  bio?: string;
  availability?: AvailabilityOption;
  preferredSports?: SportType[];
  skillLevel?: SkillLevel;
  preferences?: UserPreferences;
}

interface AuthContextValue {
  firebaseUser: User | null;
  emailVerified: boolean;
  userProfile: UserProfile | null;
  loading: boolean;
  isFirstGoogleLogin: boolean;
  clearFirstGoogleLogin: () => void;
  signInWithGoogle: (rememberMe?: boolean) => Promise<void>;
  registerWithEmail: (input: RegisterEmailInput) => Promise<void>;
  signInWithEmail: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  changeUserPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  updateUserProfile: (updates: UpdateProfileInput) => Promise<void>;
  deleteUserAccount: (passwordForReauth?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { theme, setTheme } = useTheme();
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [emailVerifiedState, setEmailVerifiedState] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFirstGoogleLogin, setIsFirstGoogleLogin] = useState(false);

  const clearFirstGoogleLogin = useCallback(() => setIsFirstGoogleLogin(false), []);

  const ensureUserDocuments = useCallback(
    async (
      user: User,
      overrides?: {
        fullName?: string;
        affiliation?: string;
        preferredSports?: SportType[];
        skillLevel?: SkillLevel;
      }
    ): Promise<boolean> => {
      const userRef = doc(db, 'users', user.uid);
      const profileRef = doc(db, 'player_profiles', user.uid);

      let existingSnap;
      try {
        existingSnap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      }

      const isFounder =
        user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL && user.emailVerified;

      if (!existingSnap.exists()) {
        const cleanName =
          sanitizeText(
            overrides?.fullName || user.displayName || user.email?.split('@')[0] || 'Player',
            FIELD_LIMITS.FULL_NAME_MAX
          ) || 'Player';
        const cleanAffiliation = sanitizeText(
          overrides?.affiliation || '',
          FIELD_LIMITS.AFFILIATION_MAX
        );
        const preferredSports =
          overrides?.preferredSports && overrides.preferredSports.length > 0
            ? overrides.preferredSports.slice(0, FIELD_LIMITS.MAX_SPORTS)
            : (['Cricket', 'Football'] as SportType[]);
        const skillLevel: SkillLevel = overrides?.skillLevel || 'Intermediate';
        const role = isFounder ? 'admin' : 'player';
        const photoURL = (user.photoURL || '').slice(0, 500);

        try {
          const batch = writeBatch(db);
          batch.set(userRef, {
            uid: user.uid,
            fullName: cleanName,
            email: (user.email || '').slice(0, FIELD_LIMITS.EMAIL_MAX),
            photoURL,
            role,
            status: 'active',
            affiliation: cleanAffiliation,
            bio: '',
            availability: 'Evenings',
            preferredSports,
            skillLevel,
            gamesPlayedCount: 0,
            gamesHostedCount: 0,
            preferences: {
              notifications: true,
              theme: themeRef.current,
            },
            createdAt: serverTimestamp(),
            lastLoginAt: serverTimestamp(),
          });

          batch.set(profileRef, {
            uid: user.uid,
            fullName: cleanName,
            photoURL,
            affiliation: cleanAffiliation,
            bio: '',
            availability: 'Evenings',
            preferredSports,
            skillLevel,
            status: 'active',
            gamesPlayedCount: 0,
            gamesHostedCount: 0,
            updatedAt: serverTimestamp(),
          });

          if (isFounder) {
            batch.set(doc(db, 'admins', user.uid), {
              uid: user.uid,
              grantedBy: user.uid,
              createdAt: serverTimestamp(),
            });
          }

          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
        }
        return true;
      }

      // Existing user: update lastLoginAt
      try {
        await updateDoc(userRef, { lastLoginAt: serverTimestamp() });
      } catch {
        // Non-blocking login timestamp update
      }
      return false;
    },
    []
  );

  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      setFirebaseUser(user);
      setEmailVerifiedState(Boolean(user?.emailVerified));

      if (!user) {
        setUserProfile(null);
        setLoading(false);
        return;
      }

      // Attach real-time listener to user's private profile
      const userDocRef = doc(db, 'users', user.uid);
      unsubscribeProfile = onSnapshot(
        userDocRef,
        async (snap) => {
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            if (data.status === 'deactivated') {
              await signOut(auth);
              setUserProfile(null);
              setLoading(false);
              return;
            }
            setUserProfile(data);
            if (data.preferences?.theme && data.preferences.theme !== themeRef.current) {
              setTheme(data.preferences.theme);
            }
          } else {
            setUserProfile(null);
          }
          setLoading(false);
        },
        (error) => {
          setLoading(false);
          try {
            handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
          } catch {
            // Logged via handleFirestoreError
          }
        }
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, [setTheme]);

  const applyPersistence = async (rememberMe: boolean) => {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    );
  };

  const signInWithGoogle = async (rememberMe = true) => {
    await applyPersistence(rememberMe);
    const credential = await signInWithPopup(auth, googleProvider);
    const createdNew = await ensureUserDocuments(credential.user);
    if (createdNew) {
      setIsFirstGoogleLogin(true);
    }
  };

  const registerWithEmail = async (input: RegisterEmailInput) => {
    await applyPersistence(input.rememberMe);
    const credential = await createUserWithEmailAndPassword(
      auth,
      input.email.trim(),
      input.password
    );
    const cleanName = sanitizeText(input.fullName, FIELD_LIMITS.FULL_NAME_MAX);
    await updateProfile(credential.user, { displayName: cleanName });
    try {
      await sendEmailVerification(credential.user);
    } catch {
      // Non-fatal if verification email dispatch throttles
    }
    await ensureUserDocuments(credential.user, {
      fullName: cleanName,
      affiliation: input.affiliation,
      preferredSports: input.preferredSports,
      skillLevel: input.skillLevel,
    });
  };

  const signInWithEmail = async (
    email: string,
    password: string,
    rememberMe = true
  ) => {
    await applyPersistence(rememberMe);
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    await ensureUserDocuments(credential.user);
  };

  const logout = async () => {
    await signOut(auth);
    setUserProfile(null);
    setIsFirstGoogleLogin(false);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error('No active user session.');
    await sendEmailVerification(auth.currentUser);
  };

  const refreshAuthUser = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    setFirebaseUser(auth.currentUser);
    setEmailVerifiedState(auth.currentUser.emailVerified);
    return auth.currentUser.emailVerified;
  };

  const changeUserPassword = async (currentPassword: string, newPassword: string) => {
    const user = auth.currentUser;
    if (!user || !user.email) throw new Error('No email/password account is active.');
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
  };

  const updateUserProfile = async (updates: UpdateProfileInput) => {
    const user = auth.currentUser;
    if (!user || !userProfile) throw new Error('You must be signed in to update your profile.');

    const userUpdates: Record<string, unknown> = {};
    const publicUpdates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (updates.fullName !== undefined) {
      const cleanName = sanitizeText(updates.fullName, FIELD_LIMITS.FULL_NAME_MAX);
      if (cleanName.length < FIELD_LIMITS.FULL_NAME_MIN) {
        throw new Error('Full name must be at least 2 characters.');
      }
      userUpdates.fullName = cleanName;
      publicUpdates.fullName = cleanName;
      await updateProfile(user, { displayName: cleanName });
    }
    if (updates.photoURL !== undefined) {
      const cleanPhoto = updates.photoURL.slice(0, 500);
      userUpdates.photoURL = cleanPhoto;
      publicUpdates.photoURL = cleanPhoto;
      await updateProfile(user, { photoURL: cleanPhoto });
    }
    if (updates.affiliation !== undefined) {
      const cleanAff = sanitizeText(updates.affiliation, FIELD_LIMITS.AFFILIATION_MAX);
      userUpdates.affiliation = cleanAff;
      publicUpdates.affiliation = cleanAff;
    }
    if (updates.bio !== undefined) {
      const cleanBio = sanitizeText(updates.bio, FIELD_LIMITS.BIO_MAX);
      userUpdates.bio = cleanBio;
      publicUpdates.bio = cleanBio;
    }
    if (updates.availability !== undefined) {
      userUpdates.availability = updates.availability;
      publicUpdates.availability = updates.availability;
    }
    if (updates.preferredSports !== undefined) {
      const sports = updates.preferredSports.slice(0, FIELD_LIMITS.MAX_SPORTS);
      userUpdates.preferredSports = sports;
      publicUpdates.preferredSports = sports;
    }
    if (updates.skillLevel !== undefined) {
      userUpdates.skillLevel = updates.skillLevel;
      publicUpdates.skillLevel = updates.skillLevel;
    }
    if (updates.preferences !== undefined) {
      userUpdates.preferences = updates.preferences;
    }

    try {
      const batch = writeBatch(db);
      if (Object.keys(userUpdates).length > 0) {
        batch.update(doc(db, 'users', user.uid), userUpdates);
      }
      batch.update(doc(db, 'player_profiles', user.uid), publicUpdates);
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const deleteUserAccount = async (passwordForReauth?: string) => {
    const user = auth.currentUser;
    if (!user) throw new Error('No active session.');

    const hasPasswordProvider = user.providerData.some(
      (p) => p.providerId === 'password'
    );

    if (hasPasswordProvider) {
      if (!passwordForReauth || !user.email) {
        throw new Error('Please enter your current password to confirm account deletion.');
      }
      const cred = EmailAuthProvider.credential(user.email, passwordForReauth);
      await reauthenticateWithCredential(user, cred);
    } else {
      await reauthenticateWithPopup(user, googleProvider);
    }

    const uid = user.uid;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid));
      batch.delete(doc(db, 'player_profiles', uid));
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
    }

    await deleteUser(user);
    setUserProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        emailVerified: emailVerifiedState,
        userProfile,
        loading,
        isFirstGoogleLogin,
        clearFirstGoogleLogin,
        signInWithGoogle,
        registerWithEmail,
        signInWithEmail,
        logout,
        resetPassword,
        resendVerificationEmail,
        refreshAuthUser,
        changeUserPassword,
        updateUserProfile,
        deleteUserAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
