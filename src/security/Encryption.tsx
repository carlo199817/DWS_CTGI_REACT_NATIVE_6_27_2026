import CryptoJS from 'react-native-crypto-js';
import { NEXT_PUBLIC_DIGITAL_WORKSPACE_SECRET_KEY } from '@env';

// Kunin ang secret key mula sa env
const SECRET_KEY = `${NEXT_PUBLIC_DIGITAL_WORKSPACE_SECRET_KEY}`;

/**
 * HEI - Standard AES Encryption
 */
export function HEI(word: any) {
  if (word === undefined || word === null || word === '') return '';
  try {
    return CryptoJS.AES.encrypt(word.toString(), SECRET_KEY).toString();
  } catch (error) {
    console.error("HEI Encryption Error:", error);
    return '';
  }
}

/**
 * DLI - Standard AES Decryption
 */
export function DLI(encryptword: any) {
  if (!encryptword) return '';
  try {
    const bytes = CryptoJS.AES.decrypt(encryptword, SECRET_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error("DLI Decryption Error:", error);
    return '';
  }
}

/**
 * HEI_URLSAFE - Encryption na ligtas gamitin sa URL o QR codes
 */
export function HEI_URLSAFE(word: any) {
  if (word === undefined || word === null || word === '') return '';
  try {
    const ciphertext = CryptoJS.AES.encrypt(word.toString(), SECRET_KEY).toString();
    // Ginagawang URL-safe: pinalitan ang + at / ng - at _
    return ciphertext.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch (error) {
    console.error("HEI_URLSAFE Error:", error);
    return '';
  }
}

/**
 * DLI_URLSAFE - Decryption para sa URL safe strings
 * Ito ang nag-u-undo sa ginawa ng HEI_URLSAFE
 */
export function DLI_URLSAFE(encryptword: any) {
  if (!encryptword) return '';
  try {
    // Ibalik ang URL-safe characters sa standard Base64
    let base64 = encryptword.replace(/-/g, '+').replace(/_/g, '/');
    
    // Dagdagan ng padding (=) kung kinakailangan para maging valid Base64
    while (base64.length % 4 !== 0) {
      base64 += '=';
    }
    
    const bytes = CryptoJS.AES.decrypt(base64, SECRET_KEY);
    const originalText = bytes.toString(CryptoJS.enc.Utf8);
    return originalText;
  } catch (error) {
    console.error("DLI_URLSAFE Decryption Error:", error);
    return '';
  }
}