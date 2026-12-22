import * as SQLite  from 'expo-sqlite'
import * as SecureStore from 'expo-secure-store'
import * as Crypto from 'expo-crypto'
import {drizzle} from 'drizzle-orm/expo-sqlite'
import * as schema from './schema'

const DB_NAME = process.env.DB_NAME
console.log(DB_NAME)

const KEY_NAME = process.env.DB_KEY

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