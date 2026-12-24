import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";
import { openDb, type AppDb } from "./client";
import migrations from "./migrations/migrations";

const DbContext = createContext<AppDb | null>(null);

export function useDb(): AppDb {
  const db = useContext(DbContext);
  if (!db) throw new Error("useDb must be used inside <DbProvider>");
  return db;
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <View className="flex-1 items-center justify-center bg-[#F5F7FA] p-6 dark:bg-[#1C1C1E]">
      {children}
    </View>
  );
}

function Migrated({ db, children }: { db: AppDb; children: ReactNode }) {
  const { success, error } = useMigrations(db, migrations);

  if (error) {
    return (
      <Centered>
        <Text className="text-center text-red-600">
          Migration error: {error.message}
          
        </Text>
      </Centered>
    );
  }
  if (!success) {
    return (
      <Centered>
        <ActivityIndicator />
      </Centered>
    );
  }
  return <DbContext.Provider value={db}>{children}</DbContext.Provider>;
}

export function DbProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<AppDb | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    openDb().then(setDb).catch(setError);
  }, []);

  if (error) {
    return (
      <Centered>
        <Text className="text-center text-red-600">
          Database error: {error.message}
        </Text>
      </Centered>
    );
  }
  if (!db) {
    return (
      <Centered>
        <ActivityIndicator />
      </Centered>
    );
  }
  return <Migrated db={db}>{children}</Migrated>;
}
