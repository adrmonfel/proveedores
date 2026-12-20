package es.mestral.proveedores.territorios.internal.domain.model;

import java.util.regex.Pattern;

import es.mestral.proveedores.territorios.internal.domain.exception.InvalidCodigoComunidadException;

/** Código de una comunidad autónoma en el INE: dos cifras. */
public record CodigoComunidad(String valor) {

	private static final Pattern FORMATO = Pattern.compile("[0-9]{2}");

	public CodigoComunidad {
		if (valor == null || !FORMATO.matcher(valor).matches()) {
			throw new InvalidCodigoComunidadException();
		}
	}

}
