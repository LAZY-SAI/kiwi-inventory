import * as SQLite  from 'expo-sqlite'
import * as SecureStore from 'expo-secure-store'
import * as Crypto from 'expo-crypto'
import { drizzle } from 'drizzle-orm/expo-sqlite'
import * as schema from './schema'
import { sql } from 'drizzle-orm'

const DB_NAME = 'kiwi.db';
const KEY_NAME = 'kiwi_db_key';

async function getOrCreateKey(): Promise<string>{
    let key = await SecureStore.getItemAsync(KEY_NAME);
    if(!key){
        const bytes = Crypto.getRandomBytes(32)
        key = Array.from(bytes)
            .map((b)=>b.toString(16).padStart(2, '0'))
            .join('')
            await SecureStore.setItem(KEY_NAME, key)
    }
    return key
}

export async function openDb(){
    const key = await getOrCreateKey()
    const sqlite = SQLite.openDatabaseSync(DB_NAME)

    sqlite.execSync(`PRAGMA key = "X'${key}'"`)
    sqlite.execSync('PRAGMA foreign_key = ON')

    //safety check-- fails if the key is wrong
    sqlite.getFirstSync('SELECT count (*) FROM sqlite_master')

    // Safety check 2--without SQLCipher, "PRAGMA key" is silently ignored and the data would be saved UNENCRYPTED. Stop instead of continuing
    const cipher = sqlite.getFirstSync<{cipher_version:string}>('PRAGMA cipher_version')
    if(!cipher?.cipher_version){
        throw new Error(
            'SQLcipher is not active '
        )
    }
    return drizzle(sqlite, {schema})
}

export type AppDb = Awaited<ReturnType<typeof openDb>>

