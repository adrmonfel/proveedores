/** Las variantes de «Alicante/Alacant», para que el nombre pueda cambiar de línea entre ellas y no a mitad de palabra. */
export function variantes(nombre: string): string[] {
  return nombre.split(/(?<=\/)/);
}
