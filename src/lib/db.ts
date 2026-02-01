import { getFirestore } from './firebase';

export interface User {
  id: string;
  username: string;
  password: string; // In a real app, this should be hashed
  role: 'admin' | 'crew';
  employeeId?: string; // Only for crew
  cdc?: string;
  name?: string;
}

export interface SalaryRecord {
  id: string;
  month: string;
  employeeId: string;
  cdc?: string;
  uploadedAt: string;
  data: Record<string, string | number>;
}

export const db = {
  users: {
    getAll: async () => {
      const snapshot = await getFirestore().collection('users').get();
      return snapshot.docs.map(doc => doc.data() as User);
    },
    getByUsername: async (username: string) => {
      const snapshot = await getFirestore().collection('users').where('username', '==', username).limit(1).get();
      if (snapshot.empty) return undefined;
      return snapshot.docs[0].data() as User;
    },
    getById: async (id: string) => {
      const doc = await getFirestore().collection('users').doc(id).get();
      if (!doc.exists) return undefined;
      return doc.data() as User;
    },
    getByCDC: async (cdc: string) => {
      const snapshot = await getFirestore().collection('users').where('cdc', '==', String(cdc)).limit(1).get();
      if (snapshot.empty) return undefined;
      return snapshot.docs[0].data() as User;
    },
    update: async (id: string, data: Partial<User>) => {
      await getFirestore().collection('users').doc(id).update(data);
    }
  },
  salary: {
    getAll: async () => {
      const snapshot = await getFirestore().collection('salary_records').get();
      return snapshot.docs.map(doc => doc.data() as SalaryRecord);
    },
    getByEmployeeId: async (employeeId: string) => {
      const snapshot = await getFirestore().collection('salary_records').where('employeeId', '==', employeeId).get();
      return snapshot.docs.map(doc => doc.data() as SalaryRecord);
    },
    getByCDC: async (cdc: string) => {
      // Query 'cdc' field (which we normalized in migration)
      const snapshot = await getFirestore().collection('salary_records').where('cdc', '==', String(cdc)).get();
      return snapshot.docs.map(doc => doc.data() as SalaryRecord);
    },
    getByMonth: async (month: string) => {
      const snapshot = await getFirestore().collection('salary_records').where('month', '==', month).get();
      return snapshot.docs.map(doc => doc.data() as SalaryRecord);
    },
    addBatch: async (records: SalaryRecord[]) => {
      const batch = getFirestore().batch();
      let count = 0;
      for (const record of records) {
        const docRef = getFirestore().collection('salary_records').doc(record.id);
        // Normalize CDC on write as well
        let cdc = record.cdc;
        if (!cdc && record.data) {
          if (record.data.CDC) cdc = String(record.data.CDC);
          else if (record.data.cdc) cdc = String(record.data.cdc);
          // @ts-ignore
          else if (record.data.__EMPTY_6) cdc = String(record.data.__EMPTY_6);
        }

        batch.set(docRef, { ...record, cdc: cdc ? String(cdc) : null });
        count++;
        // Firestore batches are limited to 500 ops
        if (count >= 400) {
          await batch.commit();
          count = 0;
        }
      }
      if (count > 0) {
        await batch.commit();
      }
    },
    deleteAll: async () => {
      const snapshot = await getFirestore().collection('salary_records').listDocuments();
      if (snapshot.length === 0) return;

      const batch = getFirestore().batch();
      let count = 0;
      for (const doc of snapshot) {
        batch.delete(doc);
        count++;
        if (count >= 400) {
          await batch.commit();
          count = 0;
        }
      }
      if (count > 0) await batch.commit();
    },
    getSummaryStats: async () => {
      // Aggregation: Count users
      // Try/Catch for count() specific to environment, or just use get().size since we have < 100 users
      let totalUsers = 0;
      try {
        const usersSnap = await getFirestore().collection('users').where('role', '==', 'crew').get();
        totalUsers = usersSnap.size;
      } catch (e) {
        console.error('Error counting users:', e);
      }

      // Aggregation: Count records and get distinct months
      // Note: 'select' is good for bandwidth but we iterate to find unique months.
      // For large datasets, a separate 'stats' collection is better.
      // For this demo (300 records), client-side agg on server is fine.
      const salarySnap = await getFirestore().collection('salary_records').select('month').get();
      const months = new Set<string>();
      salarySnap.forEach(doc => {
        const m = doc.data().month;
        if (m) months.add(m);
      });

      return {
        totalUsers,
        totalRecords: salarySnap.size,
        uniqueMonths: Array.from(months).sort()
      };
    }
  },
};
