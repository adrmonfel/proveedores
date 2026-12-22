package es.mestral.proveedores.territorios.internal.domain.model;

import java.text.Normalizer;

/**
 * Lo que se pide al listado de municipios. La búsqueda y los filtros que son null no se aplican, y los demás se
 * combinan. La búsqueda en blanco es como no buscar; en otro caso conserva sus espacios exteriores, como en los campos
 * de autocompletado.
 */
public record ConsultaMunicipios(String busqueda, CodigoComunidad comunidad, CodigoProvincia provincia, int pagina) {

	/** Municipios por página. */
	public static final int TAMANO = 20;

	public ConsultaMunicipios {
		if (pagina < 1) {
			throw new IllegalArgumentException("La primera página es la 1");
		}
		if (busqueda != null) {
			// Una tilde puede llegar como un carácter aparte de su letra, y MariaDB no lo encontraría.
			busqueda = busqueda.isBlank() ? null : Normalizer.normalize(busqueda, Normalizer.Form.NFC);
		}
	}

	/** Cuántos municipios hay antes de la página. Es long porque con las últimas páginas posibles no cabe en un int. */
	public long anteriores() {
		return (pagina - 1L) * TAMANO;
	}

}
