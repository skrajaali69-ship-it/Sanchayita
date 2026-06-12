import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc as originalGetDoc, collection, query, where, onSnapshot as originalOnSnapshot, addDoc as originalAddDoc, updateDoc as originalUpdateDoc, deleteDoc as originalDeleteDoc, serverTimestamp, increment, orderBy, limit, getDocs as originalGetDocs, DocumentReference, CollectionReference, Query, DocumentData, UpdateData, WithFieldValue, SnapshotListenOptions, QuerySnapshot } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);

export const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);
export const logout = () => signOut(auth);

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
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const addDoc = async <AppModelType, DbModelType extends DocumentData>(reference: CollectionReference<AppModelType, DbModelType>, data: WithFieldValue<AppModelType>) => {
  try {
    return await originalAddDoc(reference, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, reference.path);
    throw error;
  }
};

export const updateDoc = async <AppModelType, DbModelType extends DocumentData>(reference: DocumentReference<AppModelType, DbModelType>, data: UpdateData<DbModelType>) => {
  try {
    return await originalUpdateDoc(reference, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, reference.path);
    throw error;
  }
};

export const deleteDoc = async <AppModelType, DbModelType extends DocumentData>(reference: DocumentReference<AppModelType, DbModelType>) => {
  try {
    return await originalDeleteDoc(reference);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, reference.path);
    throw error;
  }
};

export const getDoc = async <AppModelType, DbModelType extends DocumentData>(reference: DocumentReference<AppModelType, DbModelType>) => {
  try {
    return await originalGetDoc(reference);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, reference.path);
    throw error;
  }
};

export const getDocs = async <AppModelType, DbModelType extends DocumentData>(q: Query<AppModelType, DbModelType>) => {
  try {
    return await originalGetDocs(q);
  } catch (error) {
    // Best effort path extraction for queries
    const path = (q as any)._query?.path?.segments?.join('/') || 'unknown';
    handleFirestoreError(error, OperationType.LIST, path);
    throw error;
  }
};

export const onSnapshot = <T>(
  queryOrRef: Query<T> | DocumentReference<T>,
  onNext: (snapshot: QuerySnapshot<T> | any) => void,
  onError?: (error: Error) => void
) => {
  return originalOnSnapshot(
    queryOrRef as any,
    onNext,
    (error) => {
      const path = (queryOrRef as any).path || (queryOrRef as any)._query?.path?.segments?.join('/') || 'unknown';
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (formattedError) {
        if (onError) onError(formattedError as Error);
      }
    }
  );
};

export { doc, setDoc, collection, query, where, serverTimestamp, increment, orderBy, limit };
