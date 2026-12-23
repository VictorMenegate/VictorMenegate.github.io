// Capacitor não existe no exemplo: tudo responde como no navegador.
export const isNative = (): boolean => false
export async function takePhoto(): Promise<{ base64: string; mimeType: string } | null> { return null }
