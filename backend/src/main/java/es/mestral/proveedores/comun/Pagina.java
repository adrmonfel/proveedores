package es.mestral.proveedores.comun;

import java.util.List;

/** Página de una consulta. La primera página es la 1; total cuenta todos los resultados de la consulta. */
public record Pagina<T>(List<T> elementos, long total, int pagina, int tamano) {
	public Pagina {
		if (pagina < 1 || tamano < 1 || total < 0) {
			throw new IllegalArgumentException("Paginación no válida");
		}
		elementos = List.copyOf(elementos);
		if (elementos.size() > tamano || elementos.size() > total) {
			throw new IllegalArgumentException("La página contiene más elementos de los disponibles");
		}
	}
}
