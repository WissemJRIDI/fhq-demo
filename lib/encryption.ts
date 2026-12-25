import CryptoJS from 'crypto-js'
import forge from 'node-forge'

// Generate RSA key pair for E2E encryption
export function generateKeyPair() {
  const keypair = forge.pki.rsa.generateKeyPair(2048)
  const publicKey = forge.pki.publicKeyToPem(keypair.publicKey)
  const privateKey = forge.pki.privateKeyToPem(keypair.privateKey)
  
  return { publicKey, privateKey }
}

// Encrypt message with recipient's public key
export function encryptMessage(message: string, publicKeyPem: string): { encryptedMessage: string, encryptedKey: string } {
  // Generate random AES key
  const aesKey = CryptoJS.lib.WordArray.random(256/8).toString()
  
  // Encrypt message with AES
  const encryptedMessage = CryptoJS.AES.encrypt(message, aesKey).toString()
  
  // Encrypt AES key with RSA public key
  const publicKey = forge.pki.publicKeyFromPem(publicKeyPem)
  const encryptedKey = forge.util.encode64(publicKey.encrypt(aesKey))
  
  return { encryptedMessage, encryptedKey }
}

// Decrypt message with private key
export function decryptMessage(encryptedMessage: string, encryptedKey: string, privateKeyPem: string): string {
  try {
    // Decrypt AES key with RSA private key
    const privateKey = forge.pki.privateKeyFromPem(privateKeyPem)
    const aesKey = privateKey.decrypt(forge.util.decode64(encryptedKey))
    
    // Decrypt message with AES key
    const decryptedBytes = CryptoJS.AES.decrypt(encryptedMessage, aesKey)
    return decryptedBytes.toString(CryptoJS.enc.Utf8)
  } catch (error) {
    console.error('Decryption failed:', error)
    return '[Decryption failed]'
  }
}

// Simple encryption for group chats (shared key)
export function encryptGroupMessage(message: string, groupKey: string): { encrypted: string, iv: string } {
  const iv = CryptoJS.lib.WordArray.random(128/8)
  const encrypted = CryptoJS.AES.encrypt(message, groupKey, { iv }).toString()
  
  return { encrypted, iv: iv.toString() }
}

export function decryptGroupMessage(encrypted: string, groupKey: string, iv: string): string {
  try {
    const decrypted = CryptoJS.AES.decrypt(encrypted, groupKey, { 
      iv: CryptoJS.enc.Hex.parse(iv) 
    })
    return decrypted.toString(CryptoJS.enc.Utf8)
  } catch (error) {
    console.error('Group decryption failed:', error)
    return '[Decryption failed]'
  }
} 